using System.ComponentModel.DataAnnotations;
using BankingPortal.Domain.Enums;

namespace BankingPortal.Application.DTOs.KYC;

public record RegisterKycMetadataRequest(
    Guid? ApplicationId,
    [Required][MaxLength(50)] string DocumentType,
    [Required][MaxLength(255)] string OriginalFileName,
    [Required][MaxLength(100)] string ContentType,
    [Range(1, 20971520)] long FileSizeBytes // Max 20MB
);

public record KycDocumentResponse(
    Guid Id,
    Guid CustomerId,
    Guid? ApplicationId,
    string DocumentType,
    string StorageProvider,
    string OriginalFileName,
    string ContentType,
    long FileSizeBytes,
    KycDocumentStatus Status,
    string? RejectionReason,
    DateTime UploadedAt,
    DateTime? VerifiedAt
);

public record PresignedUploadUrlRequest(
    Guid? ApplicationId,
    [Required][MaxLength(50)] string DocumentType,
    [Required][MaxLength(255)] string OriginalFileName,
    [Required][MaxLength(100)] string ContentType,
    long FileSizeBytes
);

public record PresignedUploadUrlResponse(
    Guid DocumentId,
    string UploadUrl,
    string ObjectKey,
    int ExpiresInMinutes,
    string HttpMethod = "PUT"
);

public record ConfirmKycUploadRequest(
    Guid DocumentId
);

public record PresignedDownloadUrlResponse(
    Guid DocumentId,
    string DownloadUrl,
    string OriginalFileName,
    int ExpiresInMinutes
);

public record ReviewKycDocumentRequest(
    [Required] KycDocumentStatus Status,
    [MaxLength(500)] string? RejectionReason
);
