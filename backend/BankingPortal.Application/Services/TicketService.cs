using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.Customer;
using BankingPortal.Application.DTOs.Tickets;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Application.Services;

public interface ITicketService
{
    Task<TicketResponse> CreateTicketAsync(Guid customerId, CreateTicketRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<TicketResponse>> GetTicketsAsync(Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketResponse> GetTicketByIdAsync(Guid id, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketMessageResponse> AddMessageAsync(Guid ticketId, Guid senderId, string senderRole, AddTicketMessageRequest request, CancellationToken ct = default);
    Task<TicketResponse> ClaimTicketAsync(Guid ticketId, Guid agentId, string agentRole, CancellationToken ct = default);
    Task<TicketResponse> AssignTicketAsync(Guid ticketId, Guid assignedAgentId, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketResponse> UpdateTicketStatusAsync(Guid ticketId, TicketStatus newStatus, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketResponse> UpdateTicketPriorityAsync(Guid ticketId, TicketPriority newPriority, Guid currentUserId, string role, CancellationToken ct = default);
    Task<TicketStatsResponse> GetTicketStatsAsync(Guid currentUserId, string role, CancellationToken ct = default);
    Task<CustomerContextResponse> GetCustomerContextAsync(Guid ticketId, Guid currentUserId, string role, CancellationToken ct = default);
    Task<IReadOnlyList<AgentWorkloadResponse>> GetAgentWorkloadsAsync(Guid currentUserId, string role, CancellationToken ct = default);
}

public class TicketService : ITicketService
{
    private readonly IBankingDbContext _context;

    public TicketService(IBankingDbContext context)
    {
        _context = context;
    }

    public async Task<TicketResponse> CreateTicketAsync(Guid customerId, CreateTicketRequest request, CancellationToken ct = default)
    {
        var customer = await _context.Users
            .SingleOrDefaultAsync(u => u.Id == customerId, ct);

        if (customer == null)
        {
            throw new NotFoundException("User", customerId);
        }

        var ticketNumber = $"TCK-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        var ticket = new Ticket
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            TicketNumber = ticketNumber,
            Subject = request.Subject.Trim(),
            Category = request.Category.Trim(),
            Priority = request.Priority,
            Status = TicketStatus.Open,
            CreatedAt = DateTime.UtcNow
        };

        var initialMessage = new TicketMessage
        {
            Id = Guid.NewGuid(),
            TicketId = ticket.Id,
            SenderId = customerId,
            SenderRole = UserRole.Customer.ToString(),
            MessageText = request.InitialMessage.Trim(),
            SentAt = DateTime.UtcNow
        };

        ticket.Messages.Add(initialMessage);

        _context.Tickets.Add(ticket);
        _context.TicketMessages.Add(initialMessage);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            Action = "Ticket_Created",
            EntityName = "Ticket",
            EntityId = ticket.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Ticket {ticket.TicketNumber} raised: {ticket.Subject}"
        });

        await _context.SaveChangesAsync(ct);

        return new TicketResponse(
            ticket.Id,
            ticket.CustomerId,
            customer.FullName,
            ticket.AssignedAgentId,
            null,
            ticket.TicketNumber,
            ticket.Subject,
            ticket.Category,
            ticket.Priority,
            ticket.Status,
            ticket.CreatedAt,
            ticket.ResolvedAt,
            new[]
            {
                new TicketMessageResponse(
                    initialMessage.Id,
                    initialMessage.TicketId,
                    initialMessage.SenderId,
                    customer.FullName,
                    initialMessage.SenderRole,
                    initialMessage.MessageText,
                    initialMessage.SentAt
                )
            }
        );
    }

    public async Task<IReadOnlyList<TicketResponse>> GetTicketsAsync(Guid currentUserId, string role, CancellationToken ct = default)
    {
        var query = _context.Tickets
            .AsNoTracking()
            .Include(t => t.Customer)
            .Include(t => t.AssignedAgent)
            .Include(t => t.Messages)
                .ThenInclude(m => m.Sender)
            .AsQueryable();

        // Customer tenant isolation
        if (role == UserRole.Customer.ToString())
        {
            query = query.Where(t => t.CustomerId == currentUserId);
        }

        var tickets = await query
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new TicketResponse(
                t.Id,
                t.CustomerId,
                t.Customer.FullName,
                t.AssignedAgentId,
                t.AssignedAgent != null ? t.AssignedAgent.FullName : null,
                t.TicketNumber,
                t.Subject,
                t.Category,
                t.Priority,
                t.Status,
                t.CreatedAt,
                t.ResolvedAt,
                t.Messages
                    .OrderBy(m => m.SentAt)
                    .Select(m => new TicketMessageResponse(
                        m.Id,
                        m.TicketId,
                        m.SenderId,
                        m.Sender.FullName,
                        m.SenderRole,
                        m.MessageText,
                        m.SentAt
                    ))
                    .ToList()
            ))
            .ToListAsync(ct);

        return tickets;
    }

    public async Task<TicketResponse> GetTicketByIdAsync(Guid id, Guid currentUserId, string role, CancellationToken ct = default)
    {
        var ticket = await _context.Tickets
            .AsNoTracking()
            .Include(t => t.Customer)
            .Include(t => t.AssignedAgent)
            .Include(t => t.Messages)
                .ThenInclude(m => m.Sender)
            .SingleOrDefaultAsync(t => t.Id == id, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", id);
        }

        // Customer tenant isolation
        if (role == UserRole.Customer.ToString() && ticket.CustomerId != currentUserId)
        {
            throw new ForbiddenException("You are not authorized to view this ticket.");
        }

        return new TicketResponse(
            ticket.Id,
            ticket.CustomerId,
            ticket.Customer.FullName,
            ticket.AssignedAgentId,
            ticket.AssignedAgent != null ? ticket.AssignedAgent.FullName : null,
            ticket.TicketNumber,
            ticket.Subject,
            ticket.Category,
            ticket.Priority,
            ticket.Status,
            ticket.CreatedAt,
            ticket.ResolvedAt,
            ticket.Messages
                .OrderBy(m => m.SentAt)
                .Select(m => new TicketMessageResponse(
                    m.Id,
                    m.TicketId,
                    m.SenderId,
                    m.Sender.FullName,
                    m.SenderRole,
                    m.MessageText,
                    m.SentAt
                ))
                .ToList()
        );
    }

    public async Task<TicketMessageResponse> AddMessageAsync(Guid ticketId, Guid senderId, string senderRole, AddTicketMessageRequest request, CancellationToken ct = default)
    {
        var ticket = await _context.Tickets
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        // Customer tenant isolation
        if (senderRole == UserRole.Customer.ToString() && ticket.CustomerId != senderId)
        {
            throw new ForbiddenException("You cannot post messages to a ticket that does not belong to you.");
        }

        var sender = await _context.Users
            .SingleOrDefaultAsync(u => u.Id == senderId, ct);

        if (sender == null)
        {
            throw new NotFoundException("User", senderId);
        }

        var message = new TicketMessage
        {
            Id = Guid.NewGuid(),
            TicketId = ticket.Id,
            SenderId = senderId,
            SenderRole = senderRole,
            MessageText = request.Message.Trim(),
            SentAt = DateTime.UtcNow
        };

        _context.TicketMessages.Add(message);

        // Update ticket status depending on respondent
        if (senderRole == UserRole.Customer.ToString())
        {
            if (ticket.Status == TicketStatus.Pending_Customer)
            {
                ticket.Status = TicketStatus.In_Progress;
            }
        }
        else
        {
            // Agent responded
            ticket.Status = TicketStatus.Pending_Customer;
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = senderId,
            Action = "Ticket_Message_Added",
            EntityName = "TicketMessage",
            EntityId = message.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Message added to {ticket.TicketNumber} by {senderRole}"
        });

        await _context.SaveChangesAsync(ct);

        return new TicketMessageResponse(
            message.Id,
            message.TicketId,
            message.SenderId,
            sender.FullName,
            message.SenderRole,
            message.MessageText,
            message.SentAt
        );
    }

