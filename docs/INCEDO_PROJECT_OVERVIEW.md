# Smart Banking Portal — Technical Overview for Leadership & Engineering Q&A

**Live Frontend:** `https://smart-banking-portal.onrender.com`
**Live Backend API:** `https://smart-banking-api-4dr6.onrender.com`

---

## 1. Architecture Summary

The Smart Banking Portal separates business rules, persistence, cloud storage, and presentation using **ASP.NET Core 8 Clean Architecture** paired with a **React 18 + TypeScript** Single Page Application.

### Backend Layers (`backend/BankingPortal.sln`)
1. **`BankingPortal.Domain`** — Enterprise entities and domain enums with zero external framework dependencies:
   - Entities (`11`): `User`, `CustomerProfile`, `BankingProduct`, `Application`, `KYCDocument`, `Ticket`, `TicketMessage`, `TicketAIMetric`, `RefreshToken`, `Notification`, `AuditLog`.
   - Enums include `UserRole` (`Customer`, `SupportAgent`, `Admin`), `ApplicationStatus`, `KycDocumentStatus`, `RiskTolerance`, `TicketPriority`, and `TicketStatus`.
2. **`BankingPortal.Application`** — Use-case services, DTO validation, interfaces, and quota policies:
   - Services: `AuthService`, `CustomerService`, `ProductService`, `ApplicationService`, `KycService`, `TicketService`, `AiAssistantService`.
   - Abstractions: `IBankingDbContext`, `IFileStorageService`, `ILlmProvider`, `ICurrentUserService`.
3. **`BankingPortal.Infrastructure`** — External adapters and persistence implementations:
   - Dual EF Core 8 `DbContext` support (`Microsoft.EntityFrameworkCore.SqlServer` `8.0.11` and `Npgsql.EntityFrameworkCore.PostgreSQL` `8.0.11`).
   - `S3StorageService` using `AWSSDK.S3` (`3.7.410.1`).
   - `SecurityConfigurationValidator`, `JwtTokenGenerator`, `PasswordHasher`.
   - `OpenAiCompatibleLlmProvider` for optional AI Copilot integration.
4. **`BankingPortal.API`** — Thin REST controllers, middleware, rate limiting, CORS, health checks (`/health`), and OpenAPI/Swagger configuration.
5. **`BankingPortal.Tests`** — Automated unit and integration test suite (`84` passing tests covering auth, RBAC, tenant isolation, applications, tickets, KYC quotas, S3/B2 config, AI fail-closed behavior, and security configuration).

### Frontend (`frontend/`)
- **Stack:** React 18, TypeScript 5.6, Vite 6, React Router v6, Axios (`65000 ms` request timeout to absorb cold starts), Tailwind CSS, Lucide icons, and Recharts.
- **Role-Based Routing:** `ProtectedRoute` enforces client route segmentation across Customer (`/dashboard`, `/products`, `/applications`, `/kyc`, `/tickets`, `/profile`), Support Agent (`/agent/*`), and Admin (`/admin/*`) views, backed server-side by JWT role enforcement.

---

## 2. Security, RBAC & Compliance Controls

- **Authentication & Token Rotation:** Short-lived JWT Bearer tokens (`60 min`) paired with database-tracked `RefreshToken` rotation; reusing a revoked refresh token fails with `HTTP 401`.
- **Password & Secret Hygiene:**
  - Salted PBKDF2 hashing via `Microsoft.AspNetCore.Cryptography.KeyDerivation` (`PasswordHasher`).
  - `SecurityConfigurationValidator` rejects missing or placeholder JWT secrets / connection strings at Production startup.
  - Staff accounts (`<seeded-agent-email>`, `<seeded-admin-email>`) are seeded only when `Seed__AgentPassword` / `Seed__AdminPassword` are supplied via environment configuration; zero demo passwords are shipped in the production frontend bundle.
- **Authorization & Tenant Isolation:**
  - Every customer query filters by `CurrentUserId` (`ClaimTypes.NameIdentifier`); cross-customer access attempts return `HTTP 403 Forbidden`.
  - Customers cannot review their own KYC documents (`403`) or delete `Verified` KYC records (`403`).
  - Admin-only metrics/delete endpoints reject both Customers and Support Agents (`403`).
- **Private KYC Object Storage (`S3StorageService`):**
  - Supports both AWS S3 (SSE-AES256, `ap-southeast-2` preserved for AWS deployments) and S3-compatible Backblaze B2 (`ServiceUrl`, `ForcePathStyle=true`, `DisablePayloadSigning=true` for B2 compatibility).
  - Keys are generated server-side as `kyc/<customerId>/<guid>.<ext>` (client filenames are never trusted as keys), stored in a private bucket (`smart-banking-kyc-demo`), and accessed exclusively via **15-minute presigned GET URLs** with safe `Content-Disposition` headers.
  - **Storage Safeguards:** File signature/extension/size validation (`10 MB` max), `10` documents per customer quota, and `500 MB` global demo storage ceiling (`KycQuotaSettings`).
- **Production API Hardening:**
  - Fixed-window rate limiting on `auth` (`20 req/min`) and `kyc-upload` (`15 req/min`).
  - Strict CORS restricted solely to `https://smart-banking-portal.onrender.com`.
  - Swagger UI and `/swagger/v1/swagger.json` disabled in Production (`Swagger__Enabled=false` -> `404`).

---

## 3. Zero-Cost Cloud Topology (Demo Deployment)

| Component | Service | Purpose & Free Safeguards |
| :--- | :--- | :--- |
| **Frontend SPA** | Render Static Site (`smart-banking-portal`) | Serves Vite build on Render CDN with SPA `/* -> /index.html` rewrite; `$0/mo`, 5 GB/mo workspace bandwidth. |
| **Backend API** | Render Docker Web Service (`smart-banking-api`, Singapore) | ASP.NET Core 8 container tuned for 512 MB RAM (`DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit`); `$0/mo`, no card on file, `$0` build cap. |
| **Database** | Neon Free PostgreSQL (`ap-southeast-1` Singapore) | Managed PostgreSQL 18 via pooled endpoint (`NEON_POOLED_URL`) with TLS + `SslMode=Require`; `$0/mo`, auto-suspends when idle. |
| **KYC Storage** | Backblaze B2 Private Bucket (`us-west-004`) | Bucket-scoped Read/Write key (`smart-banking-render-kyc`), `$0.00` locked Caps & Alerts (`10 GB` storage, `1 GB/day` download). |

---

## 4. Verification Status & Honest Scope Boundaries

- **Automated Backend Suite:** **84 / 84** tests passing (`dotnet test backend/BankingPortal.sln --no-restore`).
- **Live Cloud Acceptance:** Verified end-to-end across Customer, Support Agent, and Admin roles on `https://smart-banking-portal.onrender.com` against live Neon PostgreSQL and Backblaze B2 (`0` JS runtime errors, `0` unexpected failed API responses).
- **Intentional / Honest Limitations:**
  1. **AI Copilot Disabled:** No external LLM subscription is connected (`AI__ApiKey` unset); `POST /api/tickets/{id}/ai/analyze` returns `HTTP 503` and the UI displays `"Live AI Provider Key Required"` instead of fabricating AI text.
  2. **Notifications Schema-Only:** The `Notifications` table and EF DbSet exist, but notification generation and retrieval endpoints are not implemented yet.
  3. **Free-Tier Cold Starts:** Render Free instances sleep after 15 minutes of inactivity (~45–60s first-request wake-up), and Neon Free computes auto-suspend after 5 minutes idle; unsuitable for production SLA guarantees without paid compute tiers.
