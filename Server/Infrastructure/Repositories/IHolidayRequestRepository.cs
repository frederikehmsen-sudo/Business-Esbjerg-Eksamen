using Infrastructure.Entities;

namespace Infrastructure.Repositories;

public interface IHolidayRequestRepository
{
    HolidayRequest? GetById(Guid id);
    List<HolidayRequest> GetForEmployee(Guid employeeId);
    List<HolidayRequest> GetByStatus(List<HolidayRequestStatus> statuses);
    List<HolidayRequest> GetInRange(DateOnly from, DateOnly to, List<HolidayRequestStatus> statuses);
    List<HolidayRequestEvent> GetHistory(Guid requestId);
    List<DateOnly> GetCalendarDaysOff(DateOnly from, DateOnly to);
    void Add(HolidayRequest request, HolidayRequestEvent firstEvent);
    void UpdateStatus(HolidayRequest request, HolidayRequestEvent statusEvent);
}