using System.ComponentModel.DataAnnotations;

namespace BankingPortal.Application.DTOs.Auth;

public record RegisterRequest(
    [Required][EmailAddress] string Email,
    [Required][MinLength(8)] string Password,
    [Required][MaxLength(150)] string FullName,
    [MaxLength(50)] string? PhoneNumber
);

public record RegisterResponse(
    Guid UserId,
    string Email,
    string FullName,
    string Role,
    string Message
);

public record LoginRequest(
    [Required][EmailAddress] string Email,
    [Required] string Password
);

public record UserDto(
    Guid Id,
    string Email,
    string FullName,
    string Role
);

public record LoginResponse(
    string Token,
    string RefreshToken,
    DateTime ExpiresAt,
    UserDto User
);

public record RefreshTokenRequest(
    [Required] string RefreshToken
);

public record RefreshTokenResponse(
    string Token,
    string RefreshToken,
    DateTime ExpiresAt
);

public record LogoutRequest(
    [Required] string RefreshToken
);
