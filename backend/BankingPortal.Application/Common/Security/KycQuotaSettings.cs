namespace BankingPortal.Application.Common.Security;

/// <summary>
/// Configurable KYC upload quotas that protect cloud storage free-tier boundaries
/// (for example, Backblaze B2's 10 GB free allowance) against abuse or runaway uploads.
/// </summary>
public class KycQuotaSettings
{
    public const string SectionName = "KYC";

    /// <summary>
    /// Maximum number of KYC documents any single customer account may store.
    /// </summary>
    public int MaxDocumentsPerCustomer { get; set; } = 10;

    /// <summary>
    /// Global storage ceiling in bytes across all stored KYC records (default: 500 MB).
    /// </summary>
    public long MaxGlobalStorageBytes { get; set; } = 500L * 1024L * 1024L;
}
