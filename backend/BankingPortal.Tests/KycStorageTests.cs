using System.Reflection;
using System.Text;
using Amazon.S3;
using Amazon.S3.Model;
using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.Common.Security;
using BankingPortal.Application.DTOs.KYC;
using BankingPortal.Application.Services;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using BankingPortal.Infrastructure;
using BankingPortal.Infrastructure.Configuration;
using BankingPortal.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace BankingPortal.Tests;

public class TestFileStorageService : IFileStorageService
{
    public Dictionary<string, byte[]> UploadedFiles { get; } = new();
    public bool ShouldFailUpload { get; set; } = false;
    public string BucketName { get; set; } = "smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an";

    public Task<string> UploadFileAsync(Stream fileStream, string s3Key, string contentType, CancellationToken ct = default)
    {
        if (ShouldFailUpload)
        {
            throw new StorageException("Simulated S3 network failure during PutObjectAsync.");
        }

        using var ms = new MemoryStream();
        fileStream.CopyTo(ms);
        UploadedFiles[s3Key] = ms.ToArray();
        return Task.FromResult(s3Key);
    }

    public Task<Stream> DownloadFileAsync(string s3Key, CancellationToken ct = default)
    {
        if (!UploadedFiles.TryGetValue(s3Key, out var bytes))
        {
            throw new StorageException($"Object {s3Key} not found in test bucket.");
        }

        return Task.FromResult<Stream>(new MemoryStream(bytes));
    }

    public string GeneratePreSignedUploadUrl(string s3Key, string contentType, TimeSpan expiry)
    {
        return $"https://{BucketName}.s3.ap-southeast-2.amazonaws.com/{s3Key}?X-Amz-Expires={(int)expiry.TotalSeconds}&upload=presigned";
    }

    public string GeneratePreSignedDownloadUrl(string s3Key, string originalFileName, TimeSpan expiry)
    {
        var encodedFileName = Uri.EscapeDataString(originalFileName);
        return $"https://{BucketName}.s3.ap-southeast-2.amazonaws.com/{s3Key}?response-content-disposition=attachment%3B%20filename%3D{encodedFileName}&X-Amz-Expires={(int)expiry.TotalSeconds}";
    }

    public Task<bool> DeleteFileAsync(string s3Key, CancellationToken ct = default)
    {
        var removed = UploadedFiles.Remove(s3Key);
        return Task.FromResult(removed);
    }

    public Task<bool> FileExistsAsync(string s3Key, CancellationToken ct = default)
    {
        return Task.FromResult(UploadedFiles.ContainsKey(s3Key));
    }
}

public class KycStorageTests
{
    private static byte[] CreateValidPdfBytes()
    {
        // Magic bytes: %PDF- (0x25, 0x50, 0x44, 0x46, 0x2D)
        return Encoding.ASCII.GetBytes("%PDF-1.4\n1 0 obj\n<< /Title (Test Document) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF");
    }

