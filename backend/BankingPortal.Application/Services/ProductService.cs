using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.Products;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Application.Services;

public interface IProductService
{
    Task<IReadOnlyList<BankingProductResponse>> GetActiveProductsAsync(string? category = null, CancellationToken ct = default);
    Task<BankingProductResponse> GetProductByIdAsync(Guid id, CancellationToken ct = default);
}

public class ProductService : IProductService
{
    private readonly IBankingDbContext _context;

    public ProductService(IBankingDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<BankingProductResponse>> GetActiveProductsAsync(string? category = null, CancellationToken ct = default)
    {
        var query = _context.BankingProducts
            .AsNoTracking()
            .Where(p => p.IsActive);

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(p => p.Category == category);
        }

        var products = await query
            .OrderBy(p => p.Name)
            .Select(p => new BankingProductResponse(
                p.Id,
                p.Code,
                p.Name,
                p.Category,
                p.Description,
                p.MinimumDeposit,
                p.InterestRate,
                p.Currency,
                p.IsActive
            ))
            .ToListAsync(ct);

        return products;
    }

    public async Task<BankingProductResponse> GetProductByIdAsync(Guid id, CancellationToken ct = default)
    {
        var product = await _context.BankingProducts
            .AsNoTracking()
            .SingleOrDefaultAsync(p => p.Id == id && p.IsActive, ct);

        if (product == null)
        {
            throw new NotFoundException("BankingProduct", id);
        }

        return new BankingProductResponse(
            product.Id,
            product.Code,
            product.Name,
            product.Category,
            product.Description,
            product.MinimumDeposit,
            product.InterestRate,
            product.Currency,
            product.IsActive
        );
    }
}
