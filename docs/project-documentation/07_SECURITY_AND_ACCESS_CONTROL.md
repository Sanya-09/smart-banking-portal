# 07 — Security and Access Control

---

## Table of Contents

1. [Security Architecture Summary](#1-security-architecture-summary)
2. [Authentication & Token Lifecycle](#2-authentication--token-lifecycle)
3. [Password Hashing & Storage](#3-password-hashing--storage)
4. [Role-Based Access Control & Permission Matrix](#4-role-based-access-control--permission-matrix)
5. [Customer Tenant Isolation](#5-customer-tenant-isolation)
6. [Network, CORS & Rate Limiting](#6-network-cors--rate-limiting)
7. [KYC Document & Object Storage Security](#7-kyc-document--object-storage-security)
8. [Production Secret & Swagger Hardening](#8-production-secret--swagger-hardening)

---

## 1. Security Architecture Summary

Defense-in-depth protections span the frontend SPA, API gateway/middleware, application services, relational database, and object storage:
- Stateless JWT Bearer authentication paired with revocable SHA-256 refresh tokens.
- PBKDF2-HMACSHA256 salted credential hashing (`100,000` iterations).
- Server-enforced RBAC and per-customer ownership checks (`CurrentUserId`).
- Fail-closed startup validation rejecting missing or placeholder secrets in Production.
- Private S3/B2 KYC buckets accessed strictly via 15-minute presigned URLs.

---

## 2. Authentication & Token Lifecycle

Implemented in `JwtTokenGenerator.cs` and `AuthService.cs`:
- **Access Tokens (JWT):** Signed with symmetric `HMAC-SHA256` (`Jwt__Secret`), containing `NameIdentifier` (`User.Id`), `Email`, `Name`, `Role`, and unique `jti`. Default lifetime: `60` minutes (`Jwt__ExpirationMinutes`).
- **Refresh Token Rotation:**
  1. Login issues a random 64-byte opaque refresh token (`GenerateRefreshToken()`), storing only its **SHA-256 hash** (`HashToken`) in `RefreshTokens` (7-day expiration).
  2. Calling `POST /api/auth/refresh` revokes the existing token (`IsRevoked = true`, sets `RevokedAt` and `ReplacedByTokenHash`) and issues a fresh pair.
  3. Reusing an already-revoked refresh token fails with `HTTP 401 Unauthorized`.
  4. `POST /api/auth/logout` revokes the token server-side (`204 No Content`).

---

## 3. Password Hashing & Storage

Implemented in `PasswordHasher.cs` (`Microsoft.AspNetCore.Cryptography.KeyDerivation`):
- **Salt:** 16 random bytes (128-bit) generated per password via `RandomNumberGenerator.GetBytes`.
- **Algorithm:** `KeyDerivationPrf.HMACSHA256`, `100,000` iterations, 32-byte (256-bit) derived subkey, persisted as `<base64(salt)>.<base64(subkey)>`.
- **Timing-Safe Verification:** Uses `CryptographicOperations.FixedTimeEquals`.

---

## 4. Role-Based Access Control & Permission Matrix

Defined via `UserRole` (`Customer`, `SupportAgent`, `Admin`) and enforced via `[Authorize]` / `[Authorize(Roles = "...")]` plus service-layer checks.

| Capability / Endpoint | Anonymous | Customer | SupportAgent | Admin |
| :--- | :---: | :---: | :---: | :---: |
| `GET /health` & `GET /api/products/*` | Yes | Yes | Yes | Yes |
| `POST /api/auth/register`, `login`, `refresh` | Yes | Yes | Yes | Yes |
| `GET`/`PUT /api/customers/me` | No | Own only | Own only | Own only |
| `POST /api/applications` | No | Own only | Yes | Yes |
| `GET /api/applications/*` | No | Own only (`403` others) | All | All |
| `PATCH /api/applications/{id}/review` | No | No (`403`) | Yes | Yes |
| `POST /api/kyc/upload`, `upload-url`, `confirm-upload` | No | Own only | Own only | Own only |
| `GET /api/kyc` & `GET /api/kyc/{id}/download-url` | No | Own only (`403` others) | All | All |
| `PATCH /api/kyc/{id}/review` | No | No (`403`) | Yes | Yes |
| `DELETE /api/kyc/{id}` (Unverified/Rejected) | No | Own only (`403` others) | No (`403`) | Any (`204`) |
| `DELETE /api/kyc/{id}` (**Verified** document) | No | **Blocked (`400`/`403`)** | No (`403`) | **Allowed (`204`)** |
| `POST /api/tickets`, `GET /api/tickets/*`, `POST messages` | No | Own only (`403` others) | All | All |
| `POST .../claim`, `PATCH .../status`, `PATCH .../priority` | No | No (`403`) | Yes | Yes |
| `GET .../customer-context`, `GET /api/tickets/stats`, `GET /api/admin/agents` | No | No (`403`) | Yes | Yes |
| `PUT /api/tickets/{id}/assign` | No | No (`403`) | No (`403`) | Yes |
| `GET /api/admin/metrics` | No | No (`403`) | No (`403`) | Yes |
| `POST / GET /api/tickets/{id}/ai/*` | No | No (`403`) | Yes (`503` if no key) | Yes (`503` if no key) |

---

## 5. Customer Tenant Isolation

Every customer-facing query (`CustomerService`, `ApplicationService`, `KycService`, `TicketService`) extracts `CurrentUserId` from the verified JWT `ClaimTypes.NameIdentifier` rather than trusting client-supplied user IDs. Direct URL or API attempts to read another client's application, ticket, or KYC download URL return `HTTP 403 Forbidden`. Both client (`ProtectedRoute`) and server (`[Authorize(Roles = ...)]`) block horizontal and vertical privilege escalation.

---

## 6. Network, CORS & Rate Limiting

- **Strict CORS (`Program.cs`):** In Production, `CORS_ALLOWED_ORIGINS` restricts cross-origin requests exclusively to `https://smart-banking-portal.onrender.com` with credentials support. Requests from unauthorized origins receive no `Access-Control-Allow-Origin` header.
- **Fixed-Window Rate Limiting (`AddRateLimiter`):**
  - `"auth"` policy: Partitioned by client IP (`RateLimiting__AuthPermitLimit`, `20` requests/min in `render.yaml`) returning `HTTP 429 Too Many Requests`.
  - `"kyc-upload"` policy: Partitioned by authenticated user ID / IP (`RateLimiting__KycUploadPermitLimit`, `15` requests/min in `render.yaml`).
- **Reverse Proxy Headers:** `UseForwardedHeaders` processes `X-Forwarded-For` and `X-Forwarded-Proto` behind Render/Nginx TLS termination.

---

## 7. KYC Document & Object Storage Security

- **Triple-Layer File Validation (`KycFileValidator`):**
  1. Max file size `10 MB` (`10,485,760` bytes; controller request limit `12 MB` to allow multipart framing).
  2. Allowed extension & MIME whitelist: `.pdf` (`application/pdf`), `.jpg`/`.jpeg` (`image/jpeg`), `.png` (`image/png`).
  3. Magic byte inspection of stream headers (`%PDF`, JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`).
- **Private Storage & Opaque Keys:** Client filenames are never used as S3/B2 keys; keys are server-generated (`kyc/{customerId}/{docId}_{guid}.{ext}`). Bucket public/anonymous URLs return `HTTP 401`/`403`.
- **Presigned URLs (`S3StorageService`):** `DownloadUrlExpiryMinutes = 15`, `UploadUrlExpiryMinutes = 15`, enforcing `Content-Disposition: attachment; filename="..."` with sanitized filenames.
- **Quotas (`KycQuotaSettings`):** Enforces `MaxDocumentsPerCustomer = 10` and `MaxGlobalStorageBytes = 524,288,000` (`500 MB`) to prevent free-tier storage exhaustion.
- **Least-Privilege Backblaze Key:** `smart-banking-render-kyc` is restricted exclusively to `smart-banking-kyc-demo` with `Read and Write` permissions and `Allow List All Bucket Names` disabled.

---

## 8. Production Secret & Swagger Hardening

- **Startup Guard (`SecurityConfigurationValidator`):** In Production, startup aborts (`InvalidOperationException`) if `Jwt__Secret` is shorter than 32 characters, contains placeholder strings (`CHANGE_THIS`, `YOUR_`, `SmartBankingPortalSecureSecretKey...`, etc.), or if `ConnectionStrings__DefaultConnection` is missing/placeholder.
- **Swagger Restriction:** Enabled automatically in `Development` only; in `Production`, Swagger requires `Swagger__Enabled=true` and is set to `"false"` (`GET /swagger/index.html` and `/swagger/v1/swagger.json` return `HTTP 404`).
- **Frontend Secret Exclusion:** Live JS bundle audit confirms zero staff passwords, zero AWS/B2 keys, and zero `localhost` URLs exist in the Render production build; demo autofill helpers are excluded from Production UI.
- **Local Secret Management:** Temporary deployment credentials reside only in gitignored `.env*` files (`.env`, `.env.neon.local`, `.env.b2.local`, `.env.render.local`), matched by `.gitignore` rule `.env.*`.

---

**Previous:** [06 — API Reference](06_API_REFERENCE.md) | **Next:** [08 — Deployment and Configuration](08_DEPLOYMENT_AND_CONFIGURATION.md)
