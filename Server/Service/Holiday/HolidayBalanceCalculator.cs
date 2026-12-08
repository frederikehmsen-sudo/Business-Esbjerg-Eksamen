using Infrastructure.Entities;

namespace Service.Holiday;

public record HolidayUsage(DateOnly Date, HolidayAccount Account);


public class HolidayPot
{
    public HolidayAccount Account { get; init; }
    public DateOnly EarningFrom { get; init; }
    public DateOnly EarningTo { get; init; }
    public DateOnly UsableFrom { get; init; }
    public DateOnly UsableTo { get; init; }

    public decimal EarnedDays { get; internal set; }
    public decimal UsedDays { get; internal set; }
    public decimal TransferredOutDays { get; internal set; }
    public decimal RemainingDays => EarnedDays - UsedDays - TransferredOutDays;
    public decimal RemainingHours { get; internal set; }

    public HolidayPot? TransferredFrom { get; init; }
    public bool IsTransfer => TransferredFrom is not null;
    internal decimal TransferDays { get; init; }

    internal List<(DateOnly CreditedOn, decimal Days)> Credits { get; } = [];

    public bool IsUsableOn(DateOnly date) => date >= UsableFrom && date <= UsableTo;

    internal decimal EarnedOn(DateOnly date)
    {
        if (TransferredFrom is not { } source)
            return Credits.Where(c => c.CreditedOn <= date).Sum(c => c.Days);

        if (date < UsableFrom)
            return 0;


        var leftAtExpiry = source.EarnedOn(source.UsableTo) - source.UsedDays;
        return Math.Clamp(leftAtExpiry, 0, TransferDays);
    }
}

public record HolidayBalance(DateOnly AsOf, decimal DayLengthHours, IReadOnlyList<HolidayPot> Pots)
{
    public decimal AvailableDays(HolidayAccount account) =>
        Pots.Where(p => p.Account == account && p.IsUsableOn(AsOf)).Sum(p => p.RemainingDays);

    public decimal AvailableHours(HolidayAccount account) =>
        HolidayBalanceCalculator.RoundHours(AvailableDays(account) * DayLengthHours);
}

public class HolidayBalanceCalculator
{
    public const decimal DefaultFullTimeWeeklyHours = 37m;
    private const int WorkDaysPerWeek = 5;

    // transfers: only the APPROVED transfers of this employee.
    public HolidayBalance Calculate(
        Employee employee,
        IReadOnlyList<WorkSchedule> schedules,
        IReadOnlyList<HolidayRuleSet> ruleSets,
        IReadOnlyList<HolidayUsage> usages,
        DateOnly asOf,
        decimal fullTimeWeeklyHours = DefaultFullTimeWeeklyHours,
        IReadOnlyList<HolidayTransfer>? transfers = null)
    {
        var earned = new Dictionary<(HolidayAccount, DateOnly), HolidayPot>();
        AddAccrual(employee, ruleSets, asOf, fullTimeWeeklyHours, earned);

        var pots = earned.Values.ToList();
        pots.AddRange(TransferPots(earned, transfers ?? []));

        SpendUsages(schedules, usages, asOf, pots);

        foreach (var pot in pots)
            pot.EarnedDays = pot.EarnedOn(asOf);

        foreach (var transfer in pots.Where(p => p.IsTransfer && asOf > p.TransferredFrom!.UsableTo))
            transfer.TransferredFrom!.TransferredOutDays += transfer.EarnedDays;

        var dayLength = DayLengthForDisplay(schedules, asOf);
        foreach (var pot in pots)
            pot.RemainingHours = RoundHours(pot.RemainingDays * dayLength);

        var ordered = pots
            .OrderBy(p => p.Account)
            .ThenBy(p => p.EarningFrom)
            .ThenBy(p => p.IsTransfer)
            .ToList();
        return new HolidayBalance(asOf, dayLength, ordered);
    }

    public static decimal RoundHours(decimal hours) => Math.Round(hours, 2, MidpointRounding.AwayFromZero);

