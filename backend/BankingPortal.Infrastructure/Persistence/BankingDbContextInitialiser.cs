using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BankingPortal.Infrastructure.Persistence;

public class BankingDbContextInitialiser
{
    private readonly BankingDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<BankingDbContextInitialiser> _logger;

    public BankingDbContextInitialiser(
        BankingDbContext context,
        IPasswordHasher passwordHasher,
        IConfiguration configuration,
        ILogger<BankingDbContextInitialiser> logger)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task InitialiseAsync()
    {
        try
        {
            if (_context.Database.IsRelational())
            {
                await _context.Database.MigrateAsync();
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "An error occurred while applying database migrations. If the database server is not currently reachable, migrations can be applied once the engine is online.");
        }
    }

    public async Task SeedAsync()
    {
        try
        {
            await TrySeedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "An error occurred while seeding the database.");
        }
    }

    public async Task TrySeedAsync()
    {
        var hasChanges = false;

        // 1. Seed Products if empty
        if (!await _context.BankingProducts.AnyAsync())
        {
            _context.BankingProducts.AddRange(
                new BankingProduct
                {
                    Id = Guid.NewGuid(),
                    Code = "WM-ADVISORY-PREMIER",
                    Name = "Premier Wealth Advisory Portfolio",
                    Category = "WealthAdvisory",
                    Description = "Bespoke wealth management with dedicated portfolio manager, tax-loss harvesting, and global asset allocation.",
                    MinimumDeposit = 100000.00m,
                    InterestRate = 6.85m,
                    Currency = "USD",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new BankingProduct
                {
                    Id = Guid.NewGuid(),
                    Code = "WM-FIXED-DEP-12M",
                    Name = "12-Month High-Yield Term Deposit",
                    Category = "FixedDeposit",
                    Description = "Guaranteed fixed capital yield backed by investment-grade securities with quarterly coupon disbursement.",
                    MinimumDeposit = 25000.00m,
                    InterestRate = 5.25m,
                    Currency = "USD",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new BankingProduct
                {
                    Id = Guid.NewGuid(),
                    Code = "WM-GROWTH-ESG",
                    Name = "Global Sustainable Growth Portfolio",
                    Category = "Equities",
                    Description = "Targeted equity growth fund focusing on top-tier global clean energy and governance leaders.",
                    MinimumDeposit = 10000.00m,
                    InterestRate = 7.40m,
                    Currency = "USD",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new BankingProduct
                {
                    Id = Guid.NewGuid(),
                    Code = "WM-CREDIT-LINE",
                    Name = "Secured Wealth Line of Credit",
                    Category = "Lending",
                    Description = "Flexible revolving liquidity backed by eligible marketable portfolio assets with prime-tied floating rates.",
                    MinimumDeposit = 50000.00m,
                    InterestRate = 4.75m,
                    Currency = "USD",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                }
            );

            hasChanges = true;
            _logger.LogInformation("Seeded default wealth management banking products.");
        }

        // 2. Seed Support Agent from environment variable if missing
        var agentPassword = _configuration["Seed:AgentPassword"];
        if (!await _context.Users.AnyAsync(u => u.Email == "agent.marcus@smartbank.internal"))
        {
            if (!string.IsNullOrWhiteSpace(agentPassword))
            {
                var agent = new User
                {
                    Id = Guid.NewGuid(),
                    Email = "agent.marcus@smartbank.internal",
                    NormalizedEmail = "AGENT.MARCUS@SMARTBANK.INTERNAL",
                    FullName = "Marcus Vance",
                    PhoneNumber = "+1-555-0210",
                    PasswordHash = _passwordHasher.HashPassword(agentPassword),
                    Role = UserRole.SupportAgent,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Users.Add(agent);
                hasChanges = true;
                _logger.LogInformation("Seeded Support Agent account (agent.marcus@smartbank.internal) from Seed__AgentPassword.");
            }
            else
            {
                _logger.LogWarning("Seed__AgentPassword is not configured; skipping Support Agent account seeding.");
            }
        }

        // 3. Seed Operations Administrator from environment variable if missing
        var adminPassword = _configuration["Seed:AdminPassword"];
        if (!await _context.Users.AnyAsync(u => u.Email == "admin.elena@smartbank.internal"))
        {
            if (!string.IsNullOrWhiteSpace(adminPassword))
            {
                var admin = new User
                {
                    Id = Guid.NewGuid(),
                    Email = "admin.elena@smartbank.internal",
                    NormalizedEmail = "ADMIN.ELENA@SMARTBANK.INTERNAL",
                    FullName = "Elena Rostova",
                    PhoneNumber = "+1-555-0300",
                    PasswordHash = _passwordHasher.HashPassword(adminPassword),
                    Role = UserRole.Admin,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };
                _context.Users.Add(admin);
                hasChanges = true;
                _logger.LogInformation("Seeded Operations Administrator account (admin.elena@smartbank.internal) from Seed__AdminPassword.");
            }
            else
            {
                _logger.LogWarning("Seed__AdminPassword is not configured; skipping Administrator account seeding.");
            }
        }

        if (hasChanges)
        {
            await _context.SaveChangesAsync();
        }
    }
}
