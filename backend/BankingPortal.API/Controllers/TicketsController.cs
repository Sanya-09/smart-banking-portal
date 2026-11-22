using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[Authorize]
public class TicketsController : ApiControllerBase
{
    private readonly ITicketService _ticketService;

    public TicketsController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> CreateTicket([FromBody] CreateTicketRequest request, CancellationToken ct)
    {
        var ticket = await _ticketService.CreateTicketAsync(CurrentUserId, request, ct);
        return CreatedAtAction(nameof(GetTicketById), new { id = ticket.Id }, ticket);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<TicketResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetTickets(CancellationToken ct)
    {
        var tickets = await _ticketService.GetTicketsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(tickets);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTicketById(Guid id, CancellationToken ct)
    {
        var ticket = await _ticketService.GetTicketByIdAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(ticket);
    }

    [HttpPost("{id:guid}/messages")]
    [ProducesResponseType(typeof(TicketMessageResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddMessage(Guid id, [FromBody] AddTicketMessageRequest request, CancellationToken ct)
    {
        var message = await _ticketService.AddMessageAsync(id, CurrentUserId, CurrentUserRole, request, ct);
        return StatusCode(StatusCodes.Status201Created, message);
    }

    [HttpPost("{id:guid}/claim")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ClaimTicket(Guid id, CancellationToken ct)
    {
        var ticket = await _ticketService.ClaimTicketAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(ticket);
    }

    [HttpPut("{id:guid}/assign")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AssignTicket(Guid id, [FromBody] AssignTicketRequest request, CancellationToken ct)
    {
        var ticket = await _ticketService.AssignTicketAsync(id, request.AgentId, CurrentUserId, CurrentUserRole, ct);
        return Ok(ticket);
    }

    [HttpPatch("{id:guid}/status")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateTicketStatusRequest request, CancellationToken ct)
    {
        var ticket = await _ticketService.UpdateTicketStatusAsync(id, request.Status, CurrentUserId, CurrentUserRole, ct);
        return Ok(ticket);
    }

    [HttpPatch("{id:guid}/priority")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdatePriority(Guid id, [FromBody] UpdateTicketPriorityRequest request, CancellationToken ct)
    {
        var ticket = await _ticketService.UpdateTicketPriorityAsync(id, request.Priority, CurrentUserId, CurrentUserRole, ct);
        return Ok(ticket);
    }

    [HttpGet("{id:guid}/customer-context")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(CustomerContextResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetCustomerContext(Guid id, CancellationToken ct)
    {
        var context = await _ticketService.GetCustomerContextAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(context);
    }

    [HttpGet("stats")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(TicketStatsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetStats(CancellationToken ct)
    {
        var stats = await _ticketService.GetTicketStatsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(stats);
    }
}