    // accrual

   
    private static void AddAccrual(
        Employee employee,
        IReadOnlyList<HolidayRuleSet> ruleSets,
        DateOnly asOf,
        decimal fullTimeWeeklyHours,
        Dictionary<(HolidayAccount, DateOnly), HolidayPot> pots)
    {
        // Holiday is only earned from the first rule set onwards. For Business Esbjerg that is
        // 1 Sep 2020, when the current Holiday Act started. Earlier holiday was frozen under the old law.
        if (ruleSets.Count == 0)
            return;

        var firstRuleSetDate = ruleSets.Min(r => r.EffectiveFrom);
        var accrualStart = Max(employee.StartDate, firstRuleSetDate);

        var lastDay = employee.EndDate is { } end && end < asOf ? end : asOf;
        if (lastDay < accrualStart)
            return;

        var fullTimeDayLength = fullTimeWeeklyHours / WorkDaysPerWeek;
        var month = new DateOnly(accrualStart.Year, accrualStart.Month, 1);

        while (month <= lastDay)
        {
            var monthEnd = month.AddMonths(1).AddDays(-1);
            var from = Max(month, accrualStart);
            var to = employee.EndDate is { } e ? Min(monthEnd, e) : monthEnd;
            var share = (to.DayNumber - from.DayNumber + 1) / (decimal)monthEnd.Day;

            // Only used to find which holiday year this month belongs to.
            var current = RuleSetFor(ruleSets, from);

            // Weeks 1–5
            var weeks1To5From = EarningYearStart(month, current.Weeks1To5EarningStartMonth);
            var weeks1To5Rules = RuleSetForYear(ruleSets, weeks1To5From);
            var weeks1To5 = GetOrCreatePot(pots, HolidayAccount.Weeks1To5, weeks1To5From,
                weeks1To5Rules.Weeks1To5EarningLengthMonths,
                weeks1To5Rules.Weeks1To5UsageStartsMonthsAfterEarningStart,
                weeks1To5Rules.Weeks1To5UsageLengthMonths);
            weeks1To5.Credits.Add((to, weeks1To5Rules.Weeks1To5DaysEarnedPerMonth * share));

            // Week 6
            var week6From = EarningYearStart(month, current.Week6EarningStartMonth);
            var week6Rules = RuleSetForYear(ruleSets, week6From);
            if (week6Rules.Week6Enabled)
            {
                var week6 = GetOrCreatePot(pots, HolidayAccount.Week6, week6From,
                    week6Rules.Week6EarningLengthMonths,
                    week6Rules.Week6UsageStartsMonthsAfterEarningStart,
                    week6Rules.Week6UsageLengthMonths);
                var daysPerMonth = week6Rules.Week6HoursEarnedPerMonth / fullTimeDayLength;
                week6.Credits.Add((to, daysPerMonth * share));
            }

            month = month.AddMonths(1);
        }
    }

    // The newest EffectiveFrom on or before the date wins; on the same date the newest created wins.
    private static HolidayRuleSet? InForceOn(IReadOnlyList<HolidayRuleSet> ruleSets, DateOnly date) =>
        ruleSets
            .Where(r => r.EffectiveFrom <= date)
            .OrderByDescending(r => r.EffectiveFrom)
            .ThenByDescending(r => r.CreatedAt)
            .FirstOrDefault();

    private static HolidayRuleSet RuleSetFor(IReadOnlyList<HolidayRuleSet> ruleSets, DateOnly monthStart) =>
        InForceOn(ruleSets, monthStart)
        ?? throw new InvalidOperationException($"No holiday rule set is in effect for {monthStart:yyyy-MM}.");

    // The rule set that governs a whole holiday year. If the very first rule set started after the
    // year began (system went live mid-year), that first rule set governs the year.
    private static HolidayRuleSet RuleSetForYear(IReadOnlyList<HolidayRuleSet> ruleSets, DateOnly earningFrom) =>
        InForceOn(ruleSets, earningFrom)
        ?? ruleSets.OrderBy(r => r.EffectiveFrom).ThenBy(r => r.CreatedAt).First();

    private static DateOnly EarningYearStart(DateOnly month, int earningStartMonth)
    {
        var startYear = month.Month >= earningStartMonth ? month.Year : month.Year - 1;
        return new DateOnly(startYear, earningStartMonth, 1);
    }

    private static HolidayPot GetOrCreatePot(
        Dictionary<(HolidayAccount, DateOnly), HolidayPot> pots,
        HolidayAccount account,
        DateOnly earningFrom,
        int earningLengthMonths,
        int usageStartsMonthsAfterEarningStart,
        int usageLengthMonths)
    {
        if (pots.TryGetValue((account, earningFrom), out var pot))
            return pot;

        var usableFrom = earningFrom.AddMonths(usageStartsMonthsAfterEarningStart);
        pot = new HolidayPot
        {
            Account = account,
            EarningFrom = earningFrom,
            EarningTo = earningFrom.AddMonths(earningLengthMonths).AddDays(-1),
            UsableFrom = usableFrom,
            UsableTo = usableFrom.AddMonths(usageLengthMonths).AddDays(-1),
        };
        pots[(account, earningFrom)] = pot;
        return pot;
    }