    private static byte[] CreateValidJpegBytes()
    {
        // Magic bytes: FF D8 FF E0
        return new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01 };
    }

    private static byte[] CreateValidPngBytes()
    {
        // Magic bytes: 89 50 4E 47 0D 0A 1A 0A
        return new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52 };
    }

    [Fact]
    public void ValidateFile_ValidPdf_PassesValidation()
    {
        var pdfBytes = CreateValidPdfBytes();
        using var stream = new MemoryStream(pdfBytes);

        // Validation should not throw
        KycFileValidator.ValidateFileMetadata("passport.pdf", "application/pdf", pdfBytes.Length);
        KycFileValidator.ValidateFileContent(stream, "passport.pdf");

        // Verify stream position is reset
        Assert.Equal(0, stream.Position);
    }

    [Fact]
    public void ValidateFile_ValidJpeg_PassesValidation()
    {
        var jpegBytes = CreateValidJpegBytes();
        using var stream = new MemoryStream(jpegBytes);

        KycFileValidator.ValidateFileMetadata("drivers_license.jpg", "image/jpeg", jpegBytes.Length);
        KycFileValidator.ValidateFileContent(stream, "drivers_license.jpg");

        Assert.Equal(0, stream.Position);
    }

    [Fact]
    public void ValidateFile_ValidPng_PassesValidation()
    {
        var pngBytes = CreateValidPngBytes();
        using var stream = new MemoryStream(pngBytes);

        KycFileValidator.ValidateFileMetadata("id_card.png", "image/png", pngBytes.Length);
        KycFileValidator.ValidateFileContent(stream, "id_card.png");

        Assert.Equal(0, stream.Position);
    }

    [Fact]
    public void ValidateFile_Exceeding10MB_ThrowsValidationException()
    {
        long oversized = (10 * 1024 * 1024) + 1; // 10MB + 1 byte
        var ex = Assert.Throws<ValidationException>(() =>
            KycFileValidator.ValidateFileMetadata("large_file.pdf", "application/pdf", oversized));

        Assert.Contains("exceeds the maximum allowed limit", ex.Message);
    }

    [Theory]
    [InlineData("malware.exe", "application/octet-stream")]
    [InlineData("script.sh", "application/x-sh")]
    [InlineData("exploit.html", "text/html")]
    [InlineData("payload.js", "application/javascript")]
    [InlineData("archive.zip", "application/zip")]
    [InlineData("doc.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document")]
    public void ValidateFile_DisallowedExtension_ThrowsValidationException(string filename, string contentType)
    {
        var ex = Assert.Throws<ValidationException>(() =>
            KycFileValidator.ValidateFileMetadata(filename, contentType, 1024));

        Assert.Contains("Unsupported file extension", ex.Message);
    }

    [Fact]
    public void ValidateFile_SpoofedMagicBytes_ThrowsValidationException()
    {
        // File named .pdf, but contains Windows EXE header MZ (0x4D, 0x5A)
        var fakePdfBytes = Encoding.ASCII.GetBytes("MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00");
        using var stream = new MemoryStream(fakePdfBytes);

        var ex = Assert.Throws<ValidationException>(() =>
            KycFileValidator.ValidateFileContent(stream, "malware.pdf"));

        Assert.Contains("binary signature", ex.Message);
    }

    [Fact]
    public void GenerateSecureS3Key_ProducesUnguessableStructuredPath()
    {
        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();
        var originalFileName = "my_passport_scan.pdf";

        var key = KycFileValidator.GenerateSecureS3Key(customerId, documentId, originalFileName);

        Assert.StartsWith($"kyc/{customerId:D}/{documentId:N}_", key);
        Assert.EndsWith(".pdf", key);
        Assert.DoesNotContain("..", key);
        Assert.DoesNotContain("my_passport_scan", key); // Original client name should not be used as S3 object identifier
    }

    [Fact]
    public async Task UploadKycDocumentAsync_ValidFile_SavesToS3AndDatabase()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var pdfBytes = CreateValidPdfBytes();
        using var stream = new MemoryStream(pdfBytes);

        var response = await kycService.UploadKycDocumentAsync(
            customerId,
            stream,
            "passport.pdf",
            "application/pdf",
            pdfBytes.Length,
            "Passport",
            null
        );

        Assert.NotNull(response);
        Assert.Equal(customerId, response.CustomerId);
        Assert.Equal("Passport", response.DocumentType);
        Assert.Equal("AWS_S3", response.StorageProvider);
        Assert.Equal("passport.pdf", response.OriginalFileName);
        Assert.Equal(KycDocumentStatus.PendingVerification, response.Status);

        // Verify storage received the file
        var savedDoc = await context.KYCDocuments.FindAsync(response.Id);
        Assert.NotNull(savedDoc);
        Assert.True(storage.UploadedFiles.ContainsKey(savedDoc.StorageKey));
        Assert.Equal(pdfBytes, storage.UploadedFiles[savedDoc.StorageKey]);

        // Verify audit log
        var audit = await context.AuditLogs.FirstOrDefaultAsync(a => a.EntityId == response.Id.ToString());
        Assert.NotNull(audit);
        Assert.Equal("KYC_Document_Uploaded", audit.Action);
    }

    [Fact]
    public async Task UploadKycDocumentAsync_StorageFailure_ThrowsStorageExceptionAndNoDbRecord()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService { ShouldFailUpload = true };
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var pdfBytes = CreateValidPdfBytes();
        using var stream = new MemoryStream(pdfBytes);

        await Assert.ThrowsAsync<StorageException>(() =>
            kycService.UploadKycDocumentAsync(
                customerId,
                stream,
                "passport.pdf",
                "application/pdf",
                pdfBytes.Length,
                "Passport",
                null
            ));

        // Ensure no orphaned database records were committed
        Assert.Empty(context.KYCDocuments);
    }

    [Fact]
    public async Task UploadKycDocumentAsync_ForeignApplicationId_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var ownerId = Guid.NewGuid();
        var foreignCustomerId = Guid.NewGuid();

        // Create an application owned by ownerId
        var application = new BankingPortal.Domain.Entities.Application
        {
            Id = Guid.NewGuid(),
            CustomerId = ownerId,
            ProductId = Guid.NewGuid(),
            ApplicationNumber = "APP-TEST-001",
            Status = ApplicationStatus.Submitted,
            RequestedAmount = 50000m,
            SubmittedAt = DateTime.UtcNow
        };
        context.Applications.Add(application);
        await context.SaveChangesAsync();

        var pdfBytes = CreateValidPdfBytes();
        using var stream = new MemoryStream(pdfBytes);

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.UploadKycDocumentAsync(
                foreignCustomerId,
                stream,
                "tax_return.pdf",
                "application/pdf",
                pdfBytes.Length,
                "TaxReturn",
                application.Id
            ));

        Assert.Contains("Cannot attach KYC document to an application that does not belong to you", ex.Message);
    }

    [Fact]
    public async Task GetPresignedUploadUrlAsync_ValidRequest_CreatesRecordAndReturnsUrl()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var request = new PresignedUploadUrlRequest(
            null,
            "DriversLicense",
            "license.png",
            "image/png",
            1024 * 500
        );

        var response = await kycService.GetPresignedUploadUrlAsync(customerId, request);

        Assert.NotNull(response);
        Assert.Contains("smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an", response.UploadUrl);
        Assert.StartsWith($"kyc/{customerId}/", response.ObjectKey);
        Assert.Equal(15, response.ExpiresInMinutes);
        Assert.Equal("PUT", response.HttpMethod);

        var dbDoc = await context.KYCDocuments.FindAsync(response.DocumentId);
        Assert.NotNull(dbDoc);
        Assert.Equal("DriversLicense", dbDoc.DocumentType);
        Assert.Equal(KycDocumentStatus.PendingVerification, dbDoc.Status);
    }

    [Fact]
    public async Task ConfirmKycUploadAsync_WhenFileExistsInS3_Succeeds()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();
        var s3Key = $"kyc/{customerId}/{documentId}_test.pdf";

        // Stage file in mock S3
        storage.UploadedFiles[s3Key] = CreateValidPdfBytes();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var response = await kycService.ConfirmKycUploadAsync(customerId, documentId);

        Assert.NotNull(response);
        Assert.Equal(documentId, response.Id);
    }

    [Fact]
    public async Task ConfirmKycUploadAsync_WhenFileMissingInS3_ThrowsValidationException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService(); // Storage is empty
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/{documentId}_missing.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            kycService.ConfirmKycUploadAsync(customerId, documentId));

        Assert.Contains("Uploaded file was not found in S3 storage", ex.Message);
    }

    [Fact]
    public async Task ConfirmKycUploadAsync_OtherCustomerDocument_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var ownerId = Guid.NewGuid();
        var attackerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = ownerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{ownerId}/{documentId}_owner.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.ConfirmKycUploadAsync(attackerId, documentId));

        Assert.Contains("Cannot confirm an upload for a document that does not belong to you", ex.Message);
    }

    [Fact]
    public async Task GetPresignedDownloadUrlAsync_CustomerOwnDocument_ReturnsDownloadUrl()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();
        var s3Key = $"kyc/{customerId}/{documentId}_doc.pdf";

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
            OriginalFileName = "my_passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 2048,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var response = await kycService.GetPresignedDownloadUrlAsync(customerId, UserRole.Customer.ToString(), documentId);

        Assert.NotNull(response);
        Assert.Equal(documentId, response.DocumentId);
        Assert.Equal("my_passport.pdf", response.OriginalFileName);
        Assert.Contains("response-content-disposition=attachment", response.DownloadUrl);
        Assert.Equal(15, response.ExpiresInMinutes);
    }

    [Fact]
    public async Task GetPresignedDownloadUrlAsync_CustomerOtherDocument_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var ownerId = Guid.NewGuid();
        var otherCustomerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = ownerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{ownerId}/{documentId}_doc.pdf",
            OriginalFileName = "owner_passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 2048,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.GetPresignedDownloadUrlAsync(otherCustomerId, UserRole.Customer.ToString(), documentId));

        Assert.Contains("You do not have permission to view or download this document", ex.Message);
    }

    [Theory]
    [InlineData("SupportAgent")]
    [InlineData("Admin")]
    public async Task GetPresignedDownloadUrlAsync_StaffRoles_CanAccessCustomerDocument(string role)
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var staffUserId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/{documentId}_doc.pdf",
            OriginalFileName = "customer_passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 2048,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var response = await kycService.GetPresignedDownloadUrlAsync(staffUserId, role, documentId);

        Assert.NotNull(response);
        Assert.Equal(documentId, response.DocumentId);
    }

    [Fact]
    public async Task DeleteKycDocumentAsync_CustomerUnverifiedDocument_DeletesFromS3AndDatabase()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();
        var s3Key = $"kyc/{customerId}/{documentId}_doc.pdf";

        // Stage file in mock S3
        storage.UploadedFiles[s3Key] = CreateValidPdfBytes();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "UtilityBill",
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
            OriginalFileName = "bill.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        await kycService.DeleteKycDocumentAsync(customerId, UserRole.Customer.ToString(), documentId);

        // Verify document removed from DB and S3
        Assert.Null(await context.KYCDocuments.FindAsync(documentId));
        Assert.False(storage.UploadedFiles.ContainsKey(s3Key));

        // Verify audit log
        var audit = await context.AuditLogs.FirstOrDefaultAsync(a => a.EntityId == documentId.ToString() && a.Action == "KYC_Document_Deleted");
        Assert.NotNull(audit);
    }

    [Fact]
    public async Task DeleteKycDocumentAsync_CustomerVerifiedDocument_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/{documentId}_doc.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.Verified, // Already verified!
            UploadedAt = DateTime.UtcNow,
            VerifiedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.DeleteKycDocumentAsync(customerId, UserRole.Customer.ToString(), documentId));

        Assert.Contains("Verified compliance documents cannot be deleted by customers", ex.Message);
        Assert.NotNull(await context.KYCDocuments.FindAsync(documentId));
    }

    [Fact]
    public async Task DeleteKycDocumentAsync_SupportAgentRole_ThrowsForbiddenException()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var agentUserId = Guid.NewGuid();
        var documentId = Guid.NewGuid();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = $"kyc/{customerId}/{documentId}_doc.pdf",
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.PendingVerification,
            UploadedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<ForbiddenException>(() =>
            kycService.DeleteKycDocumentAsync(agentUserId, UserRole.SupportAgent.ToString(), documentId));

        Assert.Contains("Support agents cannot permanently delete customer compliance documents", ex.Message);
        Assert.NotNull(await context.KYCDocuments.FindAsync(documentId));
    }

    [Fact]
    public async Task DeleteKycDocumentAsync_AdminRole_CanDeleteVerifiedDocument()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customerId = Guid.NewGuid();
        var adminUserId = Guid.NewGuid();
        var documentId = Guid.NewGuid();
        var s3Key = $"kyc/{customerId}/{documentId}_doc.pdf";

        storage.UploadedFiles[s3Key] = CreateValidPdfBytes();

        var document = new KYCDocument
        {
            Id = documentId,
            CustomerId = customerId,
            DocumentType = "Passport",
            StorageProvider = "AWS_S3",
            StorageKey = s3Key,
            OriginalFileName = "passport.pdf",
            ContentType = "application/pdf",
            FileSizeBytes = 1024,
            Status = KycDocumentStatus.Verified,
            UploadedAt = DateTime.UtcNow,
            VerifiedAt = DateTime.UtcNow
        };
        context.KYCDocuments.Add(document);
        await context.SaveChangesAsync();

        await kycService.DeleteKycDocumentAsync(adminUserId, UserRole.Admin.ToString(), documentId);

        Assert.Null(await context.KYCDocuments.FindAsync(documentId));
        Assert.False(storage.UploadedFiles.ContainsKey(s3Key));
    }

    [Fact]
    public async Task GetKycDocumentsAsync_EnforcesTenantIsolation()
    {
        var dbName = Guid.NewGuid().ToString();
        using var context = TestDbContextFactory.Create(dbName);
        var storage = new TestFileStorageService();
        var kycService = new KycService(context, storage);

        var customer1 = Guid.NewGuid();
        var customer2 = Guid.NewGuid();
        var agent = Guid.NewGuid();

        context.KYCDocuments.AddRange(
            new KYCDocument
            {
                Id = Guid.NewGuid(),
                CustomerId = customer1,
                DocumentType = "Passport",
                StorageProvider = "AWS_S3",
                StorageKey = "kyc/c1/doc1.pdf",
                OriginalFileName = "c1_passport.pdf",
                ContentType = "application/pdf",
                FileSizeBytes = 1024,
                Status = KycDocumentStatus.PendingVerification,
                UploadedAt = DateTime.UtcNow.AddHours(-1)
            },
            new KYCDocument
            {
                Id = Guid.NewGuid(),
                CustomerId = customer2,
                DocumentType = "DriversLicense",
                StorageProvider = "AWS_S3",
                StorageKey = "kyc/c2/doc2.pdf",
                OriginalFileName = "c2_license.pdf",
                ContentType = "application/pdf",
                FileSizeBytes = 2048,
                Status = KycDocumentStatus.Verified,
                UploadedAt = DateTime.UtcNow
            }
        );
        await context.SaveChangesAsync();

        // Customer 1 sees only customer 1's documents
        var c1Docs = await kycService.GetKycDocumentsAsync(customer1, UserRole.Customer.ToString());
        Assert.Single(c1Docs);
        Assert.Equal("c1_passport.pdf", c1Docs[0].OriginalFileName);

        // Customer 2 sees only customer 2's documents
        var c2Docs = await kycService.GetKycDocumentsAsync(customer2, UserRole.Customer.ToString());
        Assert.Single(c2Docs);
        Assert.Equal("c2_license.pdf", c2Docs[0].OriginalFileName);

        // Support Agent sees both
        var agentDocs = await kycService.GetKycDocumentsAsync(agent, UserRole.SupportAgent.ToString());
        Assert.Equal(2, agentDocs.Count);
    }

    [Fact]
    public async Task S3StorageService_DefaultAwsSettings_PreservesAes256Encryption()
    {
        var proxy = DispatchProxy.Create<IAmazonS3, RecordingS3Proxy>();
        var recorder = (RecordingS3Proxy)(object)proxy;
        var settings = Options.Create(new AwsSettings
        {
            Region = "ap-southeast-2",
            BucketName = "smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an",
            ServiceUrl = null
        });

        var storage = new S3StorageService(proxy, settings, NullLogger<S3StorageService>.Instance);
        using var stream = new MemoryStream(CreateValidPdfBytes());

        await storage.UploadFileAsync(stream, "kyc/test/doc.pdf", "application/pdf");
        var uploadUrl = storage.GeneratePreSignedUploadUrl("kyc/test/doc.pdf", "application/pdf", TimeSpan.FromMinutes(15));

        Assert.NotNull(recorder.LastPutRequest);
        Assert.Equal(ServerSideEncryptionMethod.AES256, recorder.LastPutRequest!.ServerSideEncryptionMethod);
        Assert.NotEqual(true, recorder.LastPutRequest.DisablePayloadSigning);
        Assert.NotNull(recorder.LastPresignedRequest);
        Assert.Equal(ServerSideEncryptionMethod.AES256, recorder.LastPresignedRequest!.ServerSideEncryptionMethod);
        Assert.Contains("mock-presigned", uploadUrl);
    }

    [Fact]
    public async Task S3StorageService_CustomServiceUrl_ConfiguresBackblazeCompatibleRequests()
    {
        var proxy = DispatchProxy.Create<IAmazonS3, RecordingS3Proxy>();
        var recorder = (RecordingS3Proxy)(object)proxy;
        var settings = Options.Create(new AwsSettings
        {
            Region = "us-west-004",
            BucketName = "smart-banking-demo-kyc",
            ServiceUrl = "https://s3.us-west-004.backblazeb2.com",
            ForcePathStyle = true
        });

        var storage = new S3StorageService(proxy, settings, NullLogger<S3StorageService>.Instance);
        using var stream = new MemoryStream(CreateValidPdfBytes());

        await storage.UploadFileAsync(stream, "kyc/test/doc.pdf", "application/pdf");
        storage.GeneratePreSignedUploadUrl("kyc/test/doc.pdf", "application/pdf", TimeSpan.FromMinutes(15));

        Assert.NotNull(recorder.LastPutRequest);
        Assert.Null(recorder.LastPutRequest!.ServerSideEncryptionMethod);
        Assert.True(recorder.LastPutRequest.DisablePayloadSigning);
        Assert.True(recorder.LastPutRequest.DisableDefaultChecksumValidation);
        Assert.NotNull(recorder.LastPresignedRequest);
        Assert.Null(recorder.LastPresignedRequest!.ServerSideEncryptionMethod);
    }

    [Fact]
    public async Task UploadKycDocumentAsync_ExceedingCustomerDocumentQuota_ThrowsValidationException()
    {
        using var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var storage = new TestFileStorageService();
        var quotaOptions = Options.Create(new KycQuotaSettings
        {
            MaxDocumentsPerCustomer = 2,
            MaxGlobalStorageBytes = 500L * 1024L * 1024L
        });
        var kycService = new KycService(context, storage, quotaOptions);
        var customerId = Guid.NewGuid();
        var pdfBytes = CreateValidPdfBytes();

        using (var s1 = new MemoryStream(pdfBytes))
            await kycService.UploadKycDocumentAsync(customerId, s1, "doc1.pdf", "application/pdf", pdfBytes.Length, "Passport", null);
        using (var s2 = new MemoryStream(pdfBytes))
            await kycService.UploadKycDocumentAsync(customerId, s2, "doc2.pdf", "application/pdf", pdfBytes.Length, "ProofOfAddress", null);

        using var s3 = new MemoryStream(pdfBytes);
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            kycService.UploadKycDocumentAsync(customerId, s3, "doc3.pdf", "application/pdf", pdfBytes.Length, "TaxReturnForm", null));

        Assert.Contains("Maximum KYC document quota", ex.Message);
    }

    [Fact]
    public async Task UploadKycDocumentAsync_ExceedingGlobalStorageQuota_ThrowsValidationException()
    {
        using var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var storage = new TestFileStorageService();
        var pdfBytes = CreateValidPdfBytes();
        var quotaOptions = Options.Create(new KycQuotaSettings
        {
            MaxDocumentsPerCustomer = 10,
            MaxGlobalStorageBytes = pdfBytes.Length // Only room for 1 document globally
        });
        var kycService = new KycService(context, storage, quotaOptions);

        using (var s1 = new MemoryStream(pdfBytes))
            await kycService.UploadKycDocumentAsync(Guid.NewGuid(), s1, "doc1.pdf", "application/pdf", pdfBytes.Length, "Passport", null);

        using var s2 = new MemoryStream(pdfBytes);
        var ex = await Assert.ThrowsAsync<ValidationException>(() =>
            kycService.UploadKycDocumentAsync(Guid.NewGuid(), s2, "doc2.pdf", "application/pdf", pdfBytes.Length, "Passport", null));

        Assert.Contains("Global KYC storage capacity safeguard", ex.Message);
    }

    [Fact]
    public void AddInfrastructure_CustomServiceUrl_ConfiguresAmazonS3ClientWithForcePathStyle()
    {
        var prevKey = Environment.GetEnvironmentVariable("AWS_ACCESS_KEY_ID");
        var prevSecret = Environment.GetEnvironmentVariable("AWS_SECRET_ACCESS_KEY");
        if (string.IsNullOrEmpty(prevKey))
            Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", "test-access-key");
        if (string.IsNullOrEmpty(prevSecret))
            Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", "test-secret-key");

        try
        {
            var config = new ConfigurationBuilder()
                .AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["AWS:Region"] = "us-west-004",
                    ["AWS:BucketName"] = "smart-banking-demo-kyc",
                    ["AWS:ServiceUrl"] = "https://s3.us-west-004.backblazeb2.com",
                    ["AWS:ForcePathStyle"] = "true"
                })
                .Build();

            var services = new ServiceCollection();
            services.AddInfrastructure(config);
            using var provider = services.BuildServiceProvider();

            var s3Client = provider.GetRequiredService<IAmazonS3>();
            var s3Config = Assert.IsType<AmazonS3Config>(s3Client.Config);
            Assert.Equal("https://s3.us-west-004.backblazeb2.com/", s3Config.ServiceURL);
            Assert.True(s3Config.ForcePathStyle);
            Assert.Equal("us-west-004", s3Config.AuthenticationRegion);
        }
        finally
        {
            Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", prevKey);
            Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", prevSecret);
        }
    }

    private class RecordingS3Proxy : DispatchProxy
    {
        public PutObjectRequest? LastPutRequest { get; private set; }
        public GetPreSignedUrlRequest? LastPresignedRequest { get; private set; }

        protected override object? Invoke(MethodInfo? targetMethod, object?[]? args)
        {
            if (targetMethod?.Name == nameof(IAmazonS3.PutObjectAsync) && args is { Length: > 0 } && args[0] is PutObjectRequest putReq)
            {
                LastPutRequest = putReq;
                return Task.FromResult(new PutObjectResponse());
            }

            if (targetMethod?.Name == nameof(IAmazonS3.GetPreSignedURL) && args is { Length: > 0 } && args[0] is GetPreSignedUrlRequest preReq)
            {
                LastPresignedRequest = preReq;
                return $"https://mock-presigned/{preReq.BucketName}/{preReq.Key}";
            }

            return null;
        }
    }
}
