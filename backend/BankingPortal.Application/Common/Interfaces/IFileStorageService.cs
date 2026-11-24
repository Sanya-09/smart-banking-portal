namespace BankingPortal.Application.Common.Interfaces;

public interface IFileStorageService
{
    Task<string> UploadFileAsync(Stream fileStream, string key, string contentType, CancellationToken ct = default);
    Task<Stream> DownloadFileAsync(string key, CancellationToken ct = default);
    string GeneratePreSignedUploadUrl(string key, string contentType, TimeSpan expiry);
    string GeneratePreSignedDownloadUrl(string key, string originalFileName, TimeSpan expiry);
    Task<bool> DeleteFileAsync(string key, CancellationToken ct = default);
    Task<bool> FileExistsAsync(string key, CancellationToken ct = default);
}