    public async Task<TicketResponse> ClaimTicketAsync(Guid ticketId, Guid agentId, string agentRole, CancellationToken ct = default)
    {
        if (agentRole != UserRole.SupportAgent.ToString() && agentRole != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can claim support tickets.");
        }

        var ticket = await _context.Tickets
            .Include(t => t.Customer)
            .Include(t => t.AssignedAgent)
            .Include(t => t.Messages)
                .ThenInclude(m => m.Sender)
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        if (ticket.AssignedAgentId != null && ticket.AssignedAgentId != agentId)
        {
            var claimant = ticket.AssignedAgent?.FullName ?? "another support agent";
            throw new ConflictException($"This ticket has already been claimed by {claimant}.");
        }

        var agent = await _context.Users
            .SingleOrDefaultAsync(u => u.Id == agentId, ct);

        if (agent == null)
        {
            throw new NotFoundException("User", agentId);
        }

        ticket.AssignedAgentId = agentId;
        ticket.AssignedAgent = agent;

        if (ticket.Status == TicketStatus.Open)
        {
            ticket.Status = TicketStatus.In_Progress;
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = agentId,
            Action = "Ticket_Claimed",
            EntityName = "Ticket",
            EntityId = ticket.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Ticket {ticket.TicketNumber} claimed by {agent.FullName}"
        });

