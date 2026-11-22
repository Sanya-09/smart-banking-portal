using BankingPortal.Domain.Enums;

namespace BankingPortal.Domain.Entities;

public class KYCDocument
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid CustomerId { get; set; }
    public Guid? ApplicationId { get; set; }
    public string DocumentType { get; set; } = string.Empty;
    public string StorageProvider { get; set; } = "Local";
    public string StorageKey { get; set; } = string.Empty;
    public string OriginalFileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }
    public KycDocumentStatus Status { get; set; } = KycDocumentStatus.PendingVerification;
    public string? RejectionReason { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public DateTime? VerifiedAt { get; set; }

    // Navigation
    public User Customer { get; set; } = null!;
    public Application? Application { get; set; }
}
