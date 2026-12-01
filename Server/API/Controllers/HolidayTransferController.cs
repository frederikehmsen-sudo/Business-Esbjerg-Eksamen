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
public class HolidayTransferController(IHolidayTransferService transferService) : ControllerBase
{
    private Role ActorRole => Enum.Parse<Role>(User.FindFirstValue(ClaimTypes.Role)!);
    private Guid ActorId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);


    [Authorize(Roles = "Employee")]
    [HttpPost]
    [ProducesResponseType(typeof(HolidayTransferResponse), StatusCodes.Status201Created)]
    public IActionResult Create([FromBody] CreateHolidayTransferRequest request) =>
        Run(() => transferService.Create(ActorId, request), StatusCodes.Status201Created);

    [Authorize(Roles = "Employee")]
    [HttpGet("me")]
    [ProducesResponseType(typeof(List<HolidayTransferResponse>), StatusCodes.Status200OK)]
    public IActionResult GetMine() =>
        Run(() => transferService.GetMine(ActorId));

    [Authorize(Roles = "Employee")]
    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(typeof(HolidayTransferResponse), StatusCodes.Status200OK)]
    public IActionResult Cancel(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => transferService.Cancel(ActorId, id, request?.Note));


    [Authorize(Roles = "Accountant,Admin")]
    [HttpGet("pending")]
    [ProducesResponseType(typeof(List<HolidayTransferResponse>), StatusCodes.Status200OK)]
    public IActionResult GetPending() =>
        Run(() => transferService.GetPending());

    [Authorize(Roles = "Accountant")]
    [HttpPost("{id:guid}/approve")]
    [ProducesResponseType(typeof(HolidayTransferResponse), StatusCodes.Status200OK)]
    public IActionResult Approve(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => transferService.Approve(ActorId, id, request?.Note));

    [Authorize(Roles = "Accountant")]
    [HttpPost("{id:guid}/decline")]
    [ProducesResponseType(typeof(HolidayTransferResponse), StatusCodes.Status200OK)]
    public IActionResult Decline(
        Guid id, [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] HolidayDecisionRequest? request) =>
        Run(() => transferService.Decline(ActorId, id, request?.Note));


    [HttpGet("employee/{employeeId:guid}")]
    [ProducesResponseType(typeof(List<HolidayTransferResponse>), StatusCodes.Status200OK)]
    public IActionResult GetForEmployee(Guid employeeId) =>
        Run(() => transferService.GetForEmployee(ActorRole, ActorId, employeeId));

    [HttpGet("{id:guid}/history")]
    [ProducesResponseType(typeof(List<HolidayRequestEventResponse>), StatusCodes.Status200OK)]
    public IActionResult GetHistory(Guid id) =>
        Run(() => transferService.GetHistory(ActorRole, ActorId, id));


    private IActionResult Run(Func<object> action, int successStatus = StatusCodes.Status200OK)
    {
        try { return StatusCode(successStatus, action()); }
        catch (UnauthorizedAccessException) { return Forbid(); }
        catch (KeyNotFoundException e) { return NotFound(e.Message); }
        catch (InvalidOperationException e) { return Conflict(e.Message); }
        catch (ArgumentException e) { return BadRequest(e.Message); }
    }
}