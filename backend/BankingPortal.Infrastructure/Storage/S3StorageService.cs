using Amazon.S3;
using Amazon.S3.Model;
using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Infrastructure.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace BankingPortal.Infrastructure.Storage;

public class S3StorageService : IFileStorageService
{
    private readonly IAmazonS3 _s3Client;
    private readonly AwsSettings _settings;
    private readonly ILogger<S3StorageService> _logger;

    public S3StorageService(
        IAmazonS3 s3Client,
        IOptions<AwsSettings> settings,
        ILogger<S3StorageService> logger)
    {
        _s3Client = s3Client;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<string> UploadFileAsync(Stream fileStream, string key, string contentType, CancellationToken ct = default)
    {
        try
        {
            if (fileStream.CanSeek)
            {
                fileStream.Position = 0;
            }

            var isCustomEndpoint = !string.IsNullOrWhiteSpace(_settings.ServiceUrl);
            var putRequest = new PutObjectRequest
            {
                BucketName = _settings.BucketName,
                Key = key,
                InputStream = fileStream,
                ContentType = contentType
            };

            if (isCustomEndpoint)
            {
                // S3-compatible providers (e.g., Backblaze B2) do not support AWS chunked payload trailers
                // and manage encryption at rest natively at the bucket level.
                putRequest.DisablePayloadSigning = true;
                putRequest.DisableDefaultChecksumValidation = true;
            }
            else
            {
                putRequest.ServerSideEncryptionMethod = ServerSideEncryptionMethod.AES256;
            }

            _logger.LogInformation("Uploading KYC document to S3 bucket {Bucket} with key {Key}...", _settings.BucketName, key);
            await _s3Client.PutObjectAsync(putRequest, ct);
            return key;
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogError(ex, "AWS S3 error while uploading object {Key} to bucket {Bucket}: {Message}", key, _settings.BucketName, ex.Message);
            throw new StorageException($"AWS S3 storage failure while uploading document: {ex.Message}", ex);
        }
        catch (Exception ex) when (ex is not StorageException)
        {
            _logger.LogError(ex, "Unexpected error uploading object {Key} to bucket {Bucket}: {Message}", key, _settings.BucketName, ex.Message);
            throw new StorageException($"Unexpected storage failure: {ex.Message}", ex);
        }
    }

    public async Task<Stream> DownloadFileAsync(string key, CancellationToken ct = default)
    {
        try
        {
            var getRequest = new GetObjectRequest
            {
                BucketName = _settings.BucketName,
                Key = key
            };

            var response = await _s3Client.GetObjectAsync(getRequest, ct);
            return response.ResponseStream;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            _logger.LogWarning("S3 object not found: {Key} in bucket {Bucket}", key, _settings.BucketName);
            throw new NotFoundException("Document object", key);
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogError(ex, "AWS S3 error retrieving object {Key} from bucket {Bucket}: {Message}", key, _settings.BucketName, ex.Message);
            throw new StorageException($"AWS S3 storage failure while downloading document: {ex.Message}", ex);
        }
    }

    public string GeneratePreSignedUploadUrl(string key, string contentType, TimeSpan expiry)
    {
        try
        {
            var request = new GetPreSignedUrlRequest
            {
                BucketName = _settings.BucketName,
                Key = key,
                Verb = HttpVerb.PUT,
                Expires = DateTime.UtcNow.Add(expiry),
                ContentType = contentType
            };

            if (string.IsNullOrWhiteSpace(_settings.ServiceUrl))
            {
                request.ServerSideEncryptionMethod = ServerSideEncryptionMethod.AES256;
            }

            return _s3Client.GetPreSignedURL(request);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating pre-signed upload URL for object {Key}: {Message}", key, ex.Message);
            throw new StorageException($"Failed to generate pre-signed upload URL: {ex.Message}", ex);
        }
    }

    public string GeneratePreSignedDownloadUrl(string key, string originalFileName, TimeSpan expiry)
    {
        try
        {
            var safeFileName = Uri.EscapeDataString(Path.GetFileName(originalFileName));
            var request = new GetPreSignedUrlRequest
            {
                BucketName = _settings.BucketName,
                Key = key,
                Verb = HttpVerb.GET,
                Expires = DateTime.UtcNow.Add(expiry),
                ResponseHeaderOverrides = new ResponseHeaderOverrides
                {
                    ContentDisposition = $"attachment; filename=\"{safeFileName}\""
                }
            };

            return _s3Client.GetPreSignedURL(request);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error generating pre-signed download URL for object {Key}: {Message}", key, ex.Message);
            throw new StorageException($"Failed to generate pre-signed download URL: {ex.Message}", ex);
        }
    }

    public async Task<bool> DeleteFileAsync(string key, CancellationToken ct = default)
    {
        try
        {
            var deleteRequest = new DeleteObjectRequest
            {
                BucketName = _settings.BucketName,
                Key = key
            };

            _logger.LogInformation("Deleting KYC document from S3 bucket {Bucket} with key {Key}...", _settings.BucketName, key);
            await _s3Client.DeleteObjectAsync(deleteRequest, ct);
            return true;
        }
        catch (AmazonS3Exception ex)
        {
            _logger.LogError(ex, "AWS S3 error deleting object {Key} from bucket {Bucket}: {Message}", key, _settings.BucketName, ex.Message);
            throw new StorageException($"AWS S3 storage failure while deleting document: {ex.Message}", ex);
        }
    }

    public async Task<bool> FileExistsAsync(string key, CancellationToken ct = default)
    {
        try
        {
            await _s3Client.GetObjectMetadataAsync(_settings.BucketName, key, ct);
            return true;
        }
        catch (AmazonS3Exception ex) when (ex.StatusCode == System.Net.HttpStatusCode.NotFound)
        {
            return false;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to verify existence of object {Key} in bucket {Bucket}: {Message}", key, _settings.BucketName, ex.Message);
            return false;
        }
    }
}
