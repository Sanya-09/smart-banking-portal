namespace BankingPortal.Application.DTOs.AI;

public record TicketSummaryDto(
    string MainConcern,
    IReadOnlyList<string> KeyFacts,
    IReadOnlyList<string> ActionsTaken,
    IReadOnlyList<string> UnresolvedIssues
);

public record SentimentAnalysisDto(
    string Sentiment, // "Positive", "Neutral", "Negative", "Urgent"
    decimal Confidence, // e.g. 0.95
    string Reasoning,
    string? CustomerMessageExcerpt
);

public record IntentDetectionDto(
    string DetectedIntent,
    string SuggestedCategory,
    decimal Confidence,
    string Reasoning
);

public record NextBestActionDto(
    string ActionTitle,
    string Description,
    string Priority // "High", "Medium", "Low"
);

public record TicketAiAnalysisResponse(
    Guid TicketId,
    TicketSummaryDto Summary,
    SentimentAnalysisDto Sentiment,
    IntentDetectionDto Intent,
    IReadOnlyList<NextBestActionDto> NextBestActions,
    string ModelUsed,
    DateTime GeneratedAt
);

public record SuggestedRepliesResponse(
    Guid TicketId,
    string Concise,
    string Professional,
    string Detailed,
    string ModelUsed,
    DateTime GeneratedAt
);

public record GenerateReplyRequest(
    string? CustomInstructions = null,
    string? PreferredStyle = null
);

public record ApplySuggestedCategoryRequest(
    string Category
);
