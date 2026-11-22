using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.Applications;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using ApplicationEntity = BankingPortal.Domain.Entities.Application;

namespace BankingPortal.Application.Services;

public interface IApplicationService
{
    Task<ApplicationResponse> CreateApplicationAsync(Guid customerId, CreateApplicationRequest request, CancellationToken ct = default);
    Task<IReadOnlyList<ApplicationResponse>> GetApplicationsAsync(Guid currentUserId, string role, CancellationToken ct = default);
    Task<ApplicationResponse> GetApplicationByIdAsync(Guid id, Guid currentUserId, string role, CancellationToken ct = default);
}

public class ApplicationService : IApplicationService
{
    private readonly IBankingDbContext _context;

    public ApplicationService(IBankingDbContext context)
    {
        _context = context;
    }

    public async Task<ApplicationResponse> CreateApplicationAsync(Guid customerId, CreateApplicationRequest request, CancellationToken ct = default)
    {
        var product = await _context.BankingProducts
            .SingleOrDefaultAsync(p => p.Id == request.ProductId && p.IsActive, ct);

        if (product == null)
        {
            throw new NotFoundException("BankingProduct", request.ProductId);
        }

        if (request.RequestedAmount < product.MinimumDeposit)
        {
            throw new ValidationException(new Dictionary<string, string[]>
            {
                { "RequestedAmount", new[] { $"The minimum deposit for this product is {product.MinimumDeposit} {product.Currency}." } }
            });
        }

        var applicationNumber = $"APP-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}";

        var application = new ApplicationEntity
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ProductId = product.Id,
            ApplicationNumber = applicationNumber,
            RequestedAmount = request.RequestedAmount,
            Status = ApplicationStatus.Submitted,
            SubmittedAt = DateTime.UtcNow
        };

        _context.Applications.Add(application);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            Action = "Application_Submitted",
            EntityName = "Application",
            EntityId = application.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"Application {application.ApplicationNumber} submitted for {product.Code}"
        });

        await _context.SaveChangesAsync(ct);

        return new ApplicationResponse(
            application.Id,
            application.CustomerId,
            application.ProductId,
            product.Code,
            product.Name,
            application.ApplicationNumber,
            application.RequestedAmount,
            application.Status,
            application.ReviewNotes,
            application.SubmittedAt,
            application.DecisionAt
        );
    }

    public async Task<IReadOnlyList<ApplicationResponse>> GetApplicationsAsync(Guid currentUserId, string role, CancellationToken ct = default)
    {
        var query = _context.Applications
            .AsNoTracking()
            .Include(a => a.Product)
            .AsQueryable();

        // Customer tenant isolation: customers only see their own applications
        if (role == UserRole.Customer.ToString())
        {
            query = query.Where(a => a.CustomerId == currentUserId);
        }

        var applications = await query
            .OrderByDescending(a => a.SubmittedAt)
            .Select(a => new ApplicationResponse(
                a.Id,
                a.CustomerId,
                a.ProductId,
                a.Product.Code,
                a.Product.Name,
                a.ApplicationNumber,
                a.RequestedAmount,
                a.Status,
                a.ReviewNotes,
                a.SubmittedAt,
                a.DecisionAt
            ))
            .ToListAsync(ct);

        return applications;
    }

    public async Task<ApplicationResponse> GetApplicationByIdAsync(Guid id, Guid currentUserId, string role, CancellationToken ct = default)
    {
        var application = await _context.Applications
            .AsNoTracking()
            .Include(a => a.Product)
            .SingleOrDefaultAsync(a => a.Id == id, ct);

        if (application == null)
        {
            throw new NotFoundException("Application", id);
        }

        // Customer tenant isolation: customers cannot view other customer's application
        if (role == UserRole.Customer.ToString() && application.CustomerId != currentUserId)
        {
            throw new ForbiddenException("You are not authorized to view this application.");
        }

        return new ApplicationResponse(
            application.Id,
            application.CustomerId,
            application.ProductId,
            application.Product.Code,
            application.Product.Name,
            application.ApplicationNumber,
            application.RequestedAmount,
            application.Status,
            application.ReviewNotes,
            application.SubmittedAt,
            application.DecisionAt
        );
    }
}
