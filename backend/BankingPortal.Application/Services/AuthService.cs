using BankingPortal.Application.Common.Exceptions;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Application.DTOs.Auth;
using BankingPortal.Domain.Entities;
using BankingPortal.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Application.Services;

public interface IAuthService
{
    Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default);
    Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default);
    Task<RefreshTokenResponse> RefreshTokenAsync(RefreshTokenRequest request, CancellationToken ct = default);
    Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct = default);
}

public class AuthService : IAuthService
{
    private readonly IBankingDbContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(
        IBankingDbContext context,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<RegisterResponse> RegisterAsync(RegisterRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToUpperInvariant();
        var existingUser = await _context.Users
            .AnyAsync(u => u.NormalizedEmail == normalizedEmail, ct);

        if (existingUser)
        {
            throw new ConflictException("A user with this email address already exists.");
        }

        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = request.Email.Trim().ToLowerInvariant(),
            NormalizedEmail = normalizedEmail,
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            FullName = request.FullName.Trim(),
            PhoneNumber = request.PhoneNumber?.Trim(),
            Role = UserRole.Customer,
            IsActive = true,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        var profile = new CustomerProfile
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Country = "United States",
            RiskTolerance = RiskTolerance.Moderate,
            KycTier = "Tier0_Unverified",
            UpdatedAt = DateTime.UtcNow
        };

        user.Profile = profile;

        _context.Users.Add(user);
        _context.CustomerProfiles.Add(profile);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Action = "User_Registered",
            EntityName = "User",
            EntityId = user.Id.ToString(),
            Timestamp = DateTime.UtcNow,
            Details = $"New customer registered with email {user.Email}"
        });

        await _context.SaveChangesAsync(ct);

        return new RegisterResponse(
            user.Id,
            user.Email,
            user.FullName,
            user.Role.ToString(),
            "Registration successful. You can now log in to access your portal."
        );
    }

    public async Task<LoginResponse> LoginAsync(LoginRequest request, CancellationToken ct = default)
    {
        var normalizedEmail = request.Email.Trim().ToUpperInvariant();
        var user = await _context.Users
            .SingleOrDefaultAsync(u => u.NormalizedEmail == normalizedEmail, ct);

        if (user == null || !_passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
        {
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (!user.IsActive)
        {
            throw new ForbiddenException("Your account is deactivated. Please contact support.");
        }

        var accessToken = _jwtTokenGenerator.GenerateAccessToken(user);
        var rawRefreshToken = _jwtTokenGenerator.GenerateRefreshToken();
        var refreshTokenHash = _jwtTokenGenerator.HashToken(rawRefreshToken);

        var refreshTokenEntity = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            TokenHash = refreshTokenHash,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.RefreshTokens.Add(refreshTokenEntity);

        _context.AuditLogs.Add(new AuditLog
        {
            Id = Guid.NewGuid(),
            UserId = user.Id,
            Action = "User_LoggedIn",
            EntityName = "User",
            EntityId = user.Id.ToString(),
            Timestamp = DateTime.UtcNow
        });

        await _context.SaveChangesAsync(ct);

        return new LoginResponse(
            accessToken,
            rawRefreshToken,
            DateTime.UtcNow.AddMinutes(60),
            new UserDto(user.Id, user.Email, user.FullName, user.Role.ToString())
        );
    }

    public async Task<RefreshTokenResponse> RefreshTokenAsync(RefreshTokenRequest request, CancellationToken ct = default)
    {
        var incomingHash = _jwtTokenGenerator.HashToken(request.RefreshToken);

        var existingToken = await _context.RefreshTokens
            .Include(r => r.User)
            .SingleOrDefaultAsync(r => r.TokenHash == incomingHash, ct);

        if (existingToken == null || !existingToken.IsActive || !existingToken.User.IsActive)
        {
            throw new UnauthorizedException("Invalid or expired refresh token.");
        }

        // Revoke the old token (Rotation)
        existingToken.IsRevoked = true;

        var newAccessToken = _jwtTokenGenerator.GenerateAccessToken(existingToken.User);
        var newRawRefreshToken = _jwtTokenGenerator.GenerateRefreshToken();
        var newRefreshTokenHash = _jwtTokenGenerator.HashToken(newRawRefreshToken);

        existingToken.ReplacedByTokenHash = newRefreshTokenHash;

        var newRefreshTokenEntity = new RefreshToken
        {
            Id = Guid.NewGuid(),
            UserId = existingToken.UserId,
            TokenHash = newRefreshTokenHash,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false,
            CreatedAt = DateTime.UtcNow
        };

        _context.RefreshTokens.Add(newRefreshTokenEntity);
        await _context.SaveChangesAsync(ct);

        return new RefreshTokenResponse(
            newAccessToken,
            newRawRefreshToken,
            DateTime.UtcNow.AddMinutes(60)
        );
    }

    public async Task RevokeRefreshTokenAsync(string refreshToken, CancellationToken ct = default)
    {
        var tokenHash = _jwtTokenGenerator.HashToken(refreshToken);
        var existingToken = await _context.RefreshTokens
            .SingleOrDefaultAsync(r => r.TokenHash == tokenHash, ct);

        if (existingToken != null && !existingToken.IsRevoked)
        {
            existingToken.IsRevoked = true;
            await _context.SaveChangesAsync(ct);
        }
    }
}
