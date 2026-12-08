using Infrastructure.Entities;
using Infrastructure.Repositories;
using NSubstitute;
using Service.DTOs;
using Service.Holiday;
using Service.Implementation;
using Service.Presets;

namespace Tests.UnitTests;

public class HolidayRequestServiceTests
{
    private static readonly DateOnly Today = new(2026, 12, 1);

    private readonly IHolidayRequestRepository _requestRepository = Substitute.For<IHolidayRequestRepository>();
    private readonly IHolidayTransferRepository _transferRepository = Substitute.For<IHolidayTransferRepository>();
    private readonly IEmployeeRepository _employeeRepository = Substitute.For<IEmployeeRepository>();
    private readonly IWorkScheduleRepository _scheduleRepository = Substitute.For<IWorkScheduleRepository>();
    private readonly IHolidayRuleSetRepository _ruleSetRepository = Substitute.For<IHolidayRuleSetRepository>();
    private readonly HolidayRequestService _service;

    private readonly Guid _employeeUserId = Guid.NewGuid();
    private readonly Guid _accountantUserId = Guid.NewGuid();
    private readonly Employee _employee;

    public HolidayRequestServiceTests()
    {

        _employee = new Employee { UserId = _employeeUserId, Name = "Anna", StartDate = new DateOnly(2025, 1, 1) };
        _employeeRepository.GetByUserId(_employeeUserId).Returns(_employee);
        _employeeRepository.GetById(_employee.Id).Returns(_employee);

        _scheduleRepository.GetForEmployee(_employee.Id).Returns(new List<WorkSchedule> { Schedule() });
        _ruleSetRepository.GetAll().Returns(Rules());

       
        _requestRepository.GetForEmployee(Arg.Any<Guid>()).Returns(new List<HolidayRequest>());
        _requestRepository.GetCalendarDaysOff(Arg.Any<DateOnly>(), Arg.Any<DateOnly>()).Returns(new List<DateOnly>());
        _transferRepository.GetForEmployee(Arg.Any<Guid>()).Returns(new List<HolidayTransfer>());

        _service = new HolidayRequestService(
            _requestRepository,
            _transferRepository,
            _employeeRepository,
            _scheduleRepository,
            _ruleSetRepository,
            new HolidayBalanceCalculator(),
            new FixedTimeProvider(Today));
    }

 

