using BankingPortal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BankingPortal.Infrastructure.Persistence.Configurations;

public class TicketConfiguration : IEntityTypeConfiguration<Ticket>
{
    public void Configure(EntityTypeBuilder<Ticket> builder)
    {
        builder.ToTable("Tickets");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.TicketNumber)
            .IsRequired()
            .HasMaxLength(50);

        builder.HasIndex(t => t.TicketNumber)
            .IsUnique()
            .HasDatabaseName("IX_Tickets_TicketNumber");

        builder.Property(t => t.Subject)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(t => t.Category)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(t => t.Priority)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        builder.Property(t => t.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        builder.HasIndex(t => new { t.CustomerId, t.Status })
            .HasDatabaseName("IX_Tickets_CustomerId_Status");

        builder.HasIndex(t => new { t.Status, t.Priority, t.CreatedAt })
            .HasDatabaseName("IX_Tickets_Status_Priority_CreatedAt");

        builder.HasOne(t => t.Customer)
            .WithMany(u => u.Tickets)
            .HasForeignKey(t => t.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(t => t.AssignedAgent)
            .WithMany()
            .HasForeignKey(t => t.AssignedAgentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(t => t.AIMetric)
            .WithOne(m => m.Ticket)
            .HasForeignKey<TicketAIMetric>(m => m.TicketId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class TicketMessageConfiguration : IEntityTypeConfiguration<TicketMessage>
{
    public void Configure(EntityTypeBuilder<TicketMessage> builder)
    {
        builder.ToTable("TicketMessages");

        builder.HasKey(m => m.Id);

        builder.Property(m => m.SenderRole)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(m => m.MessageText)
            .IsRequired();

        builder.HasIndex(m => new { m.TicketId, m.SentAt })
            .HasDatabaseName("IX_TicketMessages_TicketId_SentAt");

        builder.HasOne(m => m.Ticket)
            .WithMany(t => t.Messages)
            .HasForeignKey(m => m.TicketId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(m => m.Sender)
            .WithMany(u => u.SentMessages)
            .HasForeignKey(m => m.SenderId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class TicketAIMetricConfiguration : IEntityTypeConfiguration<TicketAIMetric>
{
    public void Configure(EntityTypeBuilder<TicketAIMetric> builder)
    {
        builder.ToTable("Ticket_AI_Metrics");

        builder.HasKey(m => m.Id);

        builder.Property(m => m.SummaryText)
            .HasMaxLength(2000);

        builder.Property(m => m.SentimentLabel)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(m => m.SentimentScore)
            .HasPrecision(4, 3);

        builder.Property(m => m.RecommendedAction)
            .HasMaxLength(1000);

        builder.Property(m => m.ModelVersion)
            .IsRequired()
            .HasMaxLength(100);

        builder.HasIndex(m => m.TicketId)
            .IsUnique()
            .HasDatabaseName("IX_TicketAIMetrics_TicketId");
    }
}

public class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("Notifications");

        builder.HasKey(n => n.Id);

        builder.Property(n => n.Title)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(n => n.Message)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(n => n.Type)
            .IsRequired()
            .HasMaxLength(50);

        builder.HasIndex(n => new { n.UserId, n.IsRead })
            .HasDatabaseName("IX_Notifications_UserId_IsRead");

        builder.HasOne(n => n.User)
            .WithMany(u => u.Notifications)
            .HasForeignKey(n => n.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("AuditLogs");

        builder.HasKey(a => a.Id);

        builder.Property(a => a.Action)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(a => a.EntityName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(a => a.EntityId)
            .HasMaxLength(100);

        builder.Property(a => a.IpAddress)
            .HasMaxLength(50);

        builder.HasIndex(a => new { a.UserId, a.Timestamp })
            .HasDatabaseName("IX_AuditLogs_UserId_Timestamp");

        builder.HasOne(a => a.User)
            .WithMany(u => u.AuditLogs)
            .HasForeignKey(a => a.UserId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
