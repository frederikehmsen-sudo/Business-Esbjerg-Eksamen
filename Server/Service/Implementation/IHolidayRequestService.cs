using Infrastructure.Entities;
using Service.DTOs;

namespace Service.Implementation;

public interface IHolidayRequestService
{
    HolidayRequestPreviewResponse Preview(Guid actorUserId, CreateHolidayRequestRequest request);
    HolidayRequestResponse Create(Guid actorUserId, CreateHolidayRequestRequest request);
    HolidayRequestResponse Cancel(Guid actorUserId, Guid requestId, string? note);
    List<HolidayRequestResponse> GetMine(Guid actorUserId);
    HolidayBalanceResponse GetMyBalance(Guid actorUserId, DateOnly? date);
    
    List<HolidayRequestResponse> GetPending();
    HolidayRequestResponse Approve(Guid actorUserId, Guid requestId, string? note);
    HolidayRequestResponse Decline(Guid actorUserId, Guid requestId, string? note);

 
    List<HolidayRequestResponse> GetForEmployee(Role actorRole, Guid actorUserId, Guid employeeId);
    HolidayBalanceResponse GetBalance(Role actorRole, Guid actorUserId, Guid employeeId, DateOnly? date);
    List<HolidayRequestEventResponse> GetHistory(Role actorRole, Guid actorUserId, Guid requestId);
    
    List<CalendarEntryResponse> GetCalendar(DateOnly from, DateOnly to);
}