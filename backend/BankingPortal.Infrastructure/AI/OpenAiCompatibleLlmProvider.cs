using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Infrastructure.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace BankingPortal.Infrastructure.AI;

public class OpenAiCompatibleLlmProvider : ILlmProvider
{
    private readonly HttpClient _httpClient;
    private readonly AiSettings _settings;
    private readonly ILogger<OpenAiCompatibleLlmProvider> _logger;

    public OpenAiCompatibleLlmProvider(
        HttpClient httpClient,
        IOptions<AiSettings> settings,
        ILogger<OpenAiCompatibleLlmProvider> logger)
    {
        _httpClient = httpClient;
        _settings = settings.Value;
        _logger = logger;
    }

    public string ProviderName => _settings.Provider;
    public string ModelName => _settings.Model;
    public bool IsConfigured => !string.IsNullOrWhiteSpace(_settings.ApiKey);

    public async Task<string> GenerateChatCompletionAsync(
        string systemPrompt,
        string userPrompt,
        CancellationToken ct = default)
    {
        if (!IsConfigured)
        {
            _logger.LogWarning("AI Chat completion requested but no API key is configured.");
            throw new AiConfigurationException(
                "AI Assistant service is not configured. Please configure 'AI:ApiKey' (or environment variable 'AI__ApiKey') in the backend configuration to enable live AI capabilities.");
        }

        var endpoint = string.IsNullOrWhiteSpace(_settings.Endpoint)
            ? "https://api.openai.com/v1/chat/completions"
            : _settings.Endpoint;

        var requestBody = new
        {
            model = _settings.Model,
            temperature = _settings.Temperature,
            max_tokens = _settings.MaxTokens,
            messages = new[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt }
            }
        };

        var jsonContent = new StringContent(
            JsonSerializer.Serialize(requestBody),
            Encoding.UTF8,
            "application/json"
        );

        using var request = new HttpRequestMessage(HttpMethod.Post, endpoint)
        {
            Content = jsonContent
        };

        if (string.Equals(_settings.Provider, "AzureOpenAI", StringComparison.OrdinalIgnoreCase))
        {
            request.Headers.Add("api-key", _settings.ApiKey);
        }
        else
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.ApiKey);
        }

        using var timeoutCts = new CancellationTokenSource(TimeSpan.FromSeconds(Math.Max(5, _settings.TimeoutSeconds)));
        using var linkedCts = CancellationTokenSource.CreateLinkedTokenSource(ct, timeoutCts.Token);

        try
        {
            _logger.LogInformation("Dispatching chat completion to {Provider} ({Model})...", ProviderName, ModelName);
            var response = await _httpClient.SendAsync(request, linkedCts.Token);

            var responseBody = await response.Content.ReadAsStringAsync(linkedCts.Token);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("AI provider responded with HTTP {StatusCode}: {ErrorBody}", (int)response.StatusCode, responseBody);

                if ((int)response.StatusCode == 401)
                {
                    throw new AiProviderException("AI Provider authentication failed. Please verify that the configured API key is valid.", 502);
                }
                if ((int)response.StatusCode == 429)
                {
                    throw new AiProviderException("AI Provider rate limit reached or quota exhausted. Please retry shortly.", 502);
                }

                throw new AiProviderException($"AI Provider error ({response.StatusCode}): {responseBody}", 502);
            }

            using var doc = JsonDocument.Parse(responseBody);
            var root = doc.RootElement;

            if (root.TryGetProperty("choices", out var choices) && choices.GetArrayLength() > 0)
            {
                var message = choices[0].GetProperty("message");
                if (message.TryGetProperty("content", out var contentProp))
                {
                    var text = contentProp.GetString() ?? string.Empty;
                    return text.Trim();
                }
            }

            throw new AiProviderException("AI Provider returned an unexpected response structure with no choices.", 502);
        }
        catch (OperationCanceledException ex) when (timeoutCts.IsCancellationRequested && !ct.IsCancellationRequested)
        {
            _logger.LogError("AI completion request timed out after {Timeout} seconds.", _settings.TimeoutSeconds);
            throw new AiProviderException($"AI provider request timed out after {_settings.TimeoutSeconds} seconds.", 504, ex);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "Network connectivity error contacting AI provider.");
            throw new AiProviderException($"Failed to communicate with AI provider endpoint: {ex.Message}", 502, ex);
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to parse JSON response from AI provider.");
            throw new AiProviderException("Invalid JSON received from AI provider.", 502, ex);
        }
    }
}
