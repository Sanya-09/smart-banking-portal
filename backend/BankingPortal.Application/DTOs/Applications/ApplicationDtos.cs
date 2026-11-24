using System.ComponentModel.DataAnnotations;
using BankingPortal.Domain.Enums;

namespace BankingPortal.Application.DTOs.Applications;

public record CreateApplicationRequest(
    [Required] Guid ProductId,
    [Range(1, 100000000)] decimal RequestedAmount
);

public record ReviewApplicationRequest(
    [Required] ApplicationStatus Status,
    [MaxLength(1000)] string? ReviewNotes
);

public record ApplicationResponse(
    Guid Id,
    Guid CustomerId,
    Guid ProductId,
    string ProductCode,
    string ProductName,
    string ApplicationNumber,
    decimal RequestedAmount,
    ApplicationStatus Status,
    string? ReviewNotes,
    DateTime SubmittedAt,
    DateTime? DecisionAt
);
