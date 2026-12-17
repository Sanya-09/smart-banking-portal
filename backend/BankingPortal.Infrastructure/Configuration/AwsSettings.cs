namespace BankingPortal.Infrastructure.Configuration;

public class AwsSettings
{
    public const string SectionName = "AWS";

    public string Region { get; set; } = "ap-southeast-2";
    public string BucketName { get; set; } = "smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an";

    /// <summary>
    /// Optional custom S3-compatible endpoint URL (for example, Backblaze B2:
    /// https://s3.us-west-004.backblazeb2.com). Leave empty to use standard AWS S3.
    /// </summary>
    public string? ServiceUrl { get; set; }

    /// <summary>
    /// Enable path-style bucket URLs (required by most S3-compatible providers such as Backblaze B2).
    /// </summary>
    public bool ForcePathStyle { get; set; } = false;

    public int UploadUrlExpiryMinutes { get; set; } = 15;
    public int DownloadUrlExpiryMinutes { get; set; } = 15;
    public long MaxFileSizeBytes { get; set; } = 10 * 1024 * 1024; // 10MB
}
