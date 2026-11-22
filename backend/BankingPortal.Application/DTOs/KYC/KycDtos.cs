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
