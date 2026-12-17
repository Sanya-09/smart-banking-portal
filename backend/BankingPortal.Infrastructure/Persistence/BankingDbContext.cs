using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using ApplicationEntity = BankingPortal.Domain.Entities.Application;

namespace BankingPortal.Infrastructure.Persistence;

public class BankingDbContext : DbContext, IBankingDbContext
{
    public BankingDbContext(DbContextOptions<BankingDbContext> options) : base(options)
    {
    }

    protected BankingDbContext(DbContextOptions options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<CustomerProfile> CustomerProfiles => Set<CustomerProfile>();
    public DbSet<BankingProduct> BankingProducts => Set<BankingProduct>();
    public DbSet<ApplicationEntity> Applications => Set<ApplicationEntity>();
    public DbSet<KYCDocument> KYCDocuments => Set<KYCDocument>();
    public DbSet<Ticket> Tickets => Set<Ticket>();
    public DbSet<TicketMessage> TicketMessages => Set<TicketMessage>();
    public DbSet<TicketAIMetric> TicketAIMetrics => Set<TicketAIMetric>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(BankingDbContext).Assembly);
    }
}
