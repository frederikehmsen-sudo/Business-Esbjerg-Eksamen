using Infrastructure.Entities;
using Service.DTOs;

namespace Service.Implementation;

public interface IHolidayTransferService
{
    HolidayTransferResponse Create(Guid actorUserId, CreateHolidayTransferRequest request);
    HolidayTransferResponse Cancel(Guid actorUserId, Guid transferId, string? note);
    List<HolidayTransferResponse> GetMine(Guid actorUserId);

    List<HolidayTransferResponse> GetPending();
    HolidayTransferResponse Approve(Guid actorUserId, Guid transferId, string? note);
    HolidayTransferResponse Decline(Guid actorUserId, Guid transferId, string? note);

    List<HolidayTransferResponse> GetForEmployee(Role actorRole, Guid actorUserId, Guid employeeId);
    List<HolidayRequestEventResponse> GetHistory(Role actorRole, Guid actorUserId, Guid transferId);
}