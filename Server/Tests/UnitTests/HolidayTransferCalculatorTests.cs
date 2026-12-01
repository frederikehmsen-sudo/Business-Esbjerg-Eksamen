using Infrastructure.Entities;
using Service.DTOs;
using Service.Holiday;
using Service.Implementation;
using Service.Presets;

namespace Tests.UnitTests;

public class HolidayTransferCalculatorTests
{
    private readonly HolidayBalanceCalculator _calculator = new();

    private static readonly DateOnly Year2024 = new(2024, 9, 1); 

    [Fact]
    public void Calculate_ApprovedTransfer_IsUsableInTheNextHolidayYear()
    {
        
        var employee = NewEmployee(Year2024);
        var schedules = new List<WorkSchedule> { FullTime(employee.StartDate) };
        var transfer = Transfer(Year2024, 5m);

        
        var balance = _calculator.Calculate(employee, schedules, Rules(), [], new DateOnly(2026, 1, 1),
            transfers: [transfer]);
        
        
        Assert.Equal(13.32m, balance.AvailableDays(HolidayAccount.Weeks1To5));
        var source = balance.Pots.Single(p => !p.IsTransfer && p.EarningFrom == Year2024);
        Assert.Equal(5m, source.TransferredOutDays);
    }

    [Fact]
    public void Calculate_Transfer_IsCappedAtWhatWasLeftOnTheExpiryDate()
    {
        
        var employee = NewEmployee(Year2024);
        var schedules = new List<WorkSchedule> { FullTime(employee.StartDate) };
        var usages = Weekdays(new DateOnly(2025, 10, 1), 23);
        var transfer = Transfer(Year2024, 5m);

        
        var balance = _calculator.Calculate(employee, schedules, Rules(), usages, new DateOnly(2026, 1, 1),
            transfers: [transfer]);

        
        var transferred = balance.Pots.Single(p => p.IsTransfer);
        Assert.Equal(1.96m, transferred.EarnedDays);
    }

    [Fact]
    public void Calculate_TransferredDays_AreSpentBeforeNewlyEarnedDays()
    {
        
        var employee = NewEmployee(Year2024);
        var schedules = new List<WorkSchedule> { FullTime(employee.StartDate) };
        var dayOff = new HolidayUsage(new DateOnly(2026, 1, 5), HolidayAccount.Weeks1To5); 
        var transfer = Transfer(Year2024, 5m);

        
        var balance = _calculator.Calculate(employee, schedules, Rules(), [dayOff], new DateOnly(2026, 1, 5),
            transfers: [transfer]);

        
        Assert.Equal(1m, balance.Pots.Single(p => p.IsTransfer).UsedDays);
        Assert.Equal(0m, balance.Pots.Single(p => !p.IsTransfer && p.EarningFrom == new DateOnly(2025, 9, 1)).UsedDays);
    }

    [Theory]
    [InlineData("2025-12-31", 12, "2025-12-31")] 
    [InlineData("2028-04-30", 9, "2027-09-30")]  
    public void TransferDeadline_IsLastDayOfDeadlineMonthBeforeExpiry(string expiry, int month, string expected)
    {
        Assert.Equal(DateOnly.Parse(expected),
            HolidayTransferServiceDeadline(DateOnly.Parse(expiry), month));
    }

    
    private static DateOnly HolidayTransferServiceDeadline(DateOnly expiry, int month)
    {
        var method = typeof(HolidayTransferService).GetMethod("TransferDeadline",
            System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Static)!;
        return (DateOnly)method.Invoke(null, [expiry, month])!;
    }

    private static HolidayTransfer Transfer(DateOnly from, decimal days) => new()
    {
        Account = HolidayAccount.Weeks1To5,
        FromEarningFrom = from,
        Days = days,
        Status = HolidayRequestStatus.Approved,
    };

    private static List<HolidayUsage> Weekdays(DateOnly from, int count)
    {
        var result = new List<HolidayUsage>();
        for (var d = from; result.Count < count; d = d.AddDays(1))
            if (d.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday))
                result.Add(new HolidayUsage(d, HolidayAccount.Weeks1To5));
        return result;
    }

    private static Employee NewEmployee(DateOnly start) => new() { StartDate = start };

    private static WorkSchedule FullTime(DateOnly validFrom)
    {
        var from = new TimeOnly(8, 0);
        var to = new TimeOnly(15, 24);
        return new WorkSchedule
        {
            ValidFrom = validFrom,
            MondayFrom = from, MondayTo = to,
            TuesdayFrom = from, TuesdayTo = to,
            WednesdayFrom = from, WednesdayTo = to,
            ThursdayFrom = from, ThursdayTo = to,
            FridayFrom = from, FridayTo = to
        };
    }

    private static List<HolidayRuleSet> Rules()
    {
        CreateHolidayRuleSetRequest preset = HolidayRuleSetPresets.FerielovenMinimum();
        preset.EffectiveFrom = new DateOnly(2000, 1, 1);
        return [HolidayRuleSetMapper.ToEntity(preset, Guid.Empty, DateTime.MinValue)];
    }
}