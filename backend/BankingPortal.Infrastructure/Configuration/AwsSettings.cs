namespace BankingPortal.Infrastructure.Configuration;

public class AwsSettings
{
    public const string SectionName = "AWS";

    public string Region { get; set; } = "ap-southeast-2";
    public string BucketName { get; set; } = "smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an";
    public int UploadUrlExpiryMinutes { get; set; } = 15;
    public int DownloadUrlExpiryMinutes { get; set; } = 15;
    public long MaxFileSizeBytes { get; set; } = 10 * 1024 * 1024; // 10MB
}
