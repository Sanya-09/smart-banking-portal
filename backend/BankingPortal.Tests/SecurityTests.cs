using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using BankingPortal.Infrastructure;
using BankingPortal.Infrastructure.Persistence;
using BankingPortal.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace BankingPortal.Tests;

public class SecurityTests
{
    private readonly PasswordHasher _passwordHasher = new();
    private readonly JwtTokenGenerator _jwtGenerator;

    public SecurityTests()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                { "Jwt:Secret", "AStrongSecretKeyForTestingPurposesMustBeAtLeast32BytesLong!" },
                { "Jwt:Issuer", "TestIssuer" },
                { "Jwt:Audience", "TestAudience" },
                { "Jwt:ExpirationMinutes", "30" }
            })
            .Build();

        _jwtGenerator = new JwtTokenGenerator(config);
    }

    [Fact]
    public void PasswordHasher_ShouldHashAndVerify_CorrectPassword()
    {
        // Arrange
        const string password = "SecurePassword123!";

        // Act
        var hash = _passwordHasher.HashPassword(password);
        var isValid = _passwordHasher.VerifyPassword(password, hash);
        var isInvalid = _passwordHasher.VerifyPassword("WrongPassword123!", hash);

        // Assert
        Assert.NotNull(hash);
        Assert.Contains(".", hash);
        Assert.True(isValid);
        Assert.False(isInvalid);
    }

    [Fact]
    public void PasswordHasher_ShouldGenerateUniqueSalt_ForSamePassword()
    {
        // Arrange
        const string password = "IdenticalPassword!";

        // Act
        var hash1 = _passwordHasher.HashPassword(password);
        var hash2 = _passwordHasher.HashPassword(password);

        // Assert
        Assert.NotEqual(hash1, hash2);
        Assert.True(_passwordHasher.VerifyPassword(password, hash1));
        Assert.True(_passwordHasher.VerifyPassword(password, hash2));
    }

    [Fact]
    public void JwtTokenGenerator_ShouldGenerateValidToken_WithRequiredClaims()
    {
        // Arrange
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "evaluator@banking.com",
            FullName = "Senior Evaluator",
            Role = UserRole.SupportAgent
        };

        // Act
        var tokenString = _jwtGenerator.GenerateAccessToken(user);
        var handler = new JwtSecurityTokenHandler();
        var jwtToken = handler.ReadJwtToken(tokenString);

        // Assert
        Assert.NotNull(tokenString);
        Assert.Equal("TestIssuer", jwtToken.Issuer);
        Assert.Contains("TestAudience", jwtToken.Audiences);

        var idClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == ClaimTypes.NameIdentifier)?.Value;
        var emailClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email)?.Value;
        var roleClaim = jwtToken.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Role)?.Value;

        Assert.Equal(user.Id.ToString(), idClaim);
        Assert.Equal(user.Email, emailClaim);
        Assert.Equal("SupportAgent", roleClaim);
    }

    [Fact]
    public void JwtTokenGenerator_ShouldGenerateRandomRefreshToken_AndHashDeterministically()
    {
        // Act
        var refreshToken = _jwtGenerator.GenerateRefreshToken();
        var hash1 = _jwtGenerator.HashToken(refreshToken);
        var hash2 = _jwtGenerator.HashToken(refreshToken);

        // Assert
        Assert.NotEmpty(refreshToken);
        Assert.Equal(hash1, hash2);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("too-short-secret")]
    [InlineData("SuperSecretKeyForBankingPortalSecurityNeedsToBeAtLeast32BytesLong!")]
    [InlineData("SmartBankingPortalSecureSecretKey2026NeedsToBeAtLeast32BytesLong!")]
    public void SecurityConfigurationValidator_ProductionMode_RejectsMissingOrPlaceholderJwtSecrets(string? badSecret)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Secret"] = badSecret
            })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            SecurityConfigurationValidator.ResolveJwtSecret(config, isProduction: true));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("Server=localhost,1433;Database=SmartBankingPortalDb;User Id=sa;Password=YourStrongPasswordHere!123;")]
    public void SecurityConfigurationValidator_ProductionMode_RejectsMissingOrPlaceholderDbConnection(string? badConn)
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultConnection"] = badConn
            })
            .Build();

        Assert.Throws<InvalidOperationException>(() =>
            SecurityConfigurationValidator.ResolveConnectionString(config, isProduction: true, out _));
    }

    [Fact]
    public void SecurityConfigurationValidator_NormalizesPostgresUri_AndSelectsPostgresProvider()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Database:Provider"] = "PostgreSQL",
                ["ConnectionStrings:DefaultConnection"] = "postgresql://neonuser:StrongTestPass99!@ep-test-pooler.ap-southeast-1.aws.neon.tech:5432/SmartBankingPortalDb?sslmode=require",
                ["Jwt:Secret"] = "CustomProductionSecretKeyThatIsDefinitelyMoreThan32BytesLong!"
            })
            .Build();

        var resolved = SecurityConfigurationValidator.ResolveConnectionString(config, isProduction: true, out var usePostgres);

        Assert.True(usePostgres);
        Assert.Contains("Host=ep-test-pooler.ap-southeast-1.aws.neon.tech", resolved);
        Assert.Contains("Database=SmartBankingPortalDb", resolved);
        Assert.Contains("SSL Mode=Require", resolved);

        var prevKey = Environment.GetEnvironmentVariable("AWS_ACCESS_KEY_ID");
        var prevSecret = Environment.GetEnvironmentVariable("AWS_SECRET_ACCESS_KEY");
        if (string.IsNullOrEmpty(prevKey))
            Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", "test-access-key");
        if (string.IsNullOrEmpty(prevSecret))
            Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", "test-secret-key");

        try
        {
            var services = new ServiceCollection();
            services.AddInfrastructure(config, explicitIsProduction: true);
            using var provider = services.BuildServiceProvider();
            using var scope = provider.CreateScope();

            var db = scope.ServiceProvider.GetRequiredService<IBankingDbContext>();
            var postgresDb = scope.ServiceProvider.GetRequiredService<BankingDbContext>();
            Assert.IsType<PostgresBankingDbContext>(db);
            Assert.Same(db, postgresDb);
        }
        finally
        {
            Environment.SetEnvironmentVariable("AWS_ACCESS_KEY_ID", prevKey);
            Environment.SetEnvironmentVariable("AWS_SECRET_ACCESS_KEY", prevSecret);
        }
    }

    [Fact]
    public async Task BankingDbContextInitialiser_SkipsStaffSeedingWithoutEnvPasswords_AndSeedsWhenProvided()
    {
        using var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var emptyConfig = new ConfigurationBuilder().Build();
        var initialiserWithoutSecrets = new BankingDbContextInitialiser(
            context,
            _passwordHasher,
            emptyConfig,
            NullLogger<BankingDbContextInitialiser>.Instance);

        await initialiserWithoutSecrets.TrySeedAsync();

        // Products seeded, but zero hardcoded staff accounts created without env passwords
        Assert.Equal(4, await context.BankingProducts.CountAsync());
        Assert.False(await context.Users.AnyAsync(u => u.Email == "agent.marcus@smartbank.internal"));
        Assert.False(await context.Users.AnyAsync(u => u.Email == "admin.elena@smartbank.internal"));

        var seededConfig = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Seed:AgentPassword"] = "CustomEnvAgentPass!2026",
                ["Seed:AdminPassword"] = "CustomEnvAdminPass!2026"
            })
            .Build();

        var initialiserWithSecrets = new BankingDbContextInitialiser(
            context,
            _passwordHasher,
            seededConfig,
            NullLogger<BankingDbContextInitialiser>.Instance);

        await initialiserWithSecrets.TrySeedAsync();

        var agent = await context.Users.SingleAsync(u => u.Email == "agent.marcus@smartbank.internal");
        var admin = await context.Users.SingleAsync(u => u.Email == "admin.elena@smartbank.internal");
        Assert.True(_passwordHasher.VerifyPassword("CustomEnvAgentPass!2026", agent.PasswordHash));
        Assert.True(_passwordHasher.VerifyPassword("CustomEnvAdminPass!2026", admin.PasswordHash));
    }
}
