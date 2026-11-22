using System.Net;
using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.AI;
using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using BankingPortal.Infrastructure.AI;
using BankingPortal.Infrastructure.Configuration;
using BankingPortal.Infrastructure.Persistence;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace BankingPortal.Tests;

public class TestLlmProvider : ILlmProvider
{
    public string ProviderName { get; set; } = "OpenAI";
    public string ModelName { get; set; } = "gpt-4o-mini";
    public bool IsConfigured { get; set; } = true;
    public Func<string, string, Task<string>>? OnGenerate { get; set; }

    public Task<string> GenerateChatCompletionAsync(string systemPrompt, string userPrompt, CancellationToken ct = default)
    {
        if (OnGenerate != null)
        {
            return OnGenerate(systemPrompt, userPrompt);
        }
        return Task.FromResult("{}");
    }
}

public class TestHttpMessageHandler : HttpMessageHandler
{
    private readonly Func<HttpRequestMessage, HttpResponseMessage> _handler;

    public TestHttpMessageHandler(Func<HttpRequestMessage, HttpResponseMessage> handler)
    {
        _handler = handler;
    }

    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
        return Task.FromResult(_handler(request));
    }
}

public class AiAssistantServiceTests
{
    private static (BankingDbContext Context, Ticket Ticket, Guid CustomerId, Guid AgentId) CreateTestFixture()
    {
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        var customer = new User
        {
            Id = customerId,
            Email = "client@wealth.com",
            FullName = "Eleanor Vance",
            Role = UserRole.Customer,
            Profile = new CustomerProfile
            {
                RiskTolerance = RiskTolerance.Aggressive,
                KycTier = "Tier1_BasicVerified",
                AnnualIncome = 450000m
            }
        };

        var agent = new User
        {
            Id = agentId,
            Email = "marcus@bank.com",
            FullName = "Marcus Vance",
            Role = UserRole.SupportAgent
        };

        var ticket = new Ticket
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            Customer = customer,
            TicketNumber = "TCK-TEST-AI-001",
            Subject = "Inquiry regarding offshore asset reallocation",
            Category = "Portfolio Management",
            Priority = TicketPriority.High,
            Status = TicketStatus.Open,
            CreatedAt = DateTime.UtcNow,
            Messages = new List<TicketMessage>
            {
                new TicketMessage
                {
                    Id = Guid.NewGuid(),
                    SenderId = customerId,
                    Sender = customer,
                    SenderRole = "Customer",
                    MessageText = "I need to rebalance 20% of my growth equities into private credit before quarter end.",
                    SentAt = DateTime.UtcNow.AddMinutes(-30)
                }
            }
        };

        context.Users.AddRange(customer, agent);
        context.Tickets.Add(ticket);
        context.SaveChanges();

