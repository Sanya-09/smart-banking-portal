using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Application.Services;

public interface IKycService
{
    Task<KycDocumentResponse> RegisterKycMetadataAsync(Guid customerId, RegisterKycMetadataRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<KycDocumentResponse>> GetKycDocumentsAsync(Guid currentUserId, string role, CancellationToken ct = default);
}

public class KycService : IKycService
{
    private readonly IBankingDbContext _context;

    public KycService(IBankingDbContext context)
    {
        _context = context;
    }

    public async Task<KycDocumentResponse> RegisterKycMetadataAsync(Guid customerId, RegisterKycMetadataRequest request, CancellationToken ct = default)
    {
        // If an ApplicationId was provided, verify it belongs to the customer
        if (request.ApplicationId.HasValue)
        {
            var application = await _context.Applications
                .SingleOrDefaultAsync(a => a.Id == request.ApplicationId.Value, ct);

            if (application == null)
            {
                throw new NotFoundException("Application", request.ApplicationId.Value);
            }

            if (application.CustomerId != customerId)
            {
                throw new ForbiddenException("Cannot attach KYC document to an application that does not belong to you.");
            }
        }

        // Generate secure internal storage key (cloud upload deferred to Phase 3)
        var safeFileName = Path.GetFileName(request.OriginalFileName);
        var storageKey = $"kyc/{customerId}/{Guid.NewGuid():N}_{safeFileName}";

        var document = new KYCDocument
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ApplicationId = request.ApplicationId,
            DocumentType = request.DocumentType.Trim(),
            StorageProvider = "LocalMetadata",
            StorageKey = storageKey,
            OriginalFileName = safeFileName,
            ContentType = request.ContentType.Trim(),
            FileSizeBytes = request.FileSizeBytes,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };

        _context.KYCDocuments.Add(document);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            Action = "KYC_Metadata_Registered",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"KYC document metadata registered: {document.DocumentType} ({safeFileName})"
        });

        await _context.SaveChangesAsync(ct);

        return new KycDocumentResponse(
            document.Id,
            document.CustomerId,
            document.ApplicationId,
            document.DocumentType,
            document.StorageProvider,
            document.OriginalFileName,
            document.ContentType,
            document.FileSizeBytes,
            document.Status,
            document.RejectionReason,
            document.UploadedAt,
            document.VerifiedAt
        );
    }

    public async Task<IReadOnlyList<KycDocumentResponse>> GetKycDocumentsAsync(Guid currentUserId, string role, CancellationToken ct = default)
    {
        var query = _context.KYCDocuments.AsNoTracking();

        // Customer tenant isolation
        if (role == UserRole.Customer.ToString())
        {
            query = query.Where(d => d.CustomerId == currentUserId);
        }

        var documents = await query
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new KycDocumentResponse(
                d.Id,
                d.CustomerId,
                d.ApplicationId,
                d.DocumentType,
                d.StorageProvider,
                d.OriginalFileName,
                d.ContentType,
                d.FileSizeBytes,
                d.Status,
                d.RejectionReason,
                d.UploadedAt,
                d.VerifiedAt
            ))
            .ToListAsync(ct);

        return documents;
    }
}
