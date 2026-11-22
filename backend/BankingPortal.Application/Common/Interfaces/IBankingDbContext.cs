using BankingPortal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using ApplicationEntity = BankingPortal.Domain.Entities.Application;

namespace BankingPortal.Application.Common.Interfaces;

public interface IBankingDbContext
{
    DbSet<User> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<CustomerProfile> CustomerProfiles { get; }
    DbSet<BankingProduct> BankingProducts { get; }
    DbSet<ApplicationEntity> Applications { get; }
    DbSet<KYCDocument> KYCDocuments { get; }
    DbSet<Ticket> Tickets { get; }
    DbSet<TicketMessage> TicketMessages { get; }
    DbSet<TicketAIMetric> TicketAIMetrics { get; }
    DbSet<Notification> Notifications { get; }
    DbSet<AuditLog> AuditLogs { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
