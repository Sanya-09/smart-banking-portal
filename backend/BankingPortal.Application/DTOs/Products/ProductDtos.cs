namespace BankingPortal.Application.DTOs.Products;

public record BankingProductResponse(
    Guid Id,
    string Code,
    string Name,
    string Category,
    string Description,
    decimal MinimumDeposit,
    decimal InterestRate,
    string Currency,
    bool IsActive
);
