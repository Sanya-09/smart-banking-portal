using BankingPortal.Application.DTOs.Applications;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[Authorize]
public class ApplicationsController : ApiControllerBase
{
    private readonly IApplicationService _applicationService;

    public ApplicationsController(IApplicationService applicationService)
    {
        _applicationService = applicationService;
    }

    [HttpPost]
    [ProducesResponseType(typeof(ApplicationResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateApplication([FromBody] CreateApplicationRequest request, CancellationToken ct)
    {
        var application = await _applicationService.CreateApplicationAsync(CurrentUserId, request, ct);
        return CreatedAtAction(nameof(GetApplicationById), new { id = application.Id }, application);
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ApplicationResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetApplications(CancellationToken ct)
    {
        var applications = await _applicationService.GetApplicationsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(applications);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(ApplicationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetApplicationById(Guid id, CancellationToken ct)
    {
        var application = await _applicationService.GetApplicationByIdAsync(id, CurrentUserId, CurrentUserRole, ct);
        return Ok(application);
    }

    /// <summary>
    /// Reviews a banking product application (UnderReview, Approved, Rejected) with review notes.
    /// Restricted exclusively to SupportAgents and Admins.
    /// </summary>
    [HttpPatch("{id:guid}/review")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(ApplicationResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReviewApplication(
        Guid id,
        [FromBody] ReviewApplicationRequest request,
        CancellationToken ct)
    {
        var application = await _applicationService.ReviewApplicationAsync(id, CurrentUserId, CurrentUserRole, request, ct);
        return Ok(application);
    }
}
