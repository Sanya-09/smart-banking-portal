namespace BankingPortal.Infrastructure.Configuration;

public class AiSettings
{
    public const string SectionName = "AI";

    public string Provider { get; set; } = "OpenAI";
    public string ApiKey { get; set; } = string.Empty;
    public string Model { get; set; } = "gpt-4o-mini";
    public string Endpoint { get; set; } = "https://api.openai.com/v1/chat/completions";
    public int TimeoutSeconds { get; set; } = 30;
    public decimal Temperature { get; set; } = 0.2m;
    public int MaxTokens { get; set; } = 1500;
}
