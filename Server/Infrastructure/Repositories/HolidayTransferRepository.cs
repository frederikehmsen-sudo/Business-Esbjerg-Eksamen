using Infrastructure.DataAccess;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Data;

namespace Infrastructure.Repositories;

public class HolidayTransferRepository(AppDatabase db) : IHolidayTransferRepository
{
    public HolidayTransfer? GetById(Guid id) =>
        db.HolidayTransfers.FirstOrDefault(t => t.Id == id);

    public List<HolidayTransfer> GetForEmployee(Guid employeeId) =>
        db.HolidayTransfers
            .Where(t => t.EmployeeId == employeeId)
            .OrderBy(t => t.FromEarningFrom)
            .ToList();

    public List<HolidayTransfer> GetByStatus(List<HolidayRequestStatus> statuses) =>
        db.HolidayTransfers
            .Where(t => statuses.Contains(t.Status))
            .OrderBy(t => t.CreatedAt)
            .ToList();

    public List<HolidayTransferEvent> GetHistory(Guid transferId) =>
        db.HolidayTransferEvents
            .Where(e => e.TransferId == transferId)
            .OrderBy(e => e.ChangedAt)
            .ToList();

    public void Add(HolidayTransfer transfer, HolidayTransferEvent firstEvent)
    {
        using var tr = db.BeginTransaction();
        db.Insert(transfer);
        db.Insert(firstEvent);
        tr.Commit();
    }

    public void UpdateStatus(HolidayTransfer transfer, HolidayTransferEvent statusEvent)
    {
        using var tr = db.BeginTransaction();
        db.HolidayTransfers
            .Where(t => t.Id == transfer.Id)
            .Set(t => t.Status, transfer.Status)
            .Update();
        db.Insert(statusEvent);
        tr.Commit();
    }
}