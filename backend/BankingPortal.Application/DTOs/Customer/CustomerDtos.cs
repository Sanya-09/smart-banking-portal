using BankingPortal.Domain.Enums;

namespace BankingPortal.Application.DTOs.Customer;

public record CustomerProfileResponse(
    Guid UserId,
    string Email,
    string FullName,
    string? PhoneNumber,
    string? AddressLine1,
    string? City,
    string? State,
    string? PostalCode,
    string Country,
    string? Occupation,
    decimal? AnnualIncome,
    RiskTolerance RiskTolerance,
    string KycTier,
    DateTime UpdatedAt
);

public record UpdateCustomerProfileRequest(
    string? FullName,
    string? PhoneNumber,
    string? AddressLine1,
    string? City,
    string? State,
    string? PostalCode,
    string? Country,
    string? Occupation,
    decimal? AnnualIncome,
    RiskTolerance? RiskTolerance
);
