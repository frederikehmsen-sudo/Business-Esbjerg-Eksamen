using Infrastructure.Entities;
using Infrastructure.Repositories;
using Service.DTOs;
using Service.Holiday;

namespace Service.Implementation;


public class HolidayRequestService(
    IHolidayRequestRepository requestRepository,
    IHolidayTransferRepository transferRepository,
    IEmployeeRepository employeeRepository,
    IWorkScheduleRepository workScheduleRepository,
    IHolidayRuleSetRepository ruleSetRepository,
    HolidayBalanceCalculator calculator,
    TimeProvider timeProvider) : IHolidayRequestService
{
    private const decimal Tolerance = 0.0001m;

    internal static readonly List<HolidayRequestStatus> Active =
        [HolidayRequestStatus.Pending, HolidayRequestStatus.Approved, HolidayRequestStatus.CancellationRequested];

    private static readonly List<HolidayRequestStatus> Booked =
        [HolidayRequestStatus.Approved, HolidayRequestStatus.CancellationRequested];

    private DateOnly Today => DateOnly.FromDateTime(timeProvider.GetLocalNow().DateTime);
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;


    public HolidayRequestPreviewResponse Preview(Guid actorUserId, CreateHolidayRequestRequest request)
    {
        var employee = EmployeeForUser(actorUserId);
        var (start, end, account) = ValidateInput(request);
        var days = Check(employee, start, end, account, excludeRequestId: null, checkNotice: true);

        return new HolidayRequestPreviewResponse(
            start, end, account.ToString(),
            days.Select(d => new HolidayDayCostResponse(d.Date, d.Hours)).ToList(),
            days.Sum(d => d.Hours));
    }

    public HolidayRequestResponse Create(Guid actorUserId, CreateHolidayRequestRequest request)
    {
        var employee = EmployeeForUser(actorUserId);
        var (start, end, account) = ValidateInput(request);
        var days = Check(employee, start, end, account, excludeRequestId: null, checkNotice: true);

        var entity = new HolidayRequest
        {
            EmployeeId = employee.Id,
            Account = account,
            StartDate = start,
            EndDate = end,
            WorkingDays = days.Count,
            Hours = days.Sum(d => d.Hours),
            Status = HolidayRequestStatus.Pending,
            Comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim(),
            CreatedAt = Now,
        };

        requestRepository.Add(entity, NewEvent(entity, actorUserId, entity.Comment));
        return ToResponse(entity, employee.Name);
    }

    public HolidayRequestResponse Cancel(Guid actorUserId, Guid requestId, string? note)
    {
        var employee = EmployeeForUser(actorUserId);
        var request = GetRequest(requestId);

        if (request.EmployeeId != employee.Id)
            throw new UnauthorizedAccessException("You can only cancel your own requests.");

        switch (request.Status)
        {
            case HolidayRequestStatus.Pending:
                request.Status = HolidayRequestStatus.Cancelled;
                break;
            case HolidayRequestStatus.Approved:
                EnsureNotStarted(request);
                request.Status = HolidayRequestStatus.CancellationRequested;
                break;
            default:
                throw new InvalidOperationException($"A request with status {request.Status} cannot be cancelled.");
        }

        requestRepository.UpdateStatus(request, NewEvent(request, actorUserId, note));
        return ToResponse(request, employee.Name);
    }

    public List<HolidayRequestResponse> GetMine(Guid actorUserId)
    {
        var employee = EmployeeForUser(actorUserId);
        return ToResponses(requestRepository.GetForEmployee(employee.Id), _ => employee.Name);
    }

    public HolidayBalanceResponse GetMyBalance(Guid actorUserId, DateOnly? date) =>
        Balance(EmployeeForUser(actorUserId), date ?? Today);

    

    public List<HolidayRequestResponse> GetPending() =>
        WithNames(requestRepository.GetByStatus(
            [HolidayRequestStatus.Pending, HolidayRequestStatus.CancellationRequested]));

    public HolidayRequestResponse Approve(Guid actorUserId, Guid requestId, string? note)
    {
        var request = GetRequest(requestId);
        var employee = GetEmployee(request.EmployeeId);

        switch (request.Status)
        {
            case HolidayRequestStatus.Pending:
              
                Check(employee, request.StartDate, request.EndDate, request.Account,
                    excludeRequestId: request.Id, checkNotice: false);
                request.Status = HolidayRequestStatus.Approved;
                break;
            case HolidayRequestStatus.CancellationRequested:
                // The holiday may have started while the cancellation was waiting.
                EnsureNotStarted(request);
                request.Status = HolidayRequestStatus.Cancelled;
                break;
            default:
                throw new InvalidOperationException($"A request with status {request.Status} cannot be approved.");
        }

        requestRepository.UpdateStatus(request, NewEvent(request, actorUserId, note));
        return ToResponse(request, employee.Name);
    }

    public HolidayRequestResponse Decline(Guid actorUserId, Guid requestId, string? note)
    {
        var request = GetRequest(requestId);
        var employee = GetEmployee(request.EmployeeId);

        request.Status = request.Status switch
        {
            HolidayRequestStatus.Pending => HolidayRequestStatus.Declined,
            HolidayRequestStatus.CancellationRequested => HolidayRequestStatus.Approved, // cancellation refused
            _ => throw new InvalidOperationException($"A request with status {request.Status} cannot be declined."),
        };

        requestRepository.UpdateStatus(request, NewEvent(request, actorUserId, note));
        return ToResponse(request, employee.Name);
    }



    public List<HolidayRequestResponse> GetForEmployee(Role actorRole, Guid actorUserId, Guid employeeId)
    {
        var employee = GetEmployee(employeeId);
        EnsureCanSee(actorRole, actorUserId, employee);
        return ToResponses(requestRepository.GetForEmployee(employee.Id), _ => employee.Name);
    }

    public HolidayBalanceResponse GetBalance(Role actorRole, Guid actorUserId, Guid employeeId, DateOnly? date)
    {
        var employee = GetEmployee(employeeId);
        EnsureCanSee(actorRole, actorUserId, employee);
        return Balance(employee, date ?? Today);
    }

    public List<HolidayRequestEventResponse> GetHistory(Role actorRole, Guid actorUserId, Guid requestId)
    {
        var request = GetRequest(requestId);
        EnsureCanSee(actorRole, actorUserId, GetEmployee(request.EmployeeId));
        return requestRepository.GetHistory(requestId)
            .Select(e => new HolidayRequestEventResponse(e.Status.ToString(), e.ChangedByUserId, e.ChangedAt, e.Note))
            .ToList();
    }

   
    public List<CalendarEntryResponse> GetCalendar(DateOnly from, DateOnly to)
    {
        if (to < from)
            throw new ArgumentException("'to' cannot be before 'from'.");
        if (to.DayNumber - from.DayNumber > 366)
            throw new ArgumentException("The period cannot be longer than one year.");

        var employees = employeeRepository.GetAll(includeFormer: true, today: Today).ToDictionary(e => e.Id);
        return requestRepository.GetInRange(from, to, Active)
            .Select(r =>
            {
                var employee = employees.GetValueOrDefault(r.EmployeeId);
                var end = employee?.EndDate is { } last && last < r.EndDate ? last : r.EndDate;
                return new CalendarEntryResponse(
                    r.Id, r.EmployeeId, employee?.Name ?? "Unknown", r.StartDate, end, r.Status.ToString());
            })
            .Where(e => e.EndDate >= e.StartDate && e.EndDate >= from)
            .ToList();
    }
    

    private (DateOnly Start, DateOnly End, HolidayAccount Account) ValidateInput(CreateHolidayRequestRequest r)
    {
        if (r.StartDate is not { } start || r.EndDate is not { } end || r.Account is not { } account)
            throw new ArgumentException("StartDate, EndDate and Account are required.");
        if (!Enum.IsDefined(account))
            throw new ArgumentException("Unknown holiday account.");
        if (end < start)
            throw new ArgumentException("EndDate cannot be before StartDate.");
        if (start < Today)
            throw new ArgumentException("Holiday cannot be requested in the past.");
        if (end.DayNumber - start.DayNumber > 365)
            throw new ArgumentException("A request cannot be longer than one year.");
        if (r.Comment is { Length: > 500 })
            throw new ArgumentException("Comment can be at most 500 characters.");

        return (start, end, account);
    }

    private void EnsureNotStarted(HolidayRequest request)
    {
        if (request.StartDate <= Today)
            throw new InvalidOperationException("Holiday that has already started cannot be cancelled.");
    }

    
    private List<(DateOnly Date, decimal Hours)> Check(
        Employee employee, DateOnly start, DateOnly end, HolidayAccount account,
        Guid? excludeRequestId, bool checkNotice)
    {
        if (start < employee.StartDate || (employee.EndDate is { } employmentEnd && end > employmentEnd))
            throw new ArgumentException("The holiday must be within the employment period.");

        var schedules = workScheduleRepository.GetForEmployee(employee.Id);
        var others = requestRepository.GetForEmployee(employee.Id)
            .Where(r => r.Id != excludeRequestId && Active.Contains(r.Status))
            .ToList();

        if (others.Any(r => r.StartDate <= end && r.EndDate >= start))
            throw new InvalidOperationException("The holiday overlaps another request.");

        var daysOff = DaysOff(others, start, end);
        var days = WorkingDays(schedules, daysOff, start, end);
        if (days.Count == 0)
            throw new ArgumentException("The period contains no working days.");

        var ruleSets = ruleSetRepository.GetAll();

        if (checkNotice)
            CheckNotice(RuleSetOn(ruleSets, start), start, end, days.Count);

        var usages = ToUsages(others, schedules, daysOff);
        usages.AddRange(days.Select(d => new HolidayUsage(d.Date, account)));
        CheckBalance(employee, schedules, ruleSets, ApprovedTransfers(employee.Id), usages, others, account, start, end);

        return days;
    }

   
    private void CheckNotice(HolidayRuleSet rules, DateOnly start, DateOnly end, int workingDays)
    {
        var isMainHoliday =
            start.Year == end.Year &&
            start.Month >= rules.MainHolidayWindowStartMonth &&
            end.Month <= rules.MainHolidayWindowEndMonth &&
            workingDays >= rules.MainHolidayDays;

        var months = isMainHoliday ? rules.NoticeMainHolidayMonths : rules.NoticeOtherHolidayMonths;
        var earliest = Today.AddMonths(months);

        if (start < earliest)
            throw new ArgumentException(
                $"{(isMainHoliday ? "Main holiday" : "Holiday")} must be requested at least {months} month(s) " +
                $"in advance. Earliest possible start: {earliest:yyyy-MM-dd}.");
    }

 
    private void CheckBalance(
        Employee employee, List<WorkSchedule> schedules, List<HolidayRuleSet> ruleSets,
        List<HolidayTransfer> transfers, List<HolidayUsage> usages, List<HolidayRequest> others,
        HolidayAccount account, DateOnly start, DateOnly end)
    {
        
        var checkpoints = new SortedSet<DateOnly> { end };
        foreach (var r in others.Where(r => r.Account == account && r.EndDate > end))
            checkpoints.Add(r.EndDate);

        if (account == HolidayAccount.Weeks1To5)
        {
            var debtMonth = RuleSetOn(ruleSets, start).DebtClearedByMonth;
            var lastYear = checkpoints.Max.Year + 1;
            for (var year = start.Year; year <= lastYear; year++)
            {
                var clearDate = new DateOnly(year, debtMonth, 1).AddMonths(1).AddDays(-1);
                if (clearDate >= start)
                    checkpoints.Add(clearDate);
            }
        }

        foreach (var checkpoint in checkpoints)
        {
            HolidayBalance balance;
            try
            {
                balance = calculator.Calculate(employee, schedules, ruleSets, usages, checkpoint, transfers: transfers);
            }
            catch (InvalidOperationException e)
            {
                throw new ArgumentException(e.Message); 
            }
            
            var maxDebtDays = account == HolidayAccount.Weeks1To5
                ? RuleSetOn(ruleSets, checkpoint).MaxHolidayDebtDays
                : 0;
            var maxDebtHours = HolidayBalanceCalculator.RoundHours(maxDebtDays * balance.DayLengthHours);
            var availableHours = balance.AvailableHours(account);

            if (availableHours < -maxDebtHours)
                throw new ArgumentException(
                    $"Not enough {account} holiday. On {checkpoint:yyyy-MM-dd} the balance would be " +
                    $"{availableHours} hours (allowed holiday debt: {maxDebtHours} hours).");

            var periodEndingHere = balance.Pots.FirstOrDefault(p =>
                !p.IsTransfer && p.Account == account && p.EarningTo == checkpoint);
            if (account == HolidayAccount.Weeks1To5 && periodEndingHere is not null && periodEndingHere.RemainingHours < 0)
                throw new ArgumentException(
                    $"Holiday debt must be paid back by {checkpoint:yyyy-MM-dd}. " +
                    $"The balance would be {periodEndingHere.RemainingHours} hours on that day.");
        }
    }

    

    private HolidayBalanceResponse Balance(Employee employee, DateOnly date)
    {
        var schedules = workScheduleRepository.GetForEmployee(employee.Id);
        var booked = requestRepository.GetForEmployee(employee.Id)
            .Where(r => Booked.Contains(r.Status))
            .ToList();

        var daysOff = booked.Count == 0
            ? new HashSet<DateOnly>()
            : requestRepository.GetCalendarDaysOff(booked.Min(r => r.StartDate), booked.Max(r => r.EndDate)).ToHashSet();

        var b = calculator.Calculate(employee, schedules, ruleSetRepository.GetAll(),
            ToUsages(booked, schedules, daysOff), date, transfers: ApprovedTransfers(employee.Id));

        return new HolidayBalanceResponse(
            employee.Id, employee.Name, b.AsOf, b.DayLengthHours,
            new AccountBalanceResponse(Round(b.AvailableDays(HolidayAccount.Weeks1To5)), b.AvailableHours(HolidayAccount.Weeks1To5)),
            new AccountBalanceResponse(Round(b.AvailableDays(HolidayAccount.Week6)), b.AvailableHours(HolidayAccount.Week6)),
            b.Pots.Select(p => new HolidayPeriodResponse(
                p.Account.ToString(), p.EarningFrom, p.EarningTo, p.UsableFrom, p.UsableTo,
                Round(p.EarnedDays), Round(p.UsedDays), Round(p.RemainingDays), p.RemainingHours,
                Expired: b.AsOf > p.UsableTo,
                TransferredOutDays: Round(p.TransferredOutDays),
                IsTransfer: p.IsTransfer,
                EarnedHours: HolidayBalanceCalculator.RoundHours(p.EarnedDays * b.DayLengthHours),
                UsedHours: HolidayBalanceCalculator.RoundHours(p.UsedDays * b.DayLengthHours))).ToList());
    }

    private List<HolidayTransfer> ApprovedTransfers(Guid employeeId) =>
        transferRepository.GetForEmployee(employeeId)
            .Where(t => t.Status == HolidayRequestStatus.Approved)
            .ToList();

    private HashSet<DateOnly> DaysOff(List<HolidayRequest> others, DateOnly start, DateOnly end)
    {
        var from = others.Select(r => r.StartDate).Append(start).Min();
        var to = others.Select(r => r.EndDate).Append(end).Max();
        return requestRepository.GetCalendarDaysOff(from, to).ToHashSet();
    }

    private static List<(DateOnly Date, decimal Hours)> WorkingDays(
        List<WorkSchedule> schedules, HashSet<DateOnly> daysOff, DateOnly start, DateOnly end)
    {
        var result = new List<(DateOnly Date, decimal Hours)>();
        for (var d = start; d <= end; d = d.AddDays(1))
        {
            if (daysOff.Contains(d))
                continue;
            if (!schedules.Any(s => s.ValidFrom <= d && (s.ValidTo == null || s.ValidTo >= d)))
                continue;

            var hours = HolidayBalanceCalculator.CostInHours(schedules, d);
            if (hours > 0)
                result.Add((d, hours));
        }
        return result;
    }

    internal static List<HolidayUsage> ToUsages(
        List<HolidayRequest> requests, List<WorkSchedule> schedules, HashSet<DateOnly> daysOff) =>
        requests
            .SelectMany(r => WorkingDays(schedules, daysOff, r.StartDate, r.EndDate)
                .Select(d => new HolidayUsage(d.Date, r.Account)))
            .ToList();

    private static HolidayRuleSet RuleSetOn(List<HolidayRuleSet> ruleSets, DateOnly date) =>
        ruleSets.Where(r => r.EffectiveFrom <= date).MaxBy(r => r.EffectiveFrom)
        ?? throw new InvalidOperationException($"No holiday rule set is in effect on {date:yyyy-MM-dd}.");

    private static void EnsureCanSee(Role actorRole, Guid actorUserId, Employee employee)
    {
        if (actorRole == Role.Employee && employee.UserId != actorUserId)
            throw new UnauthorizedAccessException("You can only see your own holiday.");
    }

    private Employee EmployeeForUser(Guid userId) =>
        employeeRepository.GetByUserId(userId)
        ?? throw new KeyNotFoundException("No employee profile for this user.");

    private Employee GetEmployee(Guid id) =>
        employeeRepository.GetById(id) ?? throw new KeyNotFoundException("Employee not found.");

    private HolidayRequest GetRequest(Guid id) =>
        requestRepository.GetById(id) ?? throw new KeyNotFoundException("Holiday request not found.");

    private Dictionary<Guid, string> EmployeeNames() =>
        employeeRepository.GetAll(includeFormer: true, today: Today).ToDictionary(e => e.Id, e => e.Name);

    private List<HolidayRequestResponse> WithNames(List<HolidayRequest> requests)
    {
        var names = EmployeeNames();
        return ToResponses(requests, id => names.GetValueOrDefault(id, "Unknown"));
    }

    private HolidayRequestEvent NewEvent(HolidayRequest request, Guid actorUserId, string? note) => new()
    {
        RequestId = request.Id,
        Status = request.Status,
        ChangedByUserId = actorUserId,
        ChangedAt = Now,
        Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
    };

    private HolidayRequestResponse ToResponse(HolidayRequest r, string employeeName) =>
        ToResponses([r], _ => employeeName)[0];
    
    private List<HolidayRequestResponse> ToResponses(List<HolidayRequest> requests, Func<Guid, string> nameOf)
    {
        if (requests.Count == 0)
            return [];

        var daysOff = requestRepository
            .GetCalendarDaysOff(requests.Min(r => r.StartDate), requests.Max(r => r.EndDate))
            .ToHashSet();
        var schedules = requests
            .Select(r => r.EmployeeId)
            .Distinct()
            .ToDictionary(id => id, id => workScheduleRepository.GetForEmployee(id));

        return requests.Select(r =>
        {
            var days = WorkingDays(schedules[r.EmployeeId], daysOff, r.StartDate, r.EndDate);
            return new HolidayRequestResponse(
                r.Id, r.EmployeeId, nameOf(r.EmployeeId), r.Account.ToString(),
                r.StartDate, r.EndDate, days.Count, days.Sum(d => d.Hours),
                r.Status.ToString(), r.Comment, r.CreatedAt);
        }).ToList();
    }

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
    
}