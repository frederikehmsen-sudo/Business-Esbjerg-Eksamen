using Infrastructure.DataAccess;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Data;

namespace Infrastructure.Repositories;

public class HolidayRequestRepository(AppDatabase db) : IHolidayRequestRepository
{
    public HolidayRequest? GetById(Guid id) =>
        db.HolidayRequests.FirstOrDefault(r => r.Id == id);

    public List<HolidayRequest> GetForEmployee(Guid employeeId) =>
        db.HolidayRequests
            .Where(r => r.EmployeeId == employeeId)
            .OrderBy(r => r.StartDate)
            .ToList();

    public List<HolidayRequest> GetByStatus(List<HolidayRequestStatus> statuses) =>
        db.HolidayRequests
            .Where(r => statuses.Contains(r.Status))
            .OrderBy(r => r.CreatedAt)
            .ToList();

    public List<HolidayRequest> GetInRange(DateOnly from, DateOnly to, List<HolidayRequestStatus> statuses) =>
        db.HolidayRequests
            .Where(r => r.StartDate <= to && r.EndDate >= from && statuses.Contains(r.Status))
            .OrderBy(r => r.StartDate)
            .ToList();

    public List<HolidayRequestEvent> GetHistory(Guid requestId) =>
        db.HolidayRequestEvents
            .Where(e => e.RequestId == requestId)
            .OrderBy(e => e.ChangedAt)
            .ToList();

    public List<DateOnly> GetCalendarDaysOff(DateOnly from, DateOnly to) =>
        db.CalendarDayOffs
            .Where(d => d.Date >= from && d.Date <= to)
            .Select(d => d.Date)
            .ToList();

    public void Add(HolidayRequest request, HolidayRequestEvent firstEvent)
    {
        using var tr = db.BeginTransaction();
        db.Insert(request);
        db.Insert(firstEvent);
        tr.Commit();
    }

    public void UpdateStatus(HolidayRequest request, HolidayRequestEvent statusEvent)
    {
        using var tr = db.BeginTransaction();
        db.HolidayRequests
            .Where(r => r.Id == request.Id)
            .Set(r => r.Status, request.Status)
            .Update();
        db.Insert(statusEvent);
        tr.Commit();
    }
}