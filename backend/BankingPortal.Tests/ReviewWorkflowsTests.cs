using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.DTOs.Applications;
using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Application.Services;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Xunit;
using ApplicationEntity = BankingPortal.Domain.Entities.Application;

namespace BankingPortal.Tests;

public class ReviewWorkflowsTests
{
    // ==========================================
    // 1. APPLICATION REVIEW TESTS
    // ==========================================

    [Fact]
    public async Task ReviewApplication_Approve_SucceedsAndUpdatesStatusAndDecisionTime()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var appService = new ApplicationService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();
        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-TEST",
            Name = "Wealth Growth Fund",
            MinimumDeposit = 10000m,
            Currency = "USD",
            IsActive = true
        };
        context.BankingProducts.Add(product);

        var application = new ApplicationEntity
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ProductId = product.Id,
            ApplicationNumber = "APP-2026-TEST01",
            RequestedAmount = 50000m,
            Status = ApplicationStatus.Submitted,
            SubmittedAt = DateTime.UtcNow.AddHours(-2)
        };
        context.Applications.Add(application);
        await context.SaveChangesAsync();

        var request = new ReviewApplicationRequest(ApplicationStatus.Approved, "Client meets investment suitability criteria.");
        var response = await appService.ReviewApplicationAsync(application.Id, agentId, UserRole.SupportAgent.ToString(), request);

        Assert.Equal(ApplicationStatus.Approved, response.Status);
        Assert.Equal("Client meets investment suitability criteria.", response.ReviewNotes);
        Assert.NotNull(response.DecisionAt);

        // Verify database persistence
        var dbApp = await context.Applications.FindAsync(application.Id);
        Assert.NotNull(dbApp);
        Assert.Equal(ApplicationStatus.Approved, dbApp.Status);
        Assert.Equal(agentId, dbApp.ReviewedByAgentId);
        Assert.NotNull(dbApp.DecisionAt);

        // Verify audit log
        var audit = await context.AuditLogs.FirstOrDefaultAsync(a => a.EntityId == application.Id.ToString() && a.Action == "Application_Approved");
        Assert.NotNull(audit);
        Assert.Equal(agentId, audit.UserId);
    }

    [Fact]
    public async Task ReviewApplication_Reject_RequiresReviewNotes()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var appService = new ApplicationService(context);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();
        var product = new BankingProduct
        {
            Id = Guid.NewGuid(),
            Code = "WM-TEST2",
            Name = "Wealth Growth Fund 2",
            MinimumDeposit = 10000m,
            Currency = "USD",
            IsActive = true
        };
        context.BankingProducts.Add(product);

        var application = new ApplicationEntity
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ProductId = product.Id,
            ApplicationNumber = "APP-2026-TEST02",
            RequestedAmount = 50000m,
            Status = ApplicationStatus.Submitted,
            SubmittedAt = DateTime.UtcNow
        };
        context.Applications.Add(application);
        await context.SaveChangesAsync();

        // Reject without notes should fail
        var invalidReq = new ReviewApplicationRequest(ApplicationStatus.Rejected, null);
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            appService.ReviewApplicationAsync(application.Id, agentId, UserRole.SupportAgent.ToString(), invalidReq));
        Assert.Contains("Review notes are required", ex.Message);

        // Reject with valid notes should succeed
        var validReq = new ReviewApplicationRequest(ApplicationStatus.Rejected, "Insufficient declared liquid assets.");
        var response = await appService.ReviewApplicationAsync(application.Id, agentId, UserRole.Admin.ToString(), validReq);

        Assert.Equal(ApplicationStatus.Rejected, response.Status);
        Assert.Equal("Insufficient declared liquid assets.", response.ReviewNotes);
    }

    [Fact]
    public async Task ReviewApplication_CustomerRole_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var appService = new ApplicationService(context);

        var customerId = Guid.NewGuid();
        var application = new ApplicationEntity
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            ProductId = Guid.NewGuid(),
            ApplicationNumber = "APP-2026-TEST03",
            RequestedAmount = 25000m,
            Status = ApplicationStatus.Submitted,
            SubmittedAt = DateTime.UtcNow
        };
        context.Applications.Add(application);
        await context.SaveChangesAsync();

        var req = new ReviewApplicationRequest(ApplicationStatus.Approved, "Self approval attempt");
        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            appService.ReviewApplicationAsync(application.Id, customerId, UserRole.Customer.ToString(), req));

        Assert.Contains("Only support agents and administrators can review applications", ex.Message);
    }

    [Fact]
    public async Task ReviewApplication_NonExistentId_ThrowsNotFoundException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var appService = new ApplicationService(context);

        var agentId = Guid.NewGuid();
        var req = new ReviewApplicationRequest(ApplicationStatus.Approved, "Notes");

        await Assert.ThrowsAsync<NotFoundException>(() =>
            appService.ReviewApplicationAsync(Guid.NewGuid(), agentId, UserRole.SupportAgent.ToString(), req));
    }

    // ==========================================
    // 2. KYC REVIEW TESTS
    // ==========================================

    [Fact]
    public async Task ReviewKycDocument_Verify_SucceedsAndAdvancesCustomerKycTier()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        // Customer Profile initialized with unverified tier
        var profile = new CustomerProfile
        {
            Id = Guid.NewGuid(),
            UserId = customerId,
            KycTier = "Tier0_Unverified",
            UpdatedAt = DateTime.UtcNow
        };
        context.CustomerProfiles.Add(profile);

        var document = new KYCDocument
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/doc.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 2048,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var request = new ReviewKycDocumentRequest(KycDocumentStatus.Verified, null);
        var response = await kycService.ReviewKycDocumentAsync(document.Id, agentId, UserRole.SupportAgent.ToString(), request);

        Assert.Equal(KycDocumentStatus.Verified, response.Status);
        Assert.NotNull(response.VerifiedAt);

        // Verify document persisted in DB
        var dbDoc = await context.KYCDocuments.FindAsync(document.Id);
        Assert.NotNull(dbDoc);
        Assert.Equal(KycDocumentStatus.Verified, dbDoc.Status);
        Assert.NotNull(dbDoc.VerifiedAt);

        // Verify customer profile upgraded to Tier1_BasicVerified
        var updatedProfile = await context.CustomerProfiles.FirstOrDefaultAsync(p => p.UserId == customerId);
        Assert.NotNull(updatedProfile);
        Assert.Equal("Tier1_BasicVerified", updatedProfile.KycTier);

        // Verify audit log
        var audit = await context.AuditLogs.FirstOrDefaultAsync(a => a.EntityId == document.Id.ToString() && a.Action == "KYC_Document_Verified");
        Assert.NotNull(audit);
        Assert.Equal(agentId, audit.UserId);
    }

    [Fact]
    public async Task ReviewKycDocument_Reject_RequiresRejectionReason()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var agentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            DocumentType = "DriversLicense",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/license.jpg",
            OriginalFileName = "license.jpg",
            ContentType = "image/jpeg",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        // Reject without reason must throw
        var invalidReq = new ReviewKycDocumentRequest(KycDocumentStatus.Rejected, null);
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            kycService.ReviewKycDocumentAsync(document.Id, agentId, UserRole.SupportAgent.ToString(), invalidReq));
        Assert.Contains("rejection reason is required", ex.Message);

        // Reject with valid reason must succeed
        var validReq = new ReviewKycDocumentRequest(KycDocumentStatus.Rejected, "Document image is blurred and illegible.");
        var response = await kycService.ReviewKycDocumentAsync(document.Id, agentId, UserRole.Admin.ToString(), validReq);

        Assert.Equal(KycDocumentStatus.Rejected, response.Status);
        Assert.Equal("Document image is blurred and illegible.", response.RejectionReason);
        Assert.Null(response.VerifiedAt);
    }

    [Fact]
    public async Task ReviewKycDocument_CustomerRole_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var document = new KYCDocument
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/doc.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var req = new ReviewKycDocumentRequest(KycDocumentStatus.Verified, null);
        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.ReviewKycDocumentAsync(document.Id, customerId, UserRole.Customer.ToString(), req));

        Assert.Contains("Only compliance support agents and administrators can review KYC documents", ex.Message);
    }

    [Fact]
    public async Task VerifiedKycDocument_CustomerCannotDelete()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var document = new KYCDocument
        {
            Id = Guid.NewGuid(),
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/doc.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.Verified, // Already verified!
            UploadedAt = DateTime.UtcNow,
            VerifiedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        // Customer trying to delete verified document must fail
        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.DeleteKycDocumentAsync(customerId, UserRole.Customer.ToString(), document.Id));

        Assert.Contains("Verified compliance documents cannot be deleted by customers", ex.Message);
        Assert.NotNull(await context.KYCDocuments.FindAsync(document.Id));
    }
}
