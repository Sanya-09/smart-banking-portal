namespace BankingPortal.Domain.Entities;

public class TicketAIMetric
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TicketId { get; set; }
    public string? SummaryText { get; set; }
    public string SentimentLabel { get; set; } = "Neutral";
    public decimal SentimentScore { get; set; } = 0.500m;
    public string? RecommendedAction { get; set; }
    public string ModelVersion { get; set; } = "mock-v1";
    public DateTime GeneratedAt { get; set; } = DateTime.UtcNow;

    // Navigation
    public Ticket Ticket { get; set; } = null!;
}
