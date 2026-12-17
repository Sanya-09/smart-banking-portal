using Microsoft.Extensions.Configuration;
using Npgsql;

namespace BankingPortal.Infrastructure.Security;

/// <summary>
/// Centralizes environment validation and secret resolution so Production deployments
/// fail fast rather than falling back to development secrets or placeholder passwords.
/// </summary>
public static class SecurityConfigurationValidator
{
    public const string DevFallbackJwtSecret = "SuperSecretKeyForBankingPortalSecurityNeedsToBeAtLeast32BytesLong!";
    private const string RepoPlaceholderJwtSecret = "SmartBankingPortalSecureSecretKey2026NeedsToBeAtLeast32BytesLong!";
    private const string RepoPlaceholderDbPassword = "YourStrongPasswordHere!123";
    private const string DevFallbackConnectionString =
        "Server=localhost,1433;Database=SmartBankingPortalDb;User Id=sa;Password=YourStrongPasswordHere!123;TrustServerCertificate=True;MultipleActiveResultSets=true";

    private static readonly HashSet<string> PlaceholderJwtSecrets = new(StringComparer.Ordinal)
    {
        DevFallbackJwtSecret,
        RepoPlaceholderJwtSecret
    };

    public static bool IsProductionMode(IConfiguration configuration, bool? explicitIsProduction = null)
    {
        if (explicitIsProduction.HasValue)
        {
            return explicitIsProduction.Value;
        }

        var env = configuration["ASPNETCORE_ENVIRONMENT"]
            ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");

        return string.Equals(env, "Production", StringComparison.OrdinalIgnoreCase);
    }

    public static string ResolveJwtSecret(IConfiguration configuration, bool isProduction)
    {
        var configuredSecret = configuration["Jwt:Secret"];

        if (isProduction)
        {
            if (string.IsNullOrWhiteSpace(configuredSecret))
            {
                throw new InvalidOperationException(
                    "Production startup aborted: Jwt__Secret must be configured via environment variables or secret manager.");
            }

            if (PlaceholderJwtSecrets.Contains(configuredSecret))
            {
                throw new InvalidOperationException(
                    "Production startup aborted: Jwt__Secret cannot use a default or repository placeholder key.");
            }

            if (configuredSecret.Length < 32)
            {
                throw new InvalidOperationException(
                    "Production startup aborted: Jwt__Secret must be at least 32 characters (256 bits).");
            }

            return configuredSecret;
        }

        return string.IsNullOrWhiteSpace(configuredSecret) ? DevFallbackJwtSecret : configuredSecret;
    }

    public static string ResolveConnectionString(IConfiguration configuration, bool isProduction, out bool usePostgres)
    {
        var provider = configuration["Database:Provider"] ?? "SqlServer";
        usePostgres = provider.Equals("PostgreSQL", StringComparison.OrdinalIgnoreCase)
            || provider.Equals("Postgres", StringComparison.OrdinalIgnoreCase)
            || provider.Equals("Npgsql", StringComparison.OrdinalIgnoreCase);

        var connectionString = configuration.GetConnectionString("DefaultConnection");

        if (isProduction)
        {
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                throw new InvalidOperationException(
                    "Production startup aborted: ConnectionStrings__DefaultConnection must be configured.");
            }

            if (connectionString.Contains(RepoPlaceholderDbPassword, StringComparison.Ordinal))
            {
                throw new InvalidOperationException(
                    "Production startup aborted: ConnectionStrings__DefaultConnection cannot contain the default development password.");
            }
        }

        var resolved = string.IsNullOrWhiteSpace(connectionString)
            ? DevFallbackConnectionString
            : connectionString;

        return usePostgres ? NormalizePostgresConnectionString(resolved) : resolved;
    }

    public static string NormalizePostgresConnectionString(string connectionString)
    {
        if (!connectionString.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
            && !connectionString.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            return connectionString;
        }

        var uri = new Uri(connectionString);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = userInfo.Length > 0 ? Uri.UnescapeDataString(userInfo[0]) : string.Empty,
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty,
            SslMode = SslMode.Require,
            Timeout = 60
        };

        var query = uri.Query.TrimStart('?');
        if (!string.IsNullOrWhiteSpace(query))
        {
            foreach (var pair in query.Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var kv = pair.Split('=', 2);
                if (kv.Length != 2) continue;

                var key = Uri.UnescapeDataString(kv[0]).ToLowerInvariant();
                var val = Uri.UnescapeDataString(kv[1]);
                if (key == "sslmode" && Enum.TryParse<SslMode>(val, ignoreCase: true, out var sslMode))
                {
                    builder.SslMode = sslMode;
                }
            }
        }

        return builder.ConnectionString;
    }
}
