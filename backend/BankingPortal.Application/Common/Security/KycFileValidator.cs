using BankingPortal.Application.Common.Exceptions;

namespace BankingPortal.Application.Common.Security;

public static class KycFileValidator
{
    public const long DefaultMaxFileSizeBytes = 10 * 1024 * 1024; // 10MB

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf",
        ".jpg",
        ".jpeg",
        ".png"
    };

    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "image/jpeg",
        "image/png"
    };

    // Magic numbers (byte signatures)
    private static readonly byte[] PdfMagicBytes = { 0x25, 0x50, 0x44, 0x46 }; // %PDF
    private static readonly byte[] JpegMagicBytes = { 0xFF, 0xD8, 0xFF };
    private static readonly byte[] PngMagicBytes = { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };

    public static void ValidateFileMetadata(string originalFileName, string contentType, long fileSizeBytes, long maxSizeBytes = DefaultMaxFileSizeBytes)
    {
        if (string.IsNullOrWhiteSpace(originalFileName))
        {
            throw new ValidationException("Filename cannot be empty.");
        }

        if (fileSizeBytes <= 0)
        {
            throw new ValidationException("Uploaded file cannot be empty.");
        }

        if (fileSizeBytes > maxSizeBytes)
        {
            throw new ValidationException($"File size ({fileSizeBytes / 1024 / 1024}MB) exceeds the maximum allowed limit of {maxSizeBytes / 1024 / 1024}MB.");
        }

        var extension = Path.GetExtension(originalFileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
        {
            throw new ValidationException($"Unsupported file extension '{extension}'. Allowed extensions are: .pdf, .jpg, .jpeg, .png.");
        }

        if (string.IsNullOrWhiteSpace(contentType) || !AllowedContentTypes.Contains(contentType))
        {
            throw new ValidationException($"Unsupported Content-Type '{contentType}'. Allowed MIME types are: application/pdf, image/jpeg, image/png.");
        }
    }

    public static void ValidateFileContent(Stream stream, string originalFileName)
    {
        if (stream == null || !stream.CanRead)
        {
            throw new ValidationException("Unable to read file content stream.");
        }

        var extension = Path.GetExtension(originalFileName).ToLowerInvariant();
        var headerBytes = new byte[16];
        var originalPosition = stream.CanSeek ? stream.Position : 0;

        if (stream.CanSeek)
        {
            stream.Position = 0;
        }

        var bytesRead = stream.Read(headerBytes, 0, headerBytes.Length);

        // Reset stream position so subsequent operations can read the file
        if (stream.CanSeek)
        {
            stream.Position = originalPosition;
        }

        if (bytesRead < 4)
        {
            throw new ValidationException("File content is too small or corrupted to verify binary signature.");
        }

        bool isValid = extension switch
        {
            ".pdf" => MatchesSignature(headerBytes, PdfMagicBytes),
            ".jpg" or ".jpeg" => MatchesSignature(headerBytes, JpegMagicBytes),
            ".png" => MatchesSignature(headerBytes, PngMagicBytes),
            _ => false
        };

        if (!isValid)
        {
            throw new ValidationException($"File content header does not match the binary signature for '{extension}'. Potential MIME-spoofing or malicious payload detected.");
        }
    }

    private static bool MatchesSignature(byte[] header, byte[] signature)
    {
        if (header.Length < signature.Length)
        {
            return false;
        }

        for (int i = 0; i < signature.Length; i++)
        {
            if (header[i] != signature[i])
            {
                return false;
            }
        }

        return true;
    }

    public static string GenerateSecureS3Key(Guid customerId, Guid documentId, string originalFileName)
    {
        var extension = Path.GetExtension(originalFileName).ToLowerInvariant();
        return $"kyc/{customerId:D}/{documentId:N}_{Guid.NewGuid():N}{extension}";
    }
}