    [Fact]
    public void Create_ValidRequest_SavesPendingRequestAndSkipsWeekend()
    {
        
        var request = NewRequest(new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 8), HolidayAccount.Weeks1To5);

      
        var result = _service.Create(_employeeUserId, request);

      
        Assert.Equal("Pending", result.Status);
        Assert.Equal(6, result.WorkingDays);
        Assert.Equal(44.5m, result.Hours);
        _requestRepository.Received(1).Add(
            Arg.Is<HolidayRequest>(r => r.Status == HolidayRequestStatus.Pending),
            Arg.Any<HolidayRequestEvent>());
    }

    [Fact]
    public void Create_LessThanOneMonthNotice_Throws()
    {
     
        var request = NewRequest(new DateOnly(2026, 12, 10), new DateOnly(2026, 12, 11), HolidayAccount.Weeks1To5);

      
        Assert.Throws<ArgumentException>(() => _service.Create(_employeeUserId, request));
        _requestRepository.DidNotReceive().Add(Arg.Any<HolidayRequest>(), Arg.Any<HolidayRequestEvent>());
    }

    [Fact]
    public void Create_MoreWeek6ThanAvailable_Throws()
    {
       
        var request = NewRequest(new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 12), HolidayAccount.Week6);

    
        Assert.Throws<ArgumentException>(() => _service.Create(_employeeUserId, request));
        _requestRepository.DidNotReceive().Add(Arg.Any<HolidayRequest>(), Arg.Any<HolidayRequestEvent>());
    }

   

    [Fact]
    public void Approve_PendingRequest_IsApprovedAndSavedInHistory()
    {
      
        var request = ExistingRequest(HolidayRequestStatus.Pending,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 1), HolidayAccount.Weeks1To5);

    
        var result = _service.Approve(_accountantUserId, request.Id, "Enjoy");

     
        Assert.Equal("Approved", result.Status);
        _requestRepository.Received(1).UpdateStatus(request, Arg.Is<HolidayRequestEvent>(e =>
            e.Status == HolidayRequestStatus.Approved &&
            e.ChangedByUserId == _accountantUserId &&
            e.Note == "Enjoy"));
    }

    [Fact]
    public void Approve_NotEnoughBalance_ThrowsAndStaysPending()
    {
      
        var request = ExistingRequest(HolidayRequestStatus.Pending,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 12), HolidayAccount.Week6);

        
        Assert.Throws<ArgumentException>(() => _service.Approve(_accountantUserId, request.Id, null));
        Assert.Equal(HolidayRequestStatus.Pending, request.Status);
        _requestRepository.DidNotReceive().UpdateStatus(Arg.Any<HolidayRequest>(), Arg.Any<HolidayRequestEvent>());
    }

    [Fact]
    public void Decline_PendingRequest_IsDeclined()
    {
        
        var request = ExistingRequest(HolidayRequestStatus.Pending,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 5), HolidayAccount.Weeks1To5);

        
        var result = _service.Decline(_accountantUserId, request.Id, "Too busy that week");

        
        Assert.Equal("Declined", result.Status);
        _requestRepository.Received(1).UpdateStatus(request, Arg.Is<HolidayRequestEvent>(e =>
            e.Status == HolidayRequestStatus.Declined && e.Note == "Too busy that week"));
    }

  

    [Fact]
    public void Cancel_PendingRequest_IsCancelledDirectly()
    {
     
        var request = ExistingRequest(HolidayRequestStatus.Pending,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 5), HolidayAccount.Weeks1To5);

      
        var result = _service.Cancel(_employeeUserId, request.Id, null);

   
        Assert.Equal("Cancelled", result.Status);
    }

    [Fact]
    public void Cancel_ApprovedNotStarted_NeedsAccountantApproval()
    {
     
        var request = ExistingRequest(HolidayRequestStatus.Approved,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 5), HolidayAccount.Weeks1To5);

        
        var result = _service.Cancel(_employeeUserId, request.Id, null);

       
        Assert.Equal("CancellationRequested", result.Status);
    }

    [Fact]
    public void Cancel_HolidayAlreadyStarted_Throws()
    {
        
        var request = ExistingRequest(HolidayRequestStatus.Approved,
            new DateOnly(2026, 11, 30), new DateOnly(2026, 12, 4), HolidayAccount.Weeks1To5);

      
        Assert.Throws<InvalidOperationException>(() => _service.Cancel(_employeeUserId, request.Id, null));
        Assert.Equal(HolidayRequestStatus.Approved, request.Status);
    }
    
    [Fact]
    public void Create_FullWeek6_IsAllowed()
    {
        // Arrange
        var request = NewRequest(new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 5), HolidayAccount.Week6);

        // Act
        var result = _service.Create(_employeeUserId, request);

        // Assert
        Assert.Equal(5, result.WorkingDays);
        Assert.Equal(37m, result.Hours);
    }
    
    [Fact]
    public void GetMine_DayOffAddedInsideApprovedHoliday_TotalsFollowTheNewDayOff()
    {
        // Arrange
        var request = ExistingRequest(HolidayRequestStatus.Approved,
            new DateOnly(2027, 2, 1), new DateOnly(2027, 2, 5), HolidayAccount.Weeks1To5);
        request.WorkingDays = 5;
        request.Hours = 37m;
        
        _requestRepository.GetCalendarDaysOff(Arg.Any<DateOnly>(), Arg.Any<DateOnly>())
            .Returns(new List<DateOnly> { new(2027, 2, 3) });

        //Act
        var result = Assert.Single(_service.GetMine(_employeeUserId));

        //Assert
        Assert.Equal(4, result.WorkingDays);
        Assert.Equal(29.5m, result.Hours);
    }



    private HolidayRequest ExistingRequest(HolidayRequestStatus status, DateOnly start, DateOnly end, HolidayAccount account)
    {
        var request = new HolidayRequest
        {
            EmployeeId = _employee.Id,
            StartDate = start,
            EndDate = end,
            Account = account,
            Status = status,
        };
        _requestRepository.GetById(request.Id).Returns(request);
        _requestRepository.GetForEmployee(_employee.Id).Returns(new List<HolidayRequest> { request });
        return request;
    }

    private static CreateHolidayRequestRequest NewRequest(DateOnly start, DateOnly end, HolidayAccount account) => new()
    {
        StartDate = start,
        EndDate = end,
        Account = account,
    };

    private WorkSchedule Schedule()
    {
        var from = new TimeOnly(8, 0);
        var to = new TimeOnly(15, 30);
        return new WorkSchedule
        {
            EmployeeId = _employee.Id,
            ValidFrom = _employee.StartDate,
            MondayFrom = from, MondayTo = to,
            TuesdayFrom = from, TuesdayTo = to,
            WednesdayFrom = from, WednesdayTo = to,
            ThursdayFrom = from, ThursdayTo = to,
            FridayFrom = from, FridayTo = new TimeOnly(15, 0),
        };
    }

    private static List<HolidayRuleSet> Rules()
    {
        var preset = HolidayRuleSetPresets.FerielovenWith6thWeek();
        preset.EffectiveFrom = new DateOnly(2000, 1, 1);
        return [HolidayRuleSetMapper.ToEntity(preset, Guid.Empty, DateTime.MinValue)];
    }
}