        return (context, ticket, customerId, agentId);
    }

    private const string ValidAnalysisJson = @"
{
  ""summary"": {
    ""mainConcern"": ""Client requests rebalancing 20% of equity holdings into private credit before quarter end."",
    ""keyFacts"": [""20% allocation target"", ""Growth equities into private credit"", ""Quarter end timeline""],
    ""actionsTaken"": [""Client sent initial allocation instruction""],
    ""unresolvedIssues"": [""Advisor confirmation required"", ""Suitability documentation required""]
  },
  ""sentiment"": {
    ""sentiment"": ""Urgent"",
    ""confidence"": 0.94,
    ""reasoning"": ""Client specifies quarter-end deadline requiring prompt operational execution."",
    ""customerMessageExcerpt"": ""before quarter end""
  },
  ""intent"": {
    ""detectedIntent"": ""Portfolio Rebalancing Instruction"",
    ""suggestedCategory"": ""Portfolio Management"",
    ""confidence"": 0.96,
    ""reasoning"": ""Involves reallocating assets between asset classes.""
  },
  ""nextBestActions"": [
    {
      ""actionTitle"": ""Verify Private Credit Suitability"",
      ""description"": ""Confirm client meets accredited wealth threshold for private credit vehicle."",
      ""priority"": ""High""
    },
    {
      ""actionTitle"": ""Schedule Advisory Call"",
      ""description"": ""Review asset rebalancing tax implications with Senior Portfolio Manager."",
      ""priority"": ""Medium""
    }
  ]
}";

    private const string ValidRepliesJson = @"
{
  ""concise"": ""Hello Eleanor, we have received your request to rebalance 20% into private credit and are reviewing portfolio capacity."",
  ""professional"": ""Dear Ms. Vance, thank you for reaching out to your wealth advisory team. We have noted your request to allocate 20% into private credit before quarter end and are preparing the required documentation."",
  ""detailed"": ""Dear Eleanor, thank you for contacting our wealth management team. We have initiated the preliminary review for rebalancing 20% of your growth portfolio into private credit. Our advisory desk is checking liquidity windows and accreditation status. We will follow up with trade confirmation sheets within one business day.""
}";

    [Fact]
    public async Task AnalyzeTicketAsync_SuccessfulCompletion_ReturnsStructuredAnalysisAndPersistsMetrics()
    {
        // Arrange
        var (context, ticket, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider
        {
            ProviderName = "OpenAI",
            ModelName = "gpt-4o-mini",
            OnGenerate = (_, _) => Task.FromResult(ValidAnalysisJson)
        };

        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act
        var result = await aiService.AnalyzeTicketAsync(ticket.Id, agentId, UserRole.SupportAgent.ToString());

        // Assert
        Assert.NotNull(result);
        Assert.Equal(ticket.Id, result.TicketId);
        Assert.Equal("Client requests rebalancing 20% of equity holdings into private credit before quarter end.", result.Summary.MainConcern);
        Assert.Equal(3, result.Summary.KeyFacts.Count);
        Assert.Equal("Urgent", result.Sentiment.Sentiment);
        Assert.Equal(0.94m, result.Sentiment.Confidence);
        Assert.Equal("Portfolio Management", result.Intent.SuggestedCategory);
        Assert.Equal(2, result.NextBestActions.Count);

        // Verify SQL Server TicketAIMetric persistence
        var metric = context.TicketAIMetrics.SingleOrDefault(m => m.TicketId == ticket.Id);
        Assert.NotNull(metric);
        Assert.Equal(result.Summary.MainConcern, metric.SummaryText);
        Assert.Equal("Urgent", metric.SentimentLabel);
        Assert.Equal(0.94m, metric.SentimentScore);
        Assert.Equal("Verify Private Credit Suitability", metric.RecommendedAction);

        // Verify AuditLog record
        var audit = context.AuditLogs.SingleOrDefault(a => a.Action == "AI_Ticket_Analysis_Generated" && a.EntityId == ticket.Id.ToString());
        Assert.NotNull(audit);
    }

    [Fact]
    public async Task AnalyzeTicketAsync_CustomerRole_ThrowsForbiddenException()
    {
        // Arrange
        var (context, ticket, customerId, _) = CreateTestFixture();
        var mockLlm = new TestLlmProvider();
        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            aiService.AnalyzeTicketAsync(ticket.Id, customerId, UserRole.Customer.ToString()));
    }

    [Fact]
    public async Task AnalyzeTicketAsync_TicketNotFound_ThrowsNotFoundException()
    {
        // Arrange
        var (context, _, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider();
        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act & Assert
        await Assert.ThrowsAsync<NotFoundException>(() =>
            aiService.AnalyzeTicketAsync(Guid.NewGuid(), agentId, UserRole.SupportAgent.ToString()));
    }

    [Fact]
    public async Task AnalyzeTicketAsync_MalformedJsonFromProvider_ThrowsAiProviderException()
    {
        // Arrange
        var (context, ticket, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider
        {
            OnGenerate = (_, _) => Task.FromResult("This is not JSON at all!")
        };

        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<AiProviderException>(() =>
            aiService.AnalyzeTicketAsync(ticket.Id, agentId, UserRole.SupportAgent.ToString()));

        Assert.Equal(502, ex.StatusCode);
        Assert.Contains("invalid or malformed analysis structure", ex.Message);
    }

    [Fact]
    public async Task AnalyzeTicketAsync_UnconfiguredProvider_ThrowsAiConfigurationException()
    {
        // Arrange
        var (context, ticket, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider
        {
            OnGenerate = (_, _) => throw new AiConfigurationException("AI Assistant service is not configured.")
        };

        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<AiConfigurationException>(() =>
            aiService.AnalyzeTicketAsync(ticket.Id, agentId, UserRole.SupportAgent.ToString()));

        Assert.Contains("not configured", ex.Message);
    }

    [Fact]
    public async Task GenerateSuggestedRepliesAsync_SuccessfulCompletion_ReturnsThreeStyles()
    {
        // Arrange
        var (context, ticket, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider
        {
            ProviderName = "OpenAI",
            ModelName = "gpt-4o-mini",
            OnGenerate = (_, _) => Task.FromResult(ValidRepliesJson)
        };

        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act
        var result = await aiService.GenerateSuggestedRepliesAsync(
            ticket.Id,
            new GenerateReplyRequest("Highlight liquidity timelines"),
            agentId,
            UserRole.SupportAgent.ToString());

        // Assert
        Assert.NotNull(result);
        Assert.Equal(ticket.Id, result.TicketId);
        Assert.False(string.IsNullOrWhiteSpace(result.Concise));
        Assert.False(string.IsNullOrWhiteSpace(result.Professional));
        Assert.False(string.IsNullOrWhiteSpace(result.Detailed));
        Assert.Contains("Eleanor", result.Concise);

        var audit = context.AuditLogs.SingleOrDefault(a => a.Action == "AI_Reply_Suggestions_Generated" && a.EntityId == ticket.Id.ToString());
        Assert.NotNull(audit);
    }

    [Fact]
    public async Task GenerateSuggestedRepliesAsync_CustomerRole_ThrowsForbiddenException()
    {
        // Arrange
        var (context, ticket, customerId, _) = CreateTestFixture();
        var mockLlm = new TestLlmProvider();
        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            aiService.GenerateSuggestedRepliesAsync(ticket.Id, new GenerateReplyRequest(), customerId, UserRole.Customer.ToString()));
    }

    [Fact]
    public async Task ApplySuggestedCategoryAsync_UpdatesCategoryAndAuditLogs()
    {
        // Arrange
        var (context, ticket, _, agentId) = CreateTestFixture();
        var mockLlm = new TestLlmProvider();
        var ticketService = new TicketService(context);
        var aiService = new AiAssistantService(context, mockLlm, ticketService, NullLogger<AiAssistantService>.Instance);

        // Act
        var updated = await aiService.ApplySuggestedCategoryAsync(
            ticket.Id,
            new ApplySuggestedCategoryRequest("KYC & Compliance"),
            agentId,
            UserRole.SupportAgent.ToString());

        // Assert
        Assert.Equal("KYC & Compliance", updated.Category);
        var dbTicket = context.Tickets.Single(t => t.Id == ticket.Id);
        Assert.Equal("KYC & Compliance", dbTicket.Category);

        var audit = context.AuditLogs.SingleOrDefault(a => a.Action == "Ticket_Category_Updated_From_AI" && a.EntityId == ticket.Id.ToString());
        Assert.NotNull(audit);
    }

    [Fact]
    public async Task OpenAiCompatibleLlmProvider_UnconfiguredApiKey_ThrowsAiConfigurationException()
    {
        // Arrange
        var options = Options.Create(new AiSettings { ApiKey = "" });
        var httpClient = new HttpClient();
        var provider = new OpenAiCompatibleLlmProvider(httpClient, options, NullLogger<OpenAiCompatibleLlmProvider>.Instance);

        // Act & Assert
        Assert.False(provider.IsConfigured);
        await Assert.ThrowsAsync<AiConfigurationException>(() =>
            provider.GenerateChatCompletionAsync("system", "user"));
    }

    [Fact]
    public async Task OpenAiCompatibleLlmProvider_Http401_ThrowsAiProviderExceptionWith502()
    {
        // Arrange
        var handler = new TestHttpMessageHandler(_ => new HttpResponseMessage
        {
            StatusCode = HttpStatusCode.Unauthorized,
            Content = new StringContent("{\"error\": {\"message\": \"Invalid API key\"}}")
        });

        var httpClient = new HttpClient(handler);
        var options = Options.Create(new AiSettings { ApiKey = "sk-fake-key" });
        var provider = new OpenAiCompatibleLlmProvider(httpClient, options, NullLogger<OpenAiCompatibleLlmProvider>.Instance);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<AiProviderException>(() =>
            provider.GenerateChatCompletionAsync("system", "user"));

        Assert.Equal(502, ex.StatusCode);
        Assert.Contains("authentication failed", ex.Message);
    }

    [Fact]
    public async Task OpenAiCompatibleLlmProvider_Http429_ThrowsAiProviderExceptionWith502()
    {
        // Arrange
        var handler = new TestHttpMessageHandler(_ => new HttpResponseMessage
        {
            StatusCode = (HttpStatusCode)429,
            Content = new StringContent("{\"error\": {\"message\": \"Rate limit exceeded\"}}")
        });

        var httpClient = new HttpClient(handler);
        var options = Options.Create(new AiSettings { ApiKey = "sk-fake-key" });
        var provider = new OpenAiCompatibleLlmProvider(httpClient, options, NullLogger<OpenAiCompatibleLlmProvider>.Instance);

        // Act & Assert
        var ex = await Assert.ThrowsAsync<AiProviderException>(() =>
            provider.GenerateChatCompletionAsync("system", "user"));

        Assert.Equal(502, ex.StatusCode);
        Assert.Contains("rate limit", ex.Message, StringComparison.OrdinalIgnoreCase);
    }
}
