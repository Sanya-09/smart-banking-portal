using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.Customer;
using BankingPortal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Application.Services;

public interface ICustomerService
{
    Task<CustomerProfileResponse> GetCurrentProfileAsync(Guid userId, CancellationToken ct = default);
    Task<CustomerProfileResponse> UpdateProfileAsync(Guid userId, UpdateCustomerProfileRequest request, CancellationToken ct = default);
}

public class CustomerService : ICustomerService
{
    private readonly IBankingDbContext _context;

    public CustomerService(IBankingDbContext context)
    {
        _context = context;
    }

    public async Task<CustomerProfileResponse> GetCurrentProfileAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await _context.Users
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.Id == userId, ct);

        if (user == null)
        {
            throw new NotFoundException("User", userId);
        }

        var profile = user.Profile ?? new CustomerProfile { UserId = user.Id };

        return new CustomerProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.PhoneNumber,
            profile.AddressLine1,
            profile.City,
            profile.State,
            profile.PostalCode,
            profile.Country,
            profile.Occupation,
            profile.AnnualIncome,
            profile.RiskTolerance,
            profile.KycTier,
            profile.UpdatedAt
        );
    }

    public async Task<CustomerProfileResponse> UpdateProfileAsync(Guid userId, UpdateCustomerProfileRequest request, CancellationToken ct = default)
    {
        var user = await _context.Users
            .Include(u => u.Profile)
            .SingleOrDefaultAsync(u => u.Id == userId, ct);

        if (user == null)
        {
            throw new NotFoundException("User", userId);
        }

        if (!string.IsNullOrWhiteSpace(request.FullName))
        {
            user.FullName = request.FullName.Trim();
        }

        if (request.PhoneNumber != null)
        {
            user.PhoneNumber = string.IsNullOrWhiteSpace(request.PhoneNumber) ? null : request.PhoneNumber.Trim();
        }

        user.UpdatedAt = DateTime.UtcNow;

        var profile = user.Profile;
        if (profile == null)
        {
            profile = new CustomerProfile { Id = Guid.NewGuid(), UserId = user.Id };
            _context.CustomerProfiles.Add(profile);
            user.Profile = profile;
        }

        if (request.AddressLine1 != null) profile.AddressLine1 = request.AddressLine1.Trim();
        if (request.City != null) profile.City = request.City.Trim();
        if (request.State != null) profile.State = request.State.Trim();
        if (request.PostalCode != null) profile.PostalCode = request.PostalCode.Trim();
        if (!string.IsNullOrWhiteSpace(request.Country)) profile.Country = request.Country.Trim();
        if (request.Occupation != null) profile.Occupation = request.Occupation.Trim();
        if (request.AnnualIncome.HasValue) profile.AnnualIncome = request.AnnualIncome.Value;
        if (request.RiskTolerance.HasValue) profile.RiskTolerance = request.RiskTolerance.Value;

        profile.UpdatedAt = DateTime.UtcNow;

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Action = "Profile_Updated",
            EntityName = "CustomerProfile",
            EntityId = profile.Id.ToString(),
            Timestamp = DateTime.UtcNow
        });

        await _context.SaveChangesAsync(ct);

        return new CustomerProfileResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.PhoneNumber,
            profile.AddressLine1,
            profile.City,
            profile.State,
            profile.PostalCode,
            profile.Country,
            profile.Occupation,
            profile.AnnualIncome,
            profile.RiskTolerance,
            profile.KycTier,
            profile.UpdatedAt
        );
    }
}