    // transfers
    private static IEnumerable<HolidayPot> TransferPots(
        Dictionary<(HolidayAccount, DateOnly), HolidayPot> earned,
        IReadOnlyList<HolidayTransfer> transfers) =>
        transfers
            .GroupBy(t => (t.Account, t.FromEarningFrom))
            .Where(g => earned.ContainsKey(g.Key))
            .Select(g =>
            {
                var source = earned[g.Key];
                var periodMonths = (source.EarningTo.Year - source.EarningFrom.Year) * 12
                                   + source.EarningTo.Month - source.EarningFrom.Month + 1;
                return new HolidayPot
                {
                    Account = source.Account,
                    EarningFrom = source.EarningFrom,
                    EarningTo = source.EarningTo,
                    UsableFrom = source.UsableTo.AddDays(1),
                    UsableTo = source.UsableTo.AddDays(1).AddMonths(periodMonths).AddDays(-1),
                    TransferredFrom = source,
                    TransferDays = g.Sum(t => t.Days),
                };
            });

    // usage

    private static void SpendUsages(
        IReadOnlyList<WorkSchedule> schedules,
        IReadOnlyList<HolidayUsage> usages,
        DateOnly asOf,
        IReadOnlyList<HolidayPot> pots)
    {
        foreach (var usage in usages.Where(u => u.Date <= asOf).OrderBy(u => u.Date))
        {
            var cost = CostInDays(schedules, usage.Date);
            if (cost == 0)
                continue;


            var usable = pots
                .Where(p => p.Account == usage.Account && p.IsUsableOn(usage.Date))
                .OrderBy(p => p.UsableTo)
                .ThenBy(p => !p.IsTransfer)
                .ToList();

            if (usable.Count == 0)
                throw new InvalidOperationException(
                    $"No {usage.Account} holiday can be used on {usage.Date:yyyy-MM-dd}.");

            var left = cost;
            foreach (var pot in usable)
            {
                var available = pot.EarnedOn(usage.Date) - pot.UsedDays;
                if (available <= 0)
                    continue;

                var take = Math.Min(available, left);
                pot.UsedDays += take;
                left -= take;
                if (left == 0)
                    break;
            }

            if (left > 0)
                usable[^1].UsedDays += left;
        }
    }

    public static decimal CostInDays(IReadOnlyList<WorkSchedule> schedules, DateOnly date)
    {
        var schedule = ActiveSchedule(schedules, date)
                       ?? throw new InvalidOperationException($"No work schedule on {date:yyyy-MM-dd}.");

        var dayLength = DayLength(schedule);
        return dayLength == 0 ? 0 : WeekdayHours(schedule, date.DayOfWeek) / dayLength;
    }

    public static decimal CostInHours(IReadOnlyList<WorkSchedule> schedules, DateOnly date)
    {
        var schedule = ActiveSchedule(schedules, date)
                       ?? throw new InvalidOperationException($"No work schedule on {date:yyyy-MM-dd}.");
        return WeekdayHours(schedule, date.DayOfWeek);
    }

    // schedule helpers

    private static WorkSchedule? ActiveSchedule(IReadOnlyList<WorkSchedule> schedules, DateOnly date) =>
        schedules.FirstOrDefault(s => s.ValidFrom <= date && (s.ValidTo is null || s.ValidTo >= date));

    private static decimal DayLengthForDisplay(IReadOnlyList<WorkSchedule> schedules, DateOnly date)
    {
        var schedule = ActiveSchedule(schedules, date)
                       ?? schedules.Where(s => s.ValidFrom <= date).MaxBy(s => s.ValidFrom)
                       ?? schedules.MinBy(s => s.ValidFrom);

        return schedule is null ? 0 : DayLength(schedule);
    }

    public static decimal WeeklyHours(WorkSchedule s) =>
        Hours(s.MondayFrom, s.MondayTo) + Hours(s.TuesdayFrom, s.TuesdayTo) +
        Hours(s.WednesdayFrom, s.WednesdayTo) + Hours(s.ThursdayFrom, s.ThursdayTo) +
        Hours(s.FridayFrom, s.FridayTo);

    public static decimal DayLength(WorkSchedule s) => WeeklyHours(s) / WorkDaysPerWeek;

    private static decimal WeekdayHours(WorkSchedule s, DayOfWeek day) => day switch
    {
        DayOfWeek.Monday => Hours(s.MondayFrom, s.MondayTo),
        DayOfWeek.Tuesday => Hours(s.TuesdayFrom, s.TuesdayTo),
        DayOfWeek.Wednesday => Hours(s.WednesdayFrom, s.WednesdayTo),
        DayOfWeek.Thursday => Hours(s.ThursdayFrom, s.ThursdayTo),
        DayOfWeek.Friday => Hours(s.FridayFrom, s.FridayTo),
        _ => 0m,
    };

    private static decimal Hours(TimeOnly? from, TimeOnly? to) =>
        from is { } f && to is { } t && t > f ? (decimal)(t - f).TotalHours : 0m;

    private static DateOnly Max(DateOnly a, DateOnly b) => a > b ? a : b;
    private static DateOnly Min(DateOnly a, DateOnly b) => a < b ? a : b;
}