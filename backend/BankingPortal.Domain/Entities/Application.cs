using BankingPortal.Domain.Enums;

namespace BankingPortal.Domain.Entities;

public class Application
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid CustomerId { get; set; }
    public Guid ProductId { get; set; }
    public string ApplicationNumber { get; set; } = string.Empty;
    public decimal RequestedAmount { get; set; }
    public ApplicationStatus Status { get; set; } = ApplicationStatus.Submitted;
    public string? ReviewNotes { get; set; }
    public Guid? ReviewedByAgentId { get; set; }
    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;
    public DateTime? DecisionAt { get; set; }

    // Navigation
    public User Customer { get; set; } = null!;
    public BankingProduct Product { get; set; } = null!;
    public User? ReviewedByAgent { get; set; }
    public ICollection<KYCDocument> KYCDocuments { get; set; } = new List<KYCDocument>();
}
