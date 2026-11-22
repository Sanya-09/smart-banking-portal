using System.ComponentModel.DataAnnotations;
using BankingPortal.Application.DTOs.Customer;
using BankingPortal.Domain.Enums;

namespace BankingPortal.Application.DTOs.Tickets;

public record CreateTicketRequest(
    [Required][MaxLength(200)] string Subject,
    [Required][MaxLength(100)] string Category,
    TicketPriority Priority,
    [Required] string InitialMessage
);

public record AddTicketMessageRequest(
    [Required] string Message
);

public record AssignTicketRequest(
    [Required] Guid AgentId
);

public record UpdateTicketStatusRequest(
    [Required] TicketStatus Status
);

public record UpdateTicketPriorityRequest(
    [Required] TicketPriority Priority
);

public record TicketMessageResponse(
    Guid Id,
    Guid TicketId,
    Guid SenderId,
    string SenderName,
    string SenderRole,
    string MessageText,
    DateTime SentAt
);

public record TicketResponse(
    Guid Id,
    Guid CustomerId,
    string CustomerName,
    Guid? AssignedAgentId,
    string? AssignedAgentName,
    string TicketNumber,
    string Subject,
    string Category,
    TicketPriority Priority,
    TicketStatus Status,
    DateTime CreatedAt,
    DateTime? ResolvedAt,
    IReadOnlyList<TicketMessageResponse> Messages
);

public record TicketStatsResponse(
    int TotalTickets,
    int OpenTickets,
    int InProgressTickets,
    int PendingCustomerTickets,
    int ResolvedTickets,
    int HighPriorityTickets,
    int UnassignedTickets,
    int MyAssignedTickets,
    Dictionary<string, int> PriorityDistribution,
    Dictionary<string, int> CategoryDistribution
);

public record AgentWorkloadResponse(
    Guid AgentId,
    string AgentName,
    string Email,
    string Role,
    int AssignedTicketsCount,
    int ResolvedTicketsCount
);

public record CustomerApplicationSummary(
    Guid Id,
    string ApplicationNumber,
    string ProductName,
    string ProductCode,
    decimal RequestedAmount,
    ApplicationStatus Status,
    DateTime SubmittedAt
);

public record CustomerKycSummary(
    Guid Id,
    string DocumentType,
    KycDocumentStatus Status,
    DateTime UploadedAt
);

public record CustomerTicketSummary(
    Guid Id,
    string TicketNumber,
    string Subject,
    string Category,
    TicketPriority Priority,
    TicketStatus Status,
    DateTime CreatedAt
);

public record CustomerContextResponse(
    CustomerProfileResponse Profile,
    IReadOnlyList<CustomerApplicationSummary> Applications,
    IReadOnlyList<CustomerKycSummary> KycDocuments,
    IReadOnlyList<CustomerTicketSummary> PreviousTickets
);
