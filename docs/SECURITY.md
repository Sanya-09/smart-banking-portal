# Security & Compliance Specification
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. Security Overview & Implementation Status

In an enterprise wealth management and banking system, security and data privacy are foundational architectural constraints. The Smart Banking Portal implements **Defense in Depth**, **Principle of Least Privilege**, and **Zero Trust** patterns.

| Security Control | Implementation Mechanism | Status |
| :--- | :--- | :--- |
| **Password Hashing** | PBKDF2 with HMAC-SHA256, 128-bit cryptographically secure random salt, 100,000 iterations | **Implemented** (`PasswordHasher.cs`) |
| **JWT Access Tokens** | HMAC-SHA256 (`HS256`) signed tokens with claims (`sub`, `email`, `name`, `role`), configurable lifetime | **Implemented** (`JwtTokenGenerator.cs`) |
| **Refresh Token Lifecycle** | 64-byte high-entropy random token, SHA256 hashed in database, automatic rotation on refresh, revocation on logout | **Implemented** (`AuthService.cs`) |
| **Role-Based Authorization** | Claims-based RBAC (`Customer`, `SupportAgent`, `Admin`) via ASP.NET Core `[Authorize(Roles = "...")]` | **Implemented** (Controllers) |
| **Customer Data Isolation** | Server-side tenant scoping based on authenticated JWT `ClaimTypes.NameIdentifier` | **Implemented** (Application Services) |
| **Error Sanitization** | `ExceptionHandlingMiddleware` preventing database or stack trace leakage to clients | **Implemented** (`ExceptionHandlingMiddleware.cs`) |
| **CORS Policy** | Whitelisted frontend origins (`http://localhost:3000`, `http://localhost:5173`) with allowed headers and credentials | **Implemented** (`Program.cs`) |
| **Audit Logging** | Immutable `AuditLogs` recording user registration, logins, profile edits, applications, KYC, tickets | **Implemented** (Domain & DbContext) |

---

## 2. Password Hashing Architecture

- **Implementation:** `BankingPortal.Infrastructure.Security.PasswordHasher` implementing `IPasswordHasher`.
- **Algorithm:** PBKDF2 (`Microsoft.AspNetCore.Cryptography.KeyDerivation.KeyDerivationPrf.HMACSHA256`).
- **Salt Generation:** `RandomNumberGenerator.GetBytes(16)` producing a 128-bit unique salt per user.
- **Subkey Size:** 256 bits (32 bytes).
- **Iteration Count:** 100,000 iterations defending against offline dictionary and GPU attacks.
- **Storage Format:** `{base64(salt)}.{base64(subkey)}`.
- **Constant-Time Verification:** Uses `CryptographicOperations.FixedTimeEquals` to prevent side-channel timing attacks.

---

## 3. JWT Access & Refresh Token Architecture

### 3.1 Access Tokens
- Cryptographically signed using symmetric key `Jwt:Secret` (minimum 256 bits).
- Configured lifetime: 60 minutes.
- Verified in ASP.NET Core request pipeline via `Microsoft.AspNetCore.Authentication.JwtBearer`:
  - `ValidateIssuerSigningKey = true`
  - `ValidateIssuer = true`
  - `ValidateAudience = true`
  - `ValidateLifetime = true`
  - `ClockSkew = TimeSpan.FromSeconds(30)`

### 3.2 Refresh Token Rotation & Revocation
- When `/api/auth/refresh` is called, the presenting token is validated:
  - Must exist in database by SHA256 hash.
  - Must not be expired (`ExpiresAt > DateTime.UtcNow`).
  - Must not be revoked (`IsRevoked == false`).
- Upon successful validation:
  1. The presenting refresh token is immediately marked `IsRevoked = true`.
  2. A new access token and a brand-new 64-byte refresh token are generated.
  3. The old token records `ReplacedByTokenHash` linking to the new token (audit trail & reuse detection).
- When `/api/auth/logout` is called:
  - The specific refresh token is revoked in SQL Server, preventing any future token renewals.

---

## 4. Role-Based Access Control (RBAC) Matrix

| Endpoint | Anonymous | Customer | SupportAgent | Admin | Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `POST /api/auth/register` | Yes | Yes | Yes | Yes | Creates new customer account |
| `POST /api/auth/login` | Yes | Yes | Yes | Yes | Authenticates any user |
| `POST /api/auth/refresh` | Yes | Yes | Yes | Yes | Rotates valid refresh token |
| `POST /api/auth/logout` | No | Yes | Yes | Yes | Revokes active refresh token |
| `GET /api/customers/me` | No | Yes | No | No | Access own profile |
| `PUT /api/customers/me` | No | Yes | No | No | Update own profile |
| `GET /api/products` | Yes | Yes | Yes | Yes | Public catalog |
| `GET /api/products/{id}` | Yes | Yes | Yes | Yes | Public product details |
| `POST /api/applications` | No | Yes | No | No | Submit product application |
| `GET /api/applications` | No | Scoped | All | All | Customer sees own; Agent sees all |
| `GET /api/applications/{id}`| No | Scoped | Yes | Yes | Forbidden if customer does not own it |
| `GET /api/kyc` | No | Scoped | All | All | Customer sees own; Agent sees all |
| `POST /api/kyc` | No | Yes | No | No | Register KYC metadata |
| `POST /api/tickets` | No | Yes | No | No | Raise support ticket |
| `GET /api/tickets` | No | Scoped | All | All | Customer sees own; Agent sees all |
| `GET /api/tickets/{id}` | No | Scoped | Yes | Yes | Forbidden if customer does not own it |
| `POST /api/tickets/{id}/messages`| No | Scoped | Yes | Yes | Customer can only post to own ticket |
| `GET /health` | Yes | Yes | Yes | Yes | Health check probe |
| `GET /swagger` | Yes | Yes | Yes | Yes | Interactive API documentation |

---

## 5. Customer Data Isolation Enforcement

Any attempt by Customer A to query Customer B's resources triggers:
```json
{
  "status": 403,
  "title": "Forbidden",
  "message": "You are not authorized to view this application."
}
```
All queries in `ApplicationService`, `TicketService`, and `KycService` extract `CurrentUserId` and `CurrentUserRole` exclusively from the authenticated JWT claims, making query manipulation impossible.

---

## 6. Secret Management

- `appsettings.json` and `.env.example` contain non-production fallback values and placeholders.
- Real production credentials (database connection strings, JWT signing keys, cloud keys) are managed through environment variables (`DB_PASSWORD`, `JWT_SECRET`) or Azure Key Vault / AWS Secrets Manager in deployment environments.
- Secrets are excluded from version control via `.gitignore`.
