using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace BankingPortal.API.Controllers;

[Authorize]
public class KycController : ApiControllerBase
{
    private readonly IKycService _kycService;

    public KycController(IKycService kycService)
    {
        _kycService = kycService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<KycDocumentResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetKycDocuments(CancellationToken ct)
    {
        var documents = await _kycService.GetKycDocumentsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(documents);
    }

    [HttpPost]
    [ProducesResponseType(typeof(KycDocumentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RegisterKycMetadata([FromBody] RegisterKycMetadataRequest request, CancellationToken ct)
    {
        var document = await _kycService.RegisterKycMetadataAsync(CurrentUserId, request, ct);
        return StatusCode(StatusCodes.Status201Created, document);
    }
}
