using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.Common.Security;
using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace BankingPortal.Application.Services;

public interface IKycService
{
    Task<KycDocumentResponse> RegisterKycMetadataAsync(Guid customerId, RegisterKycMetadataRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<KycDocumentResponse>> GetKycDocumentsAsync(Guid currentUserId, string role, CancellationToken ct = default);
    Task<KycDocumentResponse> UploadKycDocumentAsync(Guid customerId, Stream fileStream, string originalFileName, string contentType, long fileSizeBytes, string documentType, Guid? applicationId, CancellationToken ct = default);
    Task<PresignedUploadUrlResponse> GetPresignedUploadUrlAsync(Guid customerId, PresignedUploadUrlRequest request, CancellationToken ct = default);
    Task<KycDocumentResponse> ConfirmKycUploadAsync(Guid customerId, Guid documentId, CancellationToken ct = default);
    Task<PresignedDownloadUrlResponse> GetPresignedDownloadUrlAsync(Guid currentUserId, string role, Guid documentId, CancellationToken ct = default);
    Task DeleteKycDocumentAsync(Guid currentUserId, string role, Guid documentId, CancellationToken ct = default);
    Task<KycDocumentResponse> ReviewKycDocumentAsync(Guid documentId, Guid agentId, string role, ReviewKycDocumentRequest request, CancellationToken ct = default);
}

public class KycService : IKycService
{
    private readonly IBankingDbContext _context;
    private readonly IFileStorageService _storageService;
    private readonly KycQuotaSettings _quotaSettings;

    public KycService(
        IBankingDbContext context,
        IFileStorageService storageService,
        IOptions<KycQuotaSettings>? quotaOptions = null)
    {
        _context = context;
        _storageService = storageService;
        _quotaSettings = quotaOptions?.Value ?? new KycQuotaSettings();
    }

    public async Task<KycDocumentResponse> RegisterKycMetadataAsync(Guid customerId, RegisterKycMetadataRequest request, CancellationToken ct = default)
    {
        await EnforceStorageQuotasAsync(customerId, request.FileSizeBytes, ct);

        if (request.ApplicationId.HasValue)
        {
            await ValidateApplicationOwnershipAsync(request.ApplicationId.Value, customerId, ct);
        }

        var safeFileName = Path.GetFileName(request.OriginalFileName);
        var documentId = Guid.NewGuid();
        var storageKey = KycFileValidator.GenerateSecureS3Key(customerId, documentId, safeFileName);

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            ApplicationId = request.ApplicationId,
            DocumentType = request.DocumentType.Trim(),
            StorageProvider = "AWS_S3_Metadata",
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
        return MapToResponse(document);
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

    public async Task<KycDocumentResponse> UploadKycDocumentAsync(
        Guid customerId,
        Stream fileStream,
        string originalFileName,
        string contentType,
        long fileSizeBytes,
        string documentType,
        Guid? applicationId,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(documentType))
        {
            throw new ValidationException("DocumentType is required (e.g. Passport, DriversLicense, UtilityBill).");
        }

        // 1. Validate metadata (extension, MIME, size)
        KycFileValidator.ValidateFileMetadata(originalFileName, contentType, fileSizeBytes);

        // 2. Validate binary magic bytes
        KycFileValidator.ValidateFileContent(fileStream, originalFileName);

        // 2b. Enforce per-customer document count and global storage quota safeguards
        await EnforceStorageQuotasAsync(customerId, fileSizeBytes, ct);

        // 3. Verify application ownership if specified
        if (applicationId.HasValue)
        {
            await ValidateApplicationOwnershipAsync(applicationId.Value, customerId, ct);
        }

        // 4. Generate unique non-guessable S3 object key
        var documentId = Guid.NewGuid();
        var safeFileName = Path.GetFileName(originalFileName);
        var s3Key = KycFileValidator.GenerateSecureS3Key(customerId, documentId, safeFileName);

        // 5. Upload physical binary to private AWS S3 bucket
        await _storageService.UploadFileAsync(fileStream, s3Key, contentType, ct);

        // 6. Record metadata in SQL Server
        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            ApplicationId = applicationId,
            DocumentType = documentType.Trim(),
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
            OriginalFileName = safeFileName,
            ContentType = contentType.Trim(),
            FileSizeBytes = fileSizeBytes,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };

