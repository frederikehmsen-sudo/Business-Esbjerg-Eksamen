using Infrastructure.Entities;
using Infrastructure.Repositories;
using Service.DTOs;
using Service.Holiday;

namespace Service.Implementation;


public class HolidayTransferService(
    IHolidayTransferRepository transferRepository,
    IHolidayRequestRepository requestRepository,
    IEmployeeRepository employeeRepository,
    IWorkScheduleRepository workScheduleRepository,
    IHolidayRuleSetRepository ruleSetRepository,
    HolidayBalanceCalculator calculator,
    TimeProvider timeProvider) : IHolidayTransferService
{
    private const decimal Tolerance = 0.0001m;

    private static readonly List<HolidayRequestStatus> Active =
        [HolidayRequestStatus.Pending, HolidayRequestStatus.Approved];

    private DateOnly Today => DateOnly.FromDateTime(timeProvider.GetLocalNow().DateTime);
    private DateTime Now => timeProvider.GetUtcNow().UtcDateTime;


    public HolidayTransferResponse Create(Guid actorUserId, CreateHolidayTransferRequest request)
    {
        var employee = EmployeeForUser(actorUserId);
        var (account, from, days) = ValidateInput(request);
        Check(employee, account, from, days, excludeTransferId: null);

        var entity = new HolidayTransfer
        {
            EmployeeId = employee.Id,
            Account = account,
            FromEarningFrom = from,
            Days = days,
            Status = HolidayRequestStatus.Pending,
            Comment = string.IsNullOrWhiteSpace(request.Comment) ? null : request.Comment.Trim(),
            CreatedAt = Now,
        };

        transferRepository.Add(entity, NewEvent(entity, actorUserId, entity.Comment));
        return ToResponse(entity, employee.Name);
    }

    public HolidayTransferResponse Cancel(Guid actorUserId, Guid transferId, string? note)
    {
        var employee = EmployeeForUser(actorUserId);
        var transfer = GetTransfer(transferId);

        if (transfer.EmployeeId != employee.Id)
            throw new UnauthorizedAccessException("You can only cancel your own transfer requests.");
        if (transfer.Status != HolidayRequestStatus.Pending)
            throw new InvalidOperationException($"A transfer with status {transfer.Status} cannot be cancelled.");

        transfer.Status = HolidayRequestStatus.Cancelled;
        transferRepository.UpdateStatus(transfer, NewEvent(transfer, actorUserId, note));
        return ToResponse(transfer, employee.Name);
    }

    public List<HolidayTransferResponse> GetMine(Guid actorUserId)
    {
        var employee = EmployeeForUser(actorUserId);
        return transferRepository.GetForEmployee(employee.Id)
            .Select(t => ToResponse(t, employee.Name))
            .ToList();
    }


    public List<HolidayTransferResponse> GetPending()
    {
        var names = employeeRepository.GetAll(includeFormer: true, today: Today).ToDictionary(e => e.Id, e => e.Name);
        return transferRepository.GetByStatus([HolidayRequestStatus.Pending])
            .Select(t => ToResponse(t, names.GetValueOrDefault(t.EmployeeId, "Unknown")))
            .ToList();
    }

    public HolidayTransferResponse Approve(Guid actorUserId, Guid transferId, string? note)
    {
        var transfer = GetTransfer(transferId);
        var employee = GetEmployee(transfer.EmployeeId);

        if (transfer.Status != HolidayRequestStatus.Pending)
            throw new InvalidOperationException($"A transfer with status {transfer.Status} cannot be approved.");

        Check(employee, transfer.Account, transfer.FromEarningFrom, transfer.Days, excludeTransferId: transfer.Id);

        transfer.Status = HolidayRequestStatus.Approved;
        transferRepository.UpdateStatus(transfer, NewEvent(transfer, actorUserId, note));
        return ToResponse(transfer, employee.Name);
    }

    public HolidayTransferResponse Decline(Guid actorUserId, Guid transferId, string? note)
    {
        var transfer = GetTransfer(transferId);
        var employee = GetEmployee(transfer.EmployeeId);

        if (transfer.Status != HolidayRequestStatus.Pending)
            throw new InvalidOperationException($"A transfer with status {transfer.Status} cannot be declined.");

        transfer.Status = HolidayRequestStatus.Declined;
        transferRepository.UpdateStatus(transfer, NewEvent(transfer, actorUserId, note));
        return ToResponse(transfer, employee.Name);
    }


    public List<HolidayTransferResponse> GetForEmployee(Role actorRole, Guid actorUserId, Guid employeeId)
    {
        var employee = GetEmployee(employeeId);
        EnsureCanSee(actorRole, actorUserId, employee);
        return transferRepository.GetForEmployee(employee.Id)
            .Select(t => ToResponse(t, employee.Name))
            .ToList();
    }

    public List<HolidayRequestEventResponse> GetHistory(Role actorRole, Guid actorUserId, Guid transferId)
    {
        var transfer = GetTransfer(transferId);
        EnsureCanSee(actorRole, actorUserId, GetEmployee(transfer.EmployeeId));
        return transferRepository.GetHistory(transferId)
            .Select(e => new HolidayRequestEventResponse(e.Status.ToString(), e.ChangedByUserId, e.ChangedAt, e.Note))
            .ToList();
    }


    private (HolidayAccount Account, DateOnly From, decimal Days) ValidateInput(CreateHolidayTransferRequest r)
    {
        if (r.Account is not { } account || r.FromEarningFrom is not { } from || r.Days is not { } days)
            throw new ArgumentException("Account, FromEarningFrom and Days are required.");
        if (!Enum.IsDefined(account))
            throw new ArgumentException("Unknown holiday account.");
        if (days <= 0)
            throw new ArgumentException("Days must be greater than 0.");
        if (r.Comment is { Length: > 500 })
            throw new ArgumentException("Comment can be at most 500 characters.");

        return (account, from, days);
    }

    private void Check(Employee employee, HolidayAccount account, DateOnly from, decimal days, Guid? excludeTransferId)
    {
        var ruleSets = ruleSetRepository.GetAll();
        var rules = RuleSetOn(ruleSets, Today);

        if (rules.MaxTransferDays <= 0)
            throw new InvalidOperationException("Transferring holiday is not allowed under the current rules.");
        if (days > rules.MaxTransferDays)
            throw new ArgumentException($"At most {rules.MaxTransferDays} days can be transferred.");

        var others = transferRepository.GetForEmployee(employee.Id)
            .Where(t => t.Id != excludeTransferId && Active.Contains(t.Status))
            .ToList();

        if (others.Any(t => t.Account == account && t.FromEarningFrom == from))
            throw new InvalidOperationException("There is already a transfer request for this holiday year.");

        var approved = others.Where(t => t.Status == HolidayRequestStatus.Approved).ToList();
        var schedules = workScheduleRepository.GetForEmployee(employee.Id);
        var usages = PlannedUsages(employee.Id, schedules);

        var now = calculator.Calculate(employee, schedules, ruleSets, usages, Today, transfers: approved);
        var pot = FindPot(now, account, from)
                  ?? throw new ArgumentException("No holiday has been earned in that holiday year.");

        if (Today > pot.UsableTo)
            throw new InvalidOperationException("That holiday year has already expired.");

        var deadlineMonth = account == HolidayAccount.Weeks1To5
            ? rules.Weeks1To5TransferDeadlineMonth
            : rules.Week6TransferDeadlineMonth;
        var deadline = TransferDeadline(pot.UsableTo, deadlineMonth);
        if (Today > deadline)
            throw new InvalidOperationException(
                $"The deadline for transferring this holiday was {deadline:yyyy-MM-dd}.");

        
        var atExpiry = calculator.Calculate(employee, schedules, ruleSets, usages, pot.UsableTo, transfers: approved);
        var left = FindPot(atExpiry, account, from)!.RemainingDays;
        if (left < days - Tolerance)
            throw new ArgumentException(
                $"Only {Round(left)} days of this holiday year will be left on {pot.UsableTo:yyyy-MM-dd} " +
                "after your planned holiday.");
    }

 
    internal static DateOnly TransferDeadline(DateOnly expiry, int deadlineMonth)
    {
        var deadline = MonthEnd(expiry.Year, deadlineMonth);
        return deadline <= expiry ? deadline : MonthEnd(expiry.Year - 1, deadlineMonth);
    }

    private static DateOnly MonthEnd(int year, int month) =>
        new DateOnly(year, month, 1).AddMonths(1).AddDays(-1);

    private List<HolidayUsage> PlannedUsages(Guid employeeId, List<WorkSchedule> schedules)
    {
        var requests = requestRepository.GetForEmployee(employeeId)
            .Where(r => HolidayRequestService.Active.Contains(r.Status))
            .ToList();
        if (requests.Count == 0)
            return [];

        var daysOff = requestRepository
            .GetCalendarDaysOff(requests.Min(r => r.StartDate), requests.Max(r => r.EndDate))
            .ToHashSet();
        return HolidayRequestService.ToUsages(requests, schedules, daysOff);
    }

    private static HolidayPot? FindPot(HolidayBalance balance, HolidayAccount account, DateOnly from) =>
        balance.Pots.FirstOrDefault(p => !p.IsTransfer && p.Account == account && p.EarningFrom == from);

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

    private HolidayTransfer GetTransfer(Guid id) =>
        transferRepository.GetById(id) ?? throw new KeyNotFoundException("Transfer request not found.");

    private HolidayTransferEvent NewEvent(HolidayTransfer transfer, Guid actorUserId, string? note) => new()
    {
        TransferId = transfer.Id,
        Status = transfer.Status,
        ChangedByUserId = actorUserId,
        ChangedAt = Now,
        Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
    };

    private static HolidayTransferResponse ToResponse(HolidayTransfer t, string employeeName) => new(
        t.Id, t.EmployeeId, employeeName, t.Account.ToString(),
        t.FromEarningFrom, t.Days, t.Status.ToString(), t.Comment, t.CreatedAt);

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}