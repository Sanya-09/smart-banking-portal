using BankingPortal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using ApplicationEntity = BankingPortal.Domain.Entities.Application;

namespace BankingPortal.Infrastructure.Persistence.Configurations;

public class BankingProductConfiguration : IEntityTypeConfiguration<BankingProduct>
{
    public void Configure(EntityTypeBuilder<BankingProduct> builder)
    {
        builder.ToTable("BankingProducts");

        builder.HasKey(p => p.Id);

        builder.Property(p => p.Code)
            .IsRequired()
            .HasMaxLength(50);

        builder.HasIndex(p => p.Code)
            .IsUnique()
            .HasDatabaseName("IX_BankingProducts_Code");

        builder.Property(p => p.Name)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(p => p.Category)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(p => p.Description)
            .IsRequired()
            .HasMaxLength(1000);

        builder.Property(p => p.MinimumDeposit)
            .HasPrecision(18, 2);

        builder.Property(p => p.InterestRate)
            .HasPrecision(5, 2);

        builder.Property(p => p.Currency)
            .IsRequired()
            .HasMaxLength(10);
    }
}

public class ApplicationConfiguration : IEntityTypeConfiguration<ApplicationEntity>
{
    public void Configure(EntityTypeBuilder<ApplicationEntity> builder)
    {
        builder.ToTable("Applications");

        builder.HasKey(a => a.Id);

        builder.Property(a => a.ApplicationNumber)
            .IsRequired()
            .HasMaxLength(50);

        builder.HasIndex(a => a.ApplicationNumber)
            .IsUnique()
            .HasDatabaseName("IX_Applications_ApplicationNumber");

        builder.Property(a => a.RequestedAmount)
            .HasPrecision(18, 2);

        builder.Property(a => a.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        builder.Property(a => a.ReviewNotes)
            .HasMaxLength(1000);

        builder.HasIndex(a => new { a.CustomerId, a.Status })
            .HasDatabaseName("IX_Applications_CustomerId_Status");

        builder.HasIndex(a => new { a.Status, a.SubmittedAt })
            .HasDatabaseName("IX_Applications_Status_SubmittedAt");

        builder.HasOne(a => a.Customer)
            .WithMany(u => u.Applications)
            .HasForeignKey(a => a.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.Product)
            .WithMany(p => p.Applications)
            .HasForeignKey(a => a.ProductId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(a => a.ReviewedByAgent)
            .WithMany()
            .HasForeignKey(a => a.ReviewedByAgentId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class KYCDocumentConfiguration : IEntityTypeConfiguration<KYCDocument>
{
    public void Configure(EntityTypeBuilder<KYCDocument> builder)
    {
        builder.ToTable("KYC_Documents");

        builder.HasKey(d => d.Id);

        builder.Property(d => d.DocumentType)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(d => d.StorageProvider)
            .IsRequired()
            .HasMaxLength(50);

        builder.Property(d => d.StorageKey)
            .IsRequired()
            .HasMaxLength(500);

        builder.Property(d => d.OriginalFileName)
            .IsRequired()
            .HasMaxLength(255);

        builder.Property(d => d.ContentType)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(d => d.Status)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(50);

        builder.Property(d => d.RejectionReason)
            .HasMaxLength(500);

        builder.HasIndex(d => d.CustomerId)
            .HasDatabaseName("IX_KYCDocuments_CustomerId");

        builder.HasOne(d => d.Customer)
            .WithMany(u => u.KYCDocuments)
            .HasForeignKey(d => d.CustomerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(d => d.Application)
            .WithMany(a => a.KYCDocuments)
            .HasForeignKey(d => d.ApplicationId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
