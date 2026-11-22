namespace BankingPortal.Application.Common.Interfaces;

public interface ILlmProvider
{
    string ProviderName { get; }
    string ModelName { get; }
    bool IsConfigured { get; }
    Task<string> GenerateChatCompletionAsync(string systemPrompt, string userPrompt, CancellationToken ct = default);
}
