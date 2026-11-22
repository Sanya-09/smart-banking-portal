using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.DTOs.Applications;
using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Application.Services;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Xunit;

namespace BankingPortal.Tests;

public class ApplicationAndTicketTests
{
    [Fact]
    public async Task CreateApplication_ShouldSucceed_WhenAmountMeetsMinimum()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var appService = new ApplicationService(context);

        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-TEST-01",
            Name = "Advisory Test",
            Category = "WealthAdvisory",
            Description = "Test product description",
            MinimumDeposit = 50000m,
            InterestRate = 5.0m,
            IsActive = true
        };
        context.BankingProducts.Add(product);

        var customerId = Guid.NewGuid();
        context.Users.Add(new User
        {
            Id = customerId,
            Email = "cust@test.com",
            FullName = "Test Customer",
            Role = UserRole.Customer
        });
        await context.SaveChangesAsync();

        // Act
        var result = await appService.CreateApplicationAsync(customerId, new CreateApplicationRequest(product.Id, 75000m));

        // Assert
        Assert.NotNull(result);
        Assert.Equal(75000m, result.RequestedAmount);
        Assert.Equal(ApplicationStatus.Submitted, result.Status);
        Assert.StartsWith("APP-", result.ApplicationNumber);
    }

    [Fact]
    public async Task CreateApplication_ShouldThrowValidationException_WhenAmountBelowMinimum()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var appService = new ApplicationService(context);

        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-MIN-TEST",
            Name = "Min Deposit Test",
            Category = "FixedDeposit",
            Description = "Test desc",
            MinimumDeposit = 100000m,
            IsActive = true
        };
        context.BankingProducts.Add(product);
        await context.SaveChangesAsync();

        // Act & Assert
        await Assert.ThrowsAsync<ValidationException>(() =>
            appService.CreateApplicationAsync(Guid.NewGuid(), new CreateApplicationRequest(product.Id, 5000m)));
    }

    [Fact]
    public async Task CustomerTenantIsolation_ApplicationsShouldBeIsolatedByCustomer()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var appService = new ApplicationService(context);

        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-P1",
            Name = "P1",
            Category = "Advisory",
            Description = "Desc",
            MinimumDeposit = 1000m,
            IsActive = true
        };
        context.BankingProducts.Add(product);
        await context.SaveChangesAsync();

        var customerA = Guid.NewGuid();
        var customerB = Guid.NewGuid();
        var agent = Guid.NewGuid();

        await appService.CreateApplicationAsync(customerA, new CreateApplicationRequest(product.Id, 5000m));
        var appB = await appService.CreateApplicationAsync(customerB, new CreateApplicationRequest(product.Id, 10000m));

        // Act
        var customerAApps = await appService.GetApplicationsAsync(customerA, UserRole.Customer.ToString());
        var customerBApps = await appService.GetApplicationsAsync(customerB, UserRole.Customer.ToString());
        var agentApps = await appService.GetApplicationsAsync(agent, UserRole.SupportAgent.ToString());

        // Assert
        Assert.Single(customerAApps);
        Assert.Equal(customerA, customerAApps[0].CustomerId);

        Assert.Single(customerBApps);
        Assert.Equal(customerB, customerBApps[0].CustomerId);

        Assert.Equal(2, agentApps.Count); // Agent sees both

        // Customer A cannot query Customer B's application by ID
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            appService.GetApplicationByIdAsync(appB.Id, customerA, UserRole.Customer.ToString()));
    }

    [Fact]
    public async Task CustomerTenantIsolation_TicketsShouldBeIsolatedByCustomer()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var ticketService = new TicketService(context);

        var customerA = Guid.NewGuid();
        var customerB = Guid.NewGuid();
        var agent = Guid.NewGuid();

        context.Users.AddRange(
            new User { Id = customerA, Email = "custA@test.com", FullName = "Customer A", Role = UserRole.Customer },
            new User { Id = customerB, Email = "custB@test.com", FullName = "Customer B", Role = UserRole.Customer },
            new User { Id = agent, Email = "agent@test.com", FullName = "Support Agent", Role = UserRole.SupportAgent }
        );
        await context.SaveChangesAsync();

        var ticketA = await ticketService.CreateTicketAsync(customerA, new CreateTicketRequest(
            "Inquiry from Customer A",
            "KYC",
            TicketPriority.Medium,
            "Initial message from A"
        ));

        // Act
        var customerATickets = await ticketService.GetTicketsAsync(customerA, UserRole.Customer.ToString());
        var customerBTickets = await ticketService.GetTicketsAsync(customerB, UserRole.Customer.ToString());
        var agentTickets = await ticketService.GetTicketsAsync(agent, UserRole.SupportAgent.ToString());

        // Assert
        Assert.Single(customerATickets);
        Assert.Empty(customerBTickets);
        Assert.Single(agentTickets);

        // Customer B cannot view Customer A's ticket
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.GetTicketByIdAsync(ticketA.Id, customerB, UserRole.Customer.ToString()));

        // Customer B cannot post a message to Customer A's ticket
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            ticketService.AddMessageAsync(ticketA.Id, customerB, UserRole.Customer.ToString(), new AddTicketMessageRequest("Hacked message")));

        // Agent CAN post a reply to Customer A's ticket
        var agentReply = await ticketService.AddMessageAsync(ticketA.Id, agent, UserRole.SupportAgent.ToString(), new AddTicketMessageRequest("Hello from support"));
        Assert.NotNull(agentReply);
        Assert.Equal("Support Agent", agentReply.SenderName);

        // Ticket thread has 2 messages now
        var updatedTicket = await ticketService.GetTicketByIdAsync(ticketA.Id, customerA, UserRole.Customer.ToString());
        Assert.Equal(2, updatedTicket.Messages.Count);
    }
}
