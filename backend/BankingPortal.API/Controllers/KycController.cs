using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace BankingPortal.API.Controllers;

[Authorize]
public class KycController : ApiControllerBase
{
    private readonly IKycService _kycService;

    public KycController(IKycService kycService)
    {
        _kycService = kycService;
    }

    /// <summary>
    /// Lists KYC documents. Customers see only their own documents; SupportAgents and Admins see all documents.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<KycDocumentResponse>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetKycDocuments(CancellationToken ct)
    {
        var documents = await _kycService.GetKycDocumentsAsync(CurrentUserId, CurrentUserRole, ct);
        return Ok(documents);
    }

    /// <summary>
    /// Registers KYC metadata without a physical binary file (retained for backward compatibility).
    /// </summary>
    [HttpPost]
    [EnableRateLimiting("kyc-upload")]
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

    /// <summary>
    /// Uploads a physical KYC document binary (PDF, JPEG, PNG) to AWS S3 and records metadata.
    /// </summary>
    [HttpPost("upload")]
    [Consumes("multipart/form-data")]
    [EnableRateLimiting("kyc-upload")]
    [RequestSizeLimit(12 * 1024 * 1024)]
    [ProducesResponseType(typeof(KycDocumentResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> UploadKycDocument(
        IFormFile file,
        [FromForm] string documentType,
        [FromForm] Guid? applicationId,
        CancellationToken ct)
    {
        if (file == null || file.Length == 0)
        {
            return BadRequest(new { error = "File is required and cannot be empty." });
        }

        using var stream = file.OpenReadStream();
        var document = await _kycService.UploadKycDocumentAsync(
            CurrentUserId,
            stream,
            file.FileName,
            file.ContentType ?? "application/octet-stream",
            file.Length,
            documentType,
            applicationId,
            ct);

        return StatusCode(StatusCodes.Status201Created, document);
    }

    /// <summary>
    /// Generates a pre-signed AWS S3 PUT URL for direct client-to-S3 document upload (15 min expiration).
    /// </summary>
    [HttpPost("upload-url")]
    [EnableRateLimiting("kyc-upload")]
    [ProducesResponseType(typeof(PresignedUploadUrlResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> GetPresignedUploadUrl(
        [FromBody] PresignedUploadUrlRequest request,
        CancellationToken ct)
    {
        var response = await _kycService.GetPresignedUploadUrlAsync(CurrentUserId, request, ct);
        return Ok(response);
    }

    /// <summary>
    /// Confirms that a client has completed direct upload to S3 via pre-signed URL.
    /// </summary>
    [HttpPost("{id:guid}/confirm-upload")]
    [ProducesResponseType(typeof(KycDocumentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ConfirmKycUpload(
        Guid id,
        CancellationToken ct)
    {
        var document = await _kycService.ConfirmKycUploadAsync(CurrentUserId, id, ct);
        return Ok(document);
    }

    /// <summary>
    /// Generates a pre-signed AWS S3 GET download URL with Content-Disposition attachment (15 min expiration).
    /// </summary>
    [HttpGet("{id:guid}/download-url")]
    [ProducesResponseType(typeof(PresignedDownloadUrlResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPresignedDownloadUrl(
        Guid id,
        CancellationToken ct)
    {
        var response = await _kycService.GetPresignedDownloadUrlAsync(CurrentUserId, CurrentUserRole, id, ct);
        return Ok(response);
    }

    /// <summary>
    /// Deletes a KYC document from AWS S3 and SQL Server. Customers can delete unverified documents; Admins can delete any document.
    /// </summary>
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteKycDocument(
        Guid id,
        CancellationToken ct)
    {
        await _kycService.DeleteKycDocumentAsync(CurrentUserId, CurrentUserRole, id, ct);
        return NoContent();
    }

    /// <summary>
    /// Reviews a customer KYC compliance document (Verified or Rejected with rejection reason).
    /// Restricted exclusively to SupportAgents and Admins.
    /// </summary>
    [HttpPatch("{id:guid}/review")]
    [Authorize(Roles = "SupportAgent,Admin")]
    [ProducesResponseType(typeof(KycDocumentResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ReviewKycDocument(
        Guid id,
        [FromBody] ReviewKycDocumentRequest request,
        CancellationToken ct)
    {
        var document = await _kycService.ReviewKycDocumentAsync(id, CurrentUserId, CurrentUserRole, request, ct);
        return Ok(document);
    }
}
