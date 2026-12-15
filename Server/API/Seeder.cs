using Infrastructure.DataAccess;
using Infrastructure.Entities;
using LinqToDB;
using LinqToDB.Data;
using Service.Implementation;
using Service.Presets;
using Service.Security;

namespace API;

public class Seeder(AppDatabase db, IPasswordHasher passwordHasher, IConfiguration config)
{
    private static readonly Guid AdminId = Guid.Parse("11111111-1111-1111-1111-111111111111");
    private static readonly Guid AccountantId = Guid.Parse("22222222-2222-2222-2222-222222222222");
    private static readonly Guid BusinessEsbjergRuleSetId = Guid.Parse("33333333-3333-3333-3333-333333333333");
    private static readonly Guid EmployeeUserId = Guid.Parse("44444444-4444-4444-4444-444444444444");
    private static readonly Guid EmployeeProfileId = Guid.Parse("55555555-5555-5555-5555-555555555555");

    private const int FirstCalendarYear = 2020;

    // Seed password comes from configuration (user-secrets locally, Fly secret in production).
    // It is never stored in the repository.
    private string SeedPassword
    {
        get
        {
            var password = config["SeedPassword"];
            if (string.IsNullOrWhiteSpace(password))
                throw new InvalidOperationException("SeedPassword must be configured");
            return password;
        }
    }

    public void Seed()
    {
        db.CreateTable<Employee>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<HolidayRuleSet>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<CalendarDayOff>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<User>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<WorkSchedule>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<HolidayRequest>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<HolidayRequestEvent>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<HolidayTransfer>(tableOptions: TableOptions.CreateIfNotExists);
        db.CreateTable<HolidayTransferEvent>(tableOptions: TableOptions.CreateIfNotExists);

        SeedUsers();
        SeedHolidayRuleSet();
        SeedEmployee();
        SeedCalendarDaysOff();
    }

    private void SeedUsers()
    {
        if (db.Users.Count() != 0)
            return;

        db.Insert(new User
        {
            Id = AdminId,
            Username = "Admin",
            Password = passwordHasher.HashAndSaltPassword(SeedPassword),
            Role = Role.Admin
        });
        db.Insert(new User
        {
            Id = AccountantId,
            Username = "Accountant",
            Password = passwordHasher.HashAndSaltPassword(SeedPassword),
            Role = Role.Accountant
        });
    }

    private void SeedEmployee()
    {
        if (db.Employees.Any(e => e.Id == EmployeeProfileId))
            return;

        var startDate = new DateOnly(2021, 1, 4);
        var from = new TimeOnly(8, 0);
        var to = new TimeOnly(15, 24);

        using var tr = db.BeginTransaction();

        if (!db.Users.Any(u => u.Id == EmployeeUserId))
        {
            db.Insert(new User
            {
                Id = EmployeeUserId,
                Username = "Employee",
                Password = passwordHasher.HashAndSaltPassword(SeedPassword),
                Role = Role.Employee
            });
        }

        db.Insert(new Employee
        {
            Id = EmployeeProfileId,
            UserId = EmployeeUserId,
            Name = "Test Employee",
            Email = "employee@businessesbjerg.com",
            StartDate = startDate,
            EmploymentType = EmploymentType.FullTime
        });

        db.Insert(new WorkSchedule
        {
            EmployeeId = EmployeeProfileId,
            ValidFrom = startDate,
            ValidTo = null,
            MondayFrom = from, MondayTo = to,
            TuesdayFrom = from, TuesdayTo = to,
            WednesdayFrom = from, WednesdayTo = to,
            ThursdayFrom = from, ThursdayTo = to,
            FridayFrom = from, FridayTo = to
        });

        tr.Commit();
    }

    private void SeedHolidayRuleSet()
    {
        if (db.HolidayRuleSets.Any(r => r.Id == BusinessEsbjergRuleSetId))
            return;

        var businessEsbjerg = HolidayRuleSetPresets.FerielovenWith6thWeek();
        businessEsbjerg.Name = "Business Esbjerg";
        businessEsbjerg.EffectiveFrom = new DateOnly(2020, 9, 1);

        var ruleSet = HolidayRuleSetMapper.ToEntity(
            businessEsbjerg,
            actorId: AdminId,
            createdAt: new DateTime(2020, 9, 1, 0, 0, 0, DateTimeKind.Utc));
        ruleSet.Id = BusinessEsbjergRuleSetId;

        db.Insert(ruleSet);
    }

    // Seeds Danish public holidays + company days off from 2020 up to next year.
    private const int CalendarYearsAhead = 3;

    // Runs on every startup: makes sure Danish public holidays exist
    private void SeedCalendarDaysOff()
    {
        var lastYear = DateTime.Today.Year + CalendarYearsAhead;

        for (var year = FirstCalendarYear; year <= lastYear; year++)
        {
            var yearStart = new DateOnly(year, 1, 1);
            var yearEnd = new DateOnly(year, 12, 31);

            var alreadySeeded = db.CalendarDayOffs.Any(d =>
                d.Date >= yearStart && d.Date <= yearEnd && d.Type == DayOffType.PublicHoliday);
            if (alreadySeeded)
                continue;

            foreach (var day in DanishHolidayCalendar.ForYear(year))
                db.Insert(CalendarDayOffMapper.ToEntity(day));
        }
    }
}