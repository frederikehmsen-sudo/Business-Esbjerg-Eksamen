using Infrastructure.Entities;

namespace Service.DTOs;

public class CreateHolidayTransferRequest
{
    public HolidayAccount? Account { get; set; }

  
    public DateOnly? FromEarningFrom { get; set; }

    public decimal? Days { get; set; }
    public string? Comment { get; set; }
}

public record HolidayTransferResponse(
    Guid Id, Guid EmployeeId, string EmployeeName, string Account,
    DateOnly FromEarningFrom, decimal Days,
    string Status, string? Comment, DateTime CreatedAt);