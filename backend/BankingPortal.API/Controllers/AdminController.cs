using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[Authorize]
public class AdminController : ApiControllerBase
{
    private readonly ITicketService _ticketService;

    public AdminController(ITicketService ticketService)
    {
        _ticketService = ticketService;
    }

    [HttpGet("metrics")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(typeof(TicketStatsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetMetrics(CancellationToken ct)
    {
        var metrics = await _ticketService.GetTicketStatsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(metrics);
    }

    [HttpGet("agents")]
    [Authorize(Roles = "Admin,SupportAgent")]
    [ProducesResponseType(typeof(IReadOnlyList<AgentWorkloadResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetAgents(CancellationToken ct)
    {
        var agents = await _ticketService.GetAgentWorkloadsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(agents);
    }
}
