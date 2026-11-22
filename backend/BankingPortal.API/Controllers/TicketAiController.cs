using BankingPortal.Application.DTOs.AI;
using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[Authorize(Roles = "SupportAgent,Admin")]
[Route("api/tickets/{ticketId:guid}/ai")]
public class TicketAiController : ApiControllerBase
{
    private readonly IAiAssistantService _aiService;

    public TicketAiController(IAiAssistantService aiService)
    {
        _aiService = aiService;
    }

    [HttpPost("analyze")]
    [ProducesResponseType(typeof(TicketAiAnalysisResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> AnalyzeTicket(Guid ticketId, CancellationToken ct)
    {
        var analysis = await _aiService.AnalyzeTicketAsync(ticketId, CurrentUserId, CurrentUserRole, ct);
        return Ok(analysis);
    }

    [HttpGet("analysis")]
    [ProducesResponseType(typeof(TicketAiAnalysisResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetLatestAnalysis(Guid ticketId, CancellationToken ct)
    {
        var analysis = await _aiService.GetLatestAnalysisAsync(ticketId, CurrentUserId, CurrentUserRole, ct);
        if (analysis == null)
        {
            return NotFound(new { message = "No AI analysis has been generated for this ticket yet." });
        }
        return Ok(analysis);
    }

    [HttpPost("suggest-reply")]
    [ProducesResponseType(typeof(SuggestedRepliesResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> SuggestReply(
        Guid ticketId,
        [FromBody] GenerateReplyRequest request,
        CancellationToken ct)
    {
        var replies = await _aiService.GenerateSuggestedRepliesAsync(ticketId, request ?? new GenerateReplyRequest(), CurrentUserId, CurrentUserRole, ct);
        return Ok(replies);
    }

    [HttpPost("apply-category")]
    [ProducesResponseType(typeof(TicketResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ApplyCategory(
        Guid ticketId,
        [FromBody] ApplySuggestedCategoryRequest request,
        CancellationToken ct)
    {
        var updatedTicket = await _aiService.ApplySuggestedCategoryAsync(ticketId, request, CurrentUserId, CurrentUserRole, ct);
        return Ok(updatedTicket);
    }
}