        _context.KYCDocuments.Add(document);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            Action = "KYC_Document_Uploaded",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"KYC document uploaded to S3: {document.DocumentType} ({safeFileName}) [{fileSizeBytes} bytes]"
        });

        await _context.SaveChangesAsync(ct);
        return MapToResponse(document);
    }

    public async Task<PresignedUploadUrlResponse> GetPresignedUploadUrlAsync(
        Guid customerId,
        PresignedUploadUrlRequest request,
        CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(request.DocumentType))
        {
            throw new ValidationException("DocumentType is required (e.g. Passport, DriversLicense, UtilityBill).");
        }

        // 1. Validate file metadata
        KycFileValidator.ValidateFileMetadata(request.OriginalFileName, request.ContentType, request.FileSizeBytes);

        // 1b. Enforce per-customer document count and global storage quota safeguards
        await EnforceStorageQuotasAsync(customerId, request.FileSizeBytes, ct);

        // 2. Validate application ownership if specified
        if (request.ApplicationId.HasValue)
        {
            await ValidateApplicationOwnershipAsync(request.ApplicationId.Value, customerId, ct);
        }

        // 3. Generate unique S3 key and pre-signed upload URL
        var documentId = Guid.NewGuid();
        var safeFileName = Path.GetFileName(request.OriginalFileName);
        var s3Key = KycFileValidator.GenerateSecureS3Key(customerId, documentId, safeFileName);
        var expiry = TimeSpan.FromMinutes(15);

        var uploadUrl = _storageService.GeneratePreSignedUploadUrl(s3Key, request.ContentType, expiry);

        // 4. Pre-register document entity in PendingVerification state
        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            ApplicationId = request.ApplicationId,
            DocumentType = request.DocumentType.Trim(),
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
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
            Action = "KYC_PresignedUpload_Requested",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Pre-signed upload URL generated for S3 object: {s3Key} (expires in 15 min)"
        });

        await _context.SaveChangesAsync(ct);

        return new PresignedUploadUrlResponse(
            document.Id,
            uploadUrl,
            s3Key,
            (int)expiry.TotalMinutes,
            "PUT"
        );
    }

    public async Task<KycDocumentResponse> ConfirmKycUploadAsync(
        Guid customerId,
        Guid documentId,
        CancellationToken ct = default)
    {
        var document = await _context.KYCDocuments
            .SingleOrDefaultAsync(d => d.Id == documentId, ct);

        if (document == null)
        {
            throw new NotFoundException("KYCDocument", documentId);
        }

        if (document.CustomerId != customerId)
        {
            throw new ForbiddenException("Cannot confirm an upload for a document that does not belong to you.");
        }

        // Verify the binary actually exists in S3
        var exists = await _storageService.FileExistsAsync(document.StorageKey, ct);
        if (!exists)
        {
            throw new ValidationException("Uploaded file was not found in S3 storage. Please complete the direct upload before confirming.");
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            Action = "KYC_Upload_Confirmed",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Direct S3 upload confirmed for document {document.Id} ({document.OriginalFileName})"
        });

        await _context.SaveChangesAsync(ct);
        return MapToResponse(document);
    }

    public async Task<PresignedDownloadUrlResponse> GetPresignedDownloadUrlAsync(
        Guid currentUserId,
        string role,
        Guid documentId,
        CancellationToken ct = default)
    {
        var document = await _context.KYCDocuments
            .SingleOrDefaultAsync(d => d.Id == documentId, ct);

        if (document == null)
        {
            throw new NotFoundException("KYCDocument", documentId);
        }

        // Customer tenant isolation
        if (role == UserRole.Customer.ToString() && document.CustomerId != currentUserId)
        {
            throw new ForbiddenException("You do not have permission to view or download this document.");
        }

        var expiry = TimeSpan.FromMinutes(15);
        var downloadUrl = _storageService.GeneratePreSignedDownloadUrl(document.StorageKey, document.OriginalFileName, expiry);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = currentUserId,
            Action = "KYC_Download_Url_Generated",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Pre-signed download URL generated for {document.OriginalFileName} by user {currentUserId} ({role})"
        });

        await _context.SaveChangesAsync(ct);

        return new PresignedDownloadUrlResponse(
            document.Id,
            downloadUrl,
            document.OriginalFileName,
            (int)expiry.TotalMinutes
        );
    }

    public async Task DeleteKycDocumentAsync(
        Guid currentUserId,
        string role,
        Guid documentId,
        CancellationToken ct = default)
    {
        var document = await _context.KYCDocuments
            .SingleOrDefaultAsync(d => d.Id == documentId, ct);

        if (document == null)
        {
            throw new NotFoundException("KYCDocument", documentId);
        }

        // Authorization checks
        if (role == UserRole.Customer.ToString())
        {
            if (document.CustomerId != currentUserId)
            {
                throw new ForbiddenException("You do not have permission to delete this document.");
            }

            if (document.Status == KycDocumentStatus.Verified)
            {
                throw new ForbiddenException("Verified compliance documents cannot be deleted by customers. Please contact support.");
            }
        }
        else if (role == UserRole.SupportAgent.ToString())
        {
            throw new ForbiddenException("Support agents cannot permanently delete customer compliance documents. Only administrators can delete records.");
        }
        // Admin role is allowed

        // Delete from S3 storage
        if (!string.IsNullOrWhiteSpace(document.StorageKey) && document.StorageProvider == "AWS_S3")
        {
            await _storageService.DeleteFileAsync(document.StorageKey, ct);
        }

        _context.KYCDocuments.Remove(document);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = currentUserId,
            Action = "KYC_Document_Deleted",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"KYC document {documentId} ({document.OriginalFileName}) deleted by user {currentUserId} ({role})"
        });

        await _context.SaveChangesAsync(ct);
    }

    public async Task<KycDocumentResponse> ReviewKycDocumentAsync(
        Guid documentId,
        Guid agentId,
        string role,
        ReviewKycDocumentRequest request,
        CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only compliance support agents and administrators can review KYC documents.");
        }

        var document = await _context.KYCDocuments
            .SingleOrDefaultAsync(d => d.Id == documentId, ct);

        if (document == null)
        {
            throw new NotFoundException("KYCDocument", documentId);
        }

        if (request.Status != KycDocumentStatus.Verified && request.Status != KycDocumentStatus.Rejected)
        {
            throw new ValidationException("KYC document status must be Verified or Rejected.");
        }

        if (request.Status == KycDocumentStatus.Rejected && string.IsNullOrWhiteSpace(request.RejectionReason))
        {
            throw new ValidationException("A rejection reason is required when rejecting a KYC document.");
        }

        document.Status = request.Status;
        document.RejectionReason = request.Status == KycDocumentStatus.Rejected ? request.RejectionReason?.Trim() : null;
        document.VerifiedAt = request.Status == KycDocumentStatus.Verified ? DateTime.UtcNow : null;

        // If verified, advance customer's KYC Tier in CustomerProfile if still unverified
        if (request.Status == KycDocumentStatus.Verified)
        {
            var profile = await _context.CustomerProfiles
                .SingleOrDefaultAsync(p => p.UserId == document.CustomerId, ct);
            if (profile != null && (profile.KycTier == "Tier0_Unverified" || string.IsNullOrEmpty(profile.KycTier)))
            {
                profile.KycTier = "Tier1_BasicVerified";
                profile.UpdatedAt = DateTime.UtcNow;
            }
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = agentId,
            Action = $"KYC_Document_{request.Status}",
            EntityName = "KYCDocument",
            EntityId = document.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"KYC document {document.Id} ({document.DocumentType}) marked {request.Status} by user {agentId} ({role}). Reason: {request.RejectionReason}"
        });

        await _context.SaveChangesAsync(ct);
        return MapToResponse(document);
    }

    private async Task EnforceStorageQuotasAsync(Guid customerId, long incomingFileSizeBytes, CancellationToken ct)
    {
        if (_quotaSettings.MaxDocumentsPerCustomer > 0)
        {
            var customerDocumentCount = await _context.KYCDocuments
                .CountAsync(d => d.CustomerId == customerId, ct);

            if (customerDocumentCount >= _quotaSettings.MaxDocumentsPerCustomer)
            {
                throw new ValidationException(
                    $"Maximum KYC document quota ({_quotaSettings.MaxDocumentsPerCustomer} documents per client) reached. Delete an unverified document before uploading another.");
            }
        }

        if (_quotaSettings.MaxGlobalStorageBytes > 0)
        {
            var currentGlobalBytes = await _context.KYCDocuments
                .SumAsync(d => (long?)d.FileSizeBytes, ct) ?? 0L;

            if (currentGlobalBytes + incomingFileSizeBytes > _quotaSettings.MaxGlobalStorageBytes)
            {
                throw new ValidationException(
                    "Global KYC storage capacity safeguard reached. Please contact support to archive old demo records.");
            }
        }
    }

    private async Task ValidateApplicationOwnershipAsync(Guid applicationId, Guid customerId, CancellationToken ct)
    {
        var application = await _context.Applications
            .SingleOrDefaultAsync(a => a.Id == applicationId, ct);

        if (application == null)
        {
            throw new NotFoundException("Application", applicationId);
        }

        if (application.CustomerId != customerId)
        {
            throw new ForbiddenException("Cannot attach KYC document to an application that does not belong to you.");
        }
    }

    private static KycDocumentResponse MapToResponse(KYCDocument document) =>
        new(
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
