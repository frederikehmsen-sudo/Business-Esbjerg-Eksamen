using Infrastructure.Entities;

namespace Infrastructure.Repositories;

public interface IHolidayTransferRepository
{
    HolidayTransfer? GetById(Guid id);
    List<HolidayTransfer> GetForEmployee(Guid employeeId);
    List<HolidayTransfer> GetByStatus(List<HolidayRequestStatus> statuses);
    List<HolidayTransferEvent> GetHistory(Guid transferId);
    void Add(HolidayTransfer transfer, HolidayTransferEvent firstEvent);
    void UpdateStatus(HolidayTransfer transfer, HolidayTransferEvent statusEvent);
}