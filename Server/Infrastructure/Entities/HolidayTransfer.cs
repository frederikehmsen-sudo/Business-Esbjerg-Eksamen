using LinqToDB.Mapping;

namespace Infrastructure.Entities;


public class HolidayTransfer
{
    [PrimaryKey] public Guid Id { get; set; } = Guid.NewGuid();
    public Guid EmployeeId { get; set; }
    public HolidayAccount Account { get; set; }

    
    public DateOnly FromEarningFrom { get; set; }

    public decimal Days { get; set; }

    
    public HolidayRequestStatus Status { get; set; }
    public string? Comment { get; set; }
    public DateTime CreatedAt { get; set; }
}