        await _context.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, agentId, agentRole, ct);
    }

    public async Task<TicketResponse> AssignTicketAsync(Guid ticketId, Guid assignedAgentId, Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only administrators can assign or reassign tickets.");
        }

        var ticket = await _context.Tickets
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        var targetAgent = await _context.Users
            .SingleOrDefaultAsync(u => u.Id == assignedAgentId, ct);

        if (targetAgent == null)
        {
            throw new NotFoundException("Target Agent", assignedAgentId);
        }

        if (targetAgent.Role != UserRole.SupportAgent && targetAgent.Role != UserRole.Admin)
        {
            throw new ValidationException("Assigned user must have SupportAgent or Admin role.");
        }

        ticket.AssignedAgentId = assignedAgentId;
        ticket.AssignedAgent = targetAgent;

        if (ticket.Status == TicketStatus.Open)
        {
            ticket.Status = TicketStatus.In_Progress;
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = currentUserId,
            Action = "Ticket_Assigned",
            EntityName = "Ticket",
            EntityId = ticket.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Ticket {ticket.TicketNumber} assigned to {targetAgent.FullName} by {role}"
        });

        await _context.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, currentUserId, role, ct);
    }

    public async Task<TicketResponse> UpdateTicketStatusAsync(Guid ticketId, TicketStatus newStatus, Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can update ticket status.");
        }

        var ticket = await _context.Tickets
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        ticket.Status = newStatus;

        if (newStatus == TicketStatus.Resolved || newStatus == TicketStatus.Closed)
        {
            ticket.ResolvedAt = DateTime.UtcNow;
        }
        else
        {
            ticket.ResolvedAt = null;
        }

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = currentUserId,
            Action = "Ticket_Status_Updated",
            EntityName = "Ticket",
            EntityId = ticket.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Ticket {ticket.TicketNumber} status updated to {newStatus}"
        });

        await _context.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, currentUserId, role, ct);
    }

    public async Task<TicketResponse> UpdateTicketPriorityAsync(Guid ticketId, TicketPriority newPriority, Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can update ticket priority.");
        }

        var ticket = await _context.Tickets
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        ticket.Priority = newPriority;

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = currentUserId,
            Action = "Ticket_Priority_Updated",
            EntityName = "Ticket",
            EntityId = ticket.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Ticket {ticket.TicketNumber} priority updated to {newPriority}"
        });

        await _context.SaveChangesAsync(ct);

        return await GetTicketByIdAsync(ticketId, currentUserId, role, ct);
    }

    public async Task<TicketStatsResponse> GetTicketStatsAsync(Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can access ticket analytics.");
        }

        var tickets = await _context.Tickets.AsNoTracking().ToListAsync(ct);

        var total = tickets.Count;
        var open = tickets.Count(t => t.Status == TicketStatus.Open);
        var inProgress = tickets.Count(t => t.Status == TicketStatus.In_Progress);
        var pendingCustomer = tickets.Count(t => t.Status == TicketStatus.Pending_Customer);
        var resolved = tickets.Count(t => t.Status == TicketStatus.Resolved || t.Status == TicketStatus.Closed);
        var highPriority = tickets.Count(t => t.Priority == TicketPriority.High || t.Priority == TicketPriority.Critical);
        var unassigned = tickets.Count(t => t.AssignedAgentId == null);
        var myAssigned = tickets.Count(t => t.AssignedAgentId == currentUserId);

        var priorityDist = new Dictionary<string, int>
        {
            { "Low", tickets.Count(t => t.Priority == TicketPriority.Low) },
            { "Medium", tickets.Count(t => t.Priority == TicketPriority.Medium) },
            { "High", tickets.Count(t => t.Priority == TicketPriority.High) },
            { "Critical", tickets.Count(t => t.Priority == TicketPriority.Critical) }
        };

        var categoryDist = tickets
            .GroupBy(t => string.IsNullOrWhiteSpace(t.Category) ? "General" : t.Category)
            .ToDictionary(g => g.Key, g => g.Count());

        return new TicketStatsResponse(
            total,
            open,
            inProgress,
            pendingCustomer,
            resolved,
            highPriority,
            unassigned,
            myAssigned,
            priorityDist,
            categoryDist
        );
    }

    public async Task<CustomerContextResponse> GetCustomerContextAsync(Guid ticketId, Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can access customer context.");
        }

        var ticket = await _context.Tickets
            .AsNoTracking()
            .SingleOrDefaultAsync(t => t.Id == ticketId, ct);

        if (ticket == null)
        {
            throw new NotFoundException("Ticket", ticketId);
        }

        var customerId = ticket.CustomerId;

        var user = await _context.Users
            .AsNoTracking()
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.Id == customerId, ct);

        if (user == null)
        {
            throw new NotFoundException("User", customerId);
        }

        var profile = user.Profile;

        var profileResponse = new CustomerProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.PhoneNumber,
            profile?.AddressLine1,
            profile?.City,
            profile?.State,
            profile?.PostalCode,
            profile?.Country ?? "United States",
            profile?.Occupation,
            profile?.AnnualIncome,
            profile?.RiskTolerance ?? RiskTolerance.Moderate,
            profile?.KycTier.ToString() ?? "Tier0_Unverified",
            profile?.UpdatedAt ?? DateTime.UtcNow
        );

        var applications = await _context.Applications
            .AsNoTracking()
            .Include(a => a.Product)
            .Where(a => a.CustomerId == customerId)
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new CustomerApplicationSummary(
                a.Id,
                a.ApplicationNumber,
                a.Product.Name,
                a.Product.Code,
                a.RequestedAmount,
                a.Status,
                a.SubmittedAt
            ))
            .ToListAsync(ct);

        var kycDocs = await _context.KYCDocuments
            .AsNoTracking()
            .Where(k => k.CustomerId == customerId)
            .OrderByDescending(k => k.UploadedAt)
            .Select(k => new CustomerKycSummary(
                k.Id,
                k.DocumentType,
                k.Status,
                k.UploadedAt
            ))
            .ToListAsync(ct);

        var previousTickets = await _context.Tickets
            .AsNoTracking()
            .Where(t => t.CustomerId == customerId)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new CustomerTicketSummary(
                t.Id,
                t.TicketNumber,
                t.Subject,
                t.Category,
                t.Priority,
                t.Status,
                t.CreatedAt
            ))
            .ToListAsync(ct);

        return new CustomerContextResponse(
            profileResponse,
            applications,
            kycDocs,
            previousTickets
        );
    }

    public async Task<IReadOnlyList<AgentWorkloadResponse>> GetAgentWorkloadsAsync(Guid currentUserId, string role, CancellationToken ct = default)
    {
        if (role != UserRole.SupportAgent.ToString() && role != UserRole.Admin.ToString())
        {
            throw new ForbiddenException("Only support agents or administrators can view agent workloads.");
        }

        var agents = await _context.Users
            .AsNoTracking()
            .Where(u => u.Role == UserRole.SupportAgent || u.Role == UserRole.Admin)
            .ToListAsync(ct);

        var tickets = await _context.Tickets
            .AsNoTracking()
            .Where(t => t.AssignedAgentId != null)
            .ToListAsync(ct);

        var result = agents.Select(agent =>
        {
            var agentTickets = tickets.Where(t => t.AssignedAgentId == agent.Id).ToList();
            var active = agentTickets.Count(t => t.Status != TicketStatus.Resolved && t.Status != TicketStatus.Closed);
            var resolved = agentTickets.Count(t => t.Status == TicketStatus.Resolved || t.Status == TicketStatus.Closed);

            return new AgentWorkloadResponse(
                agent.Id,
                agent.FullName,
                agent.Email,
                agent.Role.ToString(),
                active,
                resolved
            );
        }).ToList();

        return result;
    }
}
