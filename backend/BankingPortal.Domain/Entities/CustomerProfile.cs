using BankingPortal.Domain.Enums;

namespace BankingPortal.Domain.Entities;

public class CustomerProfile
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string? AddressLine1 { get; set; }
    public string? City { get; set; }
    public string? State { get; set; }
    public string? PostalCode { get; set; }
    public string Country { get; set; } = "United States";
    public string? Occupation { get; set; }
    public decimal? AnnualIncome { get; set; }
    public RiskTolerance RiskTolerance { get; set; } = RiskTolerance.Moderate;
    public string KycTier { get; set; } = "Tier0_Unverified";
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public User User { get; set; } = null!;
}
