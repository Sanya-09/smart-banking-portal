using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using BankingPortal.Infrastructure.Security;
using Microsoft.Extensions.Configuration;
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
}
