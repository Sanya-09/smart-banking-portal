using BankingPortal.Application.DTOs.AI;
using BankingPortal.Application.DTOs.Tickets;

namespace BankingPortal.Application.Services;

public interface IAiAssistantService
{
    Task<TicketAiAnalysisResponse> AnalyzeTicketAsync(Guid ticketId, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketAiAnalysisResponse?> GetLatestAnalysisAsync(Guid ticketId, Guid currentUserId, string role, CancellationToken ct = default);
    Task<SuggestedRepliesResponse> GenerateSuggestedRepliesAsync(Guid ticketId, GenerateReplyRequest request, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketResponse> ApplySuggestedCategoryAsync(Guid ticketId, ApplySuggestedCategoryRequest request, Guid currentUserId, string role, CancellationToken ct = default);
}
