using Infrastructure.Entities;

namespace Service.DTOs;


public class CreateHolidayRequestRequest
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public HolidayAccount? Account { get; set; }
    public string? Comment { get; set; }
}


public class HolidayDecisionRequest
{
    public string? Note { get; set; }
}


public record HolidayRequestResponse(
    Guid Id, Guid EmployeeId, string EmployeeName, string Account,
    DateOnly StartDate, DateOnly EndDate, int WorkingDays, decimal Hours,
    string Status, string? Comment, DateTime CreatedAt);

public record HolidayDayCostResponse(DateOnly Date, decimal Hours);

public record HolidayRequestPreviewResponse(
    DateOnly StartDate, DateOnly EndDate, string Account,
    List<HolidayDayCostResponse> Days, decimal TotalHours);

public record HolidayRequestEventResponse(
    string Status, Guid ChangedByUserId, DateTime ChangedAt, string? Note);

public record AccountBalanceResponse(decimal AvailableDays, decimal AvailableHours);

public record HolidayPeriodResponse(
    string Account,
    DateOnly EarningFrom, DateOnly EarningTo,
    DateOnly UsableFrom, DateOnly UsableTo,
    decimal EarnedDays, decimal UsedDays, decimal RemainingDays, decimal RemainingHours,
    bool Expired, decimal TransferredOutDays, bool IsTransfer,
    decimal EarnedHours, decimal UsedHours);

public record HolidayBalanceResponse(
    Guid EmployeeId, string EmployeeName, DateOnly AsOf, decimal DayLengthHours,
    AccountBalanceResponse Weeks1To5, AccountBalanceResponse Week6,
    List<HolidayPeriodResponse> Periods);

public record CalendarEntryResponse(
    Guid RequestId, Guid EmployeeId, string EmployeeName,
    DateOnly StartDate, DateOnly EndDate, string Status);