using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Xunit;

namespace BankingPortal.Tests;

public class AgentAndAdminSupportTests
{
    [Fact]
    public async Task Agent_CanClaimUnassignedTicket_StatusBecomesInProgress()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agentId, Email = "agent@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Account assistance",
            "General",
            TicketPriority.Medium,
            "Initial inquiry"
        ));

        Assert.Null(ticket.AssignedAgentId);
        Assert.Equal(TicketStatus.Open, ticket.Status);

        // Act
        var claimed = await ticketService.ClaimTicketAsync(ticket.Id, agentId, UserRole.SupportAgent.ToString());

        // Assert
        Assert.Equal(agentId, claimed.AssignedAgentId);
        Assert.Equal("Agent Bob", claimed.AssignedAgentName);
        Assert.Equal(TicketStatus.In_Progress, claimed.Status);
    }

    [Fact]
    public async Task Customer_CannotClaimOrAssignTicket_ThrowsForbiddenException()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerA = Guid.NewGuid();
        var customerB = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerA, Email = "custA@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = customerB, Email = "custB@bank.com", FullName = "Customer Bob", Role = UserRole.Customer }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerA, new CreateTicketRequest(
            "Inquiry",
            "Billing",
            TicketPriority.Low,
            "Initial"
        ));

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.ClaimTicketAsync(ticket.Id, customerB, UserRole.Customer.ToString()));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.AssignTicketAsync(ticket.Id, customerB, customerA, UserRole.Customer.ToString()));
    }

    [Fact]
    public async Task Agent_CanUpdateTicketStatusAndPriority()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agentId, Email = "agent@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Wire Inquiry",
            "Transfers",
            TicketPriority.Medium,
            "Urgent wire question"
        ));

        // Act - Update Priority to Critical
        var updatedPriority = await ticketService.UpdateTicketPriorityAsync(ticket.Id, TicketPriority.Critical, agentId, UserRole.SupportAgent.ToString());
        Assert.Equal(TicketPriority.Critical, updatedPriority.Priority);

        // Act - Update Status to Resolved
        var updatedStatus = await ticketService.UpdateTicketStatusAsync(ticket.Id, TicketStatus.Resolved, agentId, UserRole.SupportAgent.ToString());
        Assert.Equal(TicketStatus.Resolved, updatedStatus.Status);
        Assert.NotNull(updatedStatus.ResolvedAt);
    }

    [Fact]
    public async Task Customer_CannotUpdateTicketStatusOrPriority_ThrowsForbiddenException()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        context.Users.Add(new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer });
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Question",
            "General",
            TicketPriority.Low,
            "Test"
        ));

        // Act & Assert
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.UpdateTicketStatusAsync(ticket.Id, TicketStatus.Resolved, customerId, UserRole.Customer.ToString()));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.UpdateTicketPriorityAsync(ticket.Id, TicketPriority.Critical, customerId, UserRole.Customer.ToString()));
    }

    [Fact]
    public async Task Agent_CanRetrieveCustomerContext_WithApplicationsAndProfile()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        var customer = new User
        {
            Id = customerId,
            Email = "rich.client@bank.com",
            FullName = "Rich Client",
            Role = UserRole.Customer,
            Profile = new CustomerProfile
            {
                Id = Guid.NewGuid(),
                UserId = customerId,
                Occupation = "Hedge Fund Manager",
                AnnualIncome = 500000m,
                RiskTolerance = RiskTolerance.Aggressive,
                City = "New York",
                Country = "USA"
            }
        };

        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-GROWTH",
            Name = "Growth Portfolio",
            Category = "Equities",
            Description = "Equities portfolio",
            MinimumDeposit = 50000m,
            IsActive = true
        };

        var application = new BankingPortal.Domain.Entities.Application
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ProductId = product.Id,
            Product = product,
            ApplicationNumber = "APP-TEST-001",
            RequestedAmount = 200000m,
            Status = ApplicationStatus.UnderReview,
            SubmittedAt = DateTime.UtcNow
        };

        context.Users.AddRange(customer, new User { Id = agentId, Email = "agent@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent });
        context.BankingProducts.Add(product);
        context.Applications.Add(application);
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Portfolio Question",
            "Equities",
            TicketPriority.High,
            "Need portfolio performance report"
        ));

        // Act
        var contextResult = await ticketService.GetCustomerContextAsync(ticket.Id, agentId, UserRole.SupportAgent.ToString());

        // Assert
        Assert.NotNull(contextResult);
        Assert.Equal("Rich Client", contextResult.Profile.FullName);
        Assert.Equal("Hedge Fund Manager", contextResult.Profile.Occupation);
        Assert.Equal(500000m, contextResult.Profile.AnnualIncome);
        Assert.Single(contextResult.Applications);
        Assert.Equal("APP-TEST-001", contextResult.Applications[0].ApplicationNumber);
        Assert.Single(contextResult.PreviousTickets);
    }

    [Fact]
    public async Task Admin_CanAssignAndReassignTickets()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agent1Id = Guid.NewGuid();
        var agent2Id = Guid.NewGuid();
        var adminId = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agent1Id, Email = "agent1@bank.com", FullName = "Agent 1", Role = UserRole.SupportAgent },
            new User { Id = agent2Id, Email = "agent2@bank.com", FullName = "Agent 2", Role = UserRole.SupportAgent },
            new User { Id = adminId, Email = "admin@bank.com", FullName = "Admin Elena", Role = UserRole.Admin }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Complex Inquiry",
            "Advisory",
            TicketPriority.Critical,
            "Needs lead advisor review"
        ));

        // Act - Assign to Agent 1
        var assigned = await ticketService.AssignTicketAsync(ticket.Id, agent1Id, adminId, UserRole.Admin.ToString());
        Assert.Equal(agent1Id, assigned.AssignedAgentId);
        Assert.Equal("Agent 1", assigned.AssignedAgentName);

        // Act - Reassign to Agent 2
        var reassigned = await ticketService.AssignTicketAsync(ticket.Id, agent2Id, adminId, UserRole.Admin.ToString());
        Assert.Equal(agent2Id, reassigned.AssignedAgentId);
        Assert.Equal("Agent 2", reassigned.AssignedAgentName);
    }

    [Fact]
    public async Task Agent_CanRetrieveTicketStats_AndPriorityDistribution()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agentId, Email = "agent@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest("T1", "Billing", TicketPriority.Low, "Msg"));
        var t2 = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest("T2", "Billing", TicketPriority.High, "Msg"));
        await ticketService.ClaimTicketAsync(t2.Id, agentId, UserRole.SupportAgent.ToString());

        // Act
        var stats = await ticketService.GetTicketStatsAsync(agentId, UserRole.SupportAgent.ToString());

        // Assert
        Assert.Equal(2, stats.TotalTickets);
        Assert.Equal(1, stats.HighPriorityTickets);
        Assert.Equal(1, stats.UnassignedTickets);
        Assert.Equal(1, stats.MyAssignedTickets);
        Assert.Equal(1, stats.PriorityDistribution["Low"]);
        Assert.Equal(1, stats.PriorityDistribution["High"]);
    }

    [Fact]
    public async Task Agent_CannotClaimAlreadyClaimedTicket_ThrowsConflictException()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agent1Id = Guid.NewGuid();
        var agent2Id = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agent1Id, Email = "agent1@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent },
            new User { Id = agent2Id, Email = "agent2@bank.com", FullName = "Agent Carol", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Account issue",
            "General",
            TicketPriority.Medium,
            "Need help"
        ));

        // Agent 1 claims ticket
        var claimed = await ticketService.ClaimTicketAsync(ticket.Id, agent1Id, UserRole.SupportAgent.ToString());
        Assert.Equal(agent1Id, claimed.AssignedAgentId);

        // Agent 2 attempts to claim same ticket
        var ex = await Assert.ThrowsAsync<ConflictException>(() =>
            ticketService.ClaimTicketAsync(ticket.Id, agent2Id, UserRole.SupportAgent.ToString()));

        Assert.Contains("already been claimed by Agent Bob", ex.Message);
    }

    [Fact]
    public async Task Agent_CannotPerformAdminReassignment_ThrowsForbiddenException()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerId = Guid.NewGuid();
        var agent1Id = Guid.NewGuid();
        var agent2Id = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerId, Email = "cust@bank.com", FullName = "Customer Alice", Role = UserRole.Customer },
            new User { Id = agent1Id, Email = "agent1@bank.com", FullName = "Agent Bob", Role = UserRole.SupportAgent },
            new User { Id = agent2Id, Email = "agent2@bank.com", FullName = "Agent Carol", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        var ticket = await ticketService.CreateTicketAsync(customerId, new CreateTicketRequest(
            "Account issue",
            "General",
            TicketPriority.Medium,
            "Need help"
        ));

        // Agent attempts to reassign ticket (Admin-only operation)
        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.AssignTicketAsync(ticket.Id, agent2Id, agent1Id, UserRole.SupportAgent.ToString()));

        Assert.Contains("Only administrators can assign or reassign tickets", ex.Message);
    }
}
