using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.DTOs.Auth;
using BankingPortal.Application.Services;
using BankingPortal.Infrastructure.Security;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace BankingPortal.Tests;

public class AuthServiceTests
{
    private readonly PasswordHasher _passwordHasher = new();
    private readonly JwtTokenGenerator _jwtGenerator;

    public AuthServiceTests()
    {
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                { "Jwt:Secret", "AStrongSecretKeyForTestingPurposesMustBeAtLeast32BytesLong!" },
                { "Jwt:Issuer", "TestIssuer" },
                { "Jwt:Audience", "TestAudience" },
                { "Jwt:ExpirationMinutes", "60" }
            })
            .Build();

        _jwtGenerator = new JwtTokenGenerator(config);
    }

    [Fact]
    public async Task RegisterAsync_ShouldCreateUserAndProfile_WhenValid()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var authService = new AuthService(context, _passwordHasher, _jwtGenerator);

        var request = new RegisterRequest(
            "john.doe@wm-example.com",
            "Password123!",
            "John Doe",
            "+1-555-0100"
        );

        // Act
        var result = await authService.RegisterAsync(request);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("john.doe@wm-example.com", result.Email);
        Assert.Equal("Customer", result.Role);

        var userInDb = context.Users.Single(u => u.Email == "john.doe@wm-example.com");
        Assert.NotNull(userInDb);
        Assert.True(_passwordHasher.VerifyPassword("Password123!", userInDb.PasswordHash));
        Assert.NotNull(context.CustomerProfiles.SingleOrDefault(p => p.UserId == userInDb.Id));
    }

    [Fact]
    public async Task RegisterAsync_ShouldThrowConflictException_WhenEmailExists()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var authService = new AuthService(context, _passwordHasher, _jwtGenerator);

        var request = new RegisterRequest(
            "duplicate@wm-example.com",
            "Password123!",
            "Original User",
            null
        );
        await authService.RegisterAsync(request);

        // Act & Assert
        await Assert.ThrowsAsync<ConflictException>(() => authService.RegisterAsync(request));
    }

    [Fact]
    public async Task LoginAsync_ShouldReturnToken_WhenCredentialsValid()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var authService = new AuthService(context, _passwordHasher, _jwtGenerator);

        await authService.RegisterAsync(new RegisterRequest(
            "login.test@wm-example.com",
            "ValidPass123!",
            "Login Test User",
            null
        ));

        // Act
        var response = await authService.LoginAsync(new LoginRequest(
            "login.test@wm-example.com",
            "ValidPass123!"
        ));

        // Assert
        Assert.NotNull(response.Token);
        Assert.NotNull(response.RefreshToken);
        Assert.Equal("login.test@wm-example.com", response.User.Email);
        Assert.Equal("Customer", response.User.Role);
    }

    [Fact]
    public async Task LoginAsync_ShouldThrowUnauthorizedException_WhenPasswordInvalid()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var authService = new AuthService(context, _passwordHasher, _jwtGenerator);

        await authService.RegisterAsync(new RegisterRequest(
            "badpass@wm-example.com",
            "CorrectPassword123!",
            "User",
            null
        ));

        // Act & Assert
        await Assert.ThrowsAsync<UnauthorizedException>(() => authService.LoginAsync(new LoginRequest(
            "badpass@wm-example.com",
            "WrongPassword"
        )));
    }

    [Fact]
    public async Task RefreshToken_ShouldRotateToken_AndRevokeOldToken()
    {
        // Arrange
        var context = TestDbContextFactory.Create(Guid.NewGuid().ToString());
        var authService = new AuthService(context, _passwordHasher, _jwtGenerator);

        await authService.RegisterAsync(new RegisterRequest(
            "refresh.test@wm-example.com",
            "Password123!",
            "Refresh User",
            null
        ));

        var loginResult = await authService.LoginAsync(new LoginRequest(
            "refresh.test@wm-example.com",
            "Password123!"
        ));

        // Act
        var refreshResult = await authService.RefreshTokenAsync(new RefreshTokenRequest(loginResult.RefreshToken));

        // Assert
        Assert.NotNull(refreshResult.Token);
        Assert.NotNull(refreshResult.RefreshToken);
        Assert.NotEqual(loginResult.RefreshToken, refreshResult.RefreshToken);

        // Previous token must be revoked
        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            authService.RefreshTokenAsync(new RefreshTokenRequest(loginResult.RefreshToken)));
    }
}
