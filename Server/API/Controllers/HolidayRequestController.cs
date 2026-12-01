using System.Security.Claims;
using Infrastructure.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Service.DTOs;
using Service.Implementation;

namespace API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class HolidayRequestController(IHolidayRequestService holidayRequestService) : ControllerBase
{
    private Role ActorRole => Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);
    private Guid ActorId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    
    [Authorize(Roles = "Employee")]
    [HttpPost("preview")]
    [ProducesResponseType(typeof(HolidayRequestPreviewResponse), StatusCodes.Status200OK)]
    public IActionResult Preview([FromBody] CreateHolidayRequestRequest request) =>
        Run(() => holidayRequestService.Preview(ActorId, request));

    [Authorize(Roles = "Employee")]
    [HttpPost]
    [ProducesResponseType(typeof(HolidayRequestResponse), StatusCodes.Status201Created)]
    public IActionResult Create([FromBody] CreateHolidayRequestRequest request) =>
        Run(() => holidayRequestService.Create(ActorId, request), StatusCodes.Status201Created);

    [Authorize(Roles = "Employee")]
    [HttpGet("me")]
    [ProducesResponseType(typeof(List<HolidayRequestResponse>), StatusCodes.Status200OK)]
    public IActionResult GetMine() =>
        Run(() => holidayRequestService.GetMine(ActorId));

    [Authorize(Roles = "Employee")]
    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(typeof(HolidayRequestResponse), StatusCodes.Status200OK)]
    public IActionResult Cancel(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => holidayRequestService.Cancel(ActorId, id, request?.Note));

    
    [Authorize(Roles = "Employee")]
    [HttpGet("balance/me")]
    [ProducesResponseType(typeof(HolidayBalanceResponse), StatusCodes.Status200OK)]
    public IActionResult GetMyBalance([FromQuery] DateOnly? date) =>
        Run(() => holidayRequestService.GetMyBalance(ActorId, date));


    [Authorize(Roles = "Accountant,Admin")]
    [HttpGet("pending")]
    [ProducesResponseType(typeof(List<HolidayRequestResponse>), StatusCodes.Status200OK)]
    public IActionResult GetPending() =>
        Run(() => holidayRequestService.GetPending());

    [Authorize(Roles = "Accountant")]
    [HttpPost("{id:guid}/approve")]
    [ProducesResponseType(typeof(HolidayRequestResponse), StatusCodes.Status200OK)]
    public IActionResult Approve(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => holidayRequestService.Approve(ActorId, id, request?.Note));

    [Authorize(Roles = "Accountant")]
    [HttpPost("{id:guid}/decline")]
    [ProducesResponseType(typeof(HolidayRequestResponse), StatusCodes.Status200OK)]
    public IActionResult Decline(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => holidayRequestService.Decline(ActorId, id, request?.Note));

   

    [HttpGet("employee/{employeeId:guid}")]
    [ProducesResponseType(typeof(List<HolidayRequestResponse>), StatusCodes.Status200OK)]
    public IActionResult GetForEmployee(Guid employeeId) =>
        Run(() => holidayRequestService.GetForEmployee(ActorRole, ActorId, employeeId));

    [HttpGet("balance/employee/{employeeId:guid}")]
    [ProducesResponseType(typeof(HolidayBalanceResponse), StatusCodes.Status200OK)]
    public IActionResult GetBalance(Guid employeeId, [FromQuery] DateOnly? date) =>
        Run(() => holidayRequestService.GetBalance(ActorRole, ActorId, employeeId, date));

    [HttpGet("{id:guid}/history")]
    [ProducesResponseType(typeof(List<HolidayRequestEventResponse>), StatusCodes.Status200OK)]
    public IActionResult GetHistory(Guid id) =>
        Run(() => holidayRequestService.GetHistory(ActorRole, ActorId, id));

 

    [HttpGet("calendar")]
    [ProducesResponseType(typeof(List<CalendarEntryResponse>), StatusCodes.Status200OK)]
    public IActionResult GetCalendar([FromQuery] DateOnly from, [FromQuery] DateOnly to) =>
        Run(() => holidayRequestService.GetCalendar(from, to));

    
    private IActionResult Run(Func<object> action, int successStatus = StatusCodes.Status200OK)
    {
        try { return StatusCode(successStatus, action()); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (KeyNotFoundException e) { return NotFound(e.Message); }
        catch (InvalidOperationException e) { return Conflict(e.Message); }
        catch (ArgumentException e) { return BadRequest(e.Message); }
    }
}