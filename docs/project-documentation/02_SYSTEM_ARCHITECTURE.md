# 02 — System Architecture

---

## Table of Contents

1. [Overall Architecture](#1-overall-architecture)
2. [.NET 8 Clean Architecture](#2-net-8-clean-architecture)
3. [Backend Layer Responsibilities](#3-backend-layer-responsibilities)
4. [React Frontend Architecture](#4-react-frontend-architecture)
5. [Frontend–Backend Communication](#5-frontendbackend-communication)
6. [Database Architecture](#6-database-architecture)
7. [External Object Storage Architecture](#7-external-object-storage-architecture)
8. [Deployment Architecture](#8-deployment-architecture)
9. [Core Business & Security Workflow Diagrams](#9-core-business--security-workflow-diagrams)

---

## 1. Overall Architecture

The Smart Banking Portal uses a **decoupled client-server architecture**:
- **Presentation Tier (SPA):** React 18 + TypeScript built with Vite, served over HTTPS (Render Static Site CDN in the public demo, or Nginx in Docker Compose).
- **Application / API Tier:** ASP.NET Core 8 Web API running in a Linux Docker container (`PORT` dynamically bound).
- **Data Tier:** Relational database via Entity Framework Core 8 (Neon Serverless PostgreSQL in the free cloud demo, or Microsoft SQL Server in local/enterprise environments).
- **Blob Storage Tier:** Private S3-compatible bucket (Backblaze B2 in the free cloud demo, or AWS S3 in `ap-southeast-2`).

```mermaid
flowchart LR
    User["Browser Client (Customer / Agent / Admin)"] -->|"HTTPS (SPA Routes & Static Assets)"| FE["Render Static Site / Nginx (React 18 + Vite)"]
    User -->|"HTTPS REST + JWT (CORS Allowed)"| API["Render Docker Web Service (ASP.NET Core 8 API)"]
    FE -.->|"Configured at build via VITE_API_BASE_URL"| API
    API -->|"Npgsql TLS / SqlClient (EF Core 8)"| DB[("Neon PostgreSQL / SQL Server")]
    API -->|"AWSSDK.S3 Put/Get/Delete + Presign"| B2[("Backblaze B2 / AWS S3 Private Bucket")]
    User -->|"Direct Presigned HTTPS GET (15-min TTL)"| B2
    API -.->|"Optional HTTP (Disabled when AI__ApiKey unset)"| LLM["OpenAI-Compatible AI API"]
```

---

## 2. .NET 8 Clean Architecture

The solution `backend/BankingPortal.sln` enforces strict inward dependency flow: outer infrastructure and web concerns depend on inner contracts, while core domain logic has no framework dependencies.

```mermaid
flowchart TD
    API["BankingPortal.API (Controllers, Middleware, Program.cs)"] --> APP["BankingPortal.Application (Services, DTOs, Interfaces, Validators)"]
    INFRA["BankingPortal.Infrastructure (EF Core Contexts, S3StorageService, Security, AI HTTP)"] --> APP
    API --> INFRA
    APP --> DOM["BankingPortal.Domain (Entities, Enums)"]
    INFRA --> DOM
    TESTS["BankingPortal.Tests (xUnit Test Suite)"] --> API
    TESTS --> APP
    TESTS --> INFRA
    TESTS --> DOM
```

---

## 3. Backend Layer Responsibilities

### `BankingPortal.Domain`
- Contains the 11 domain entities (`User`, `CustomerProfile`, `BankingProduct`, `Application`, `KYCDocument`, `Ticket`, `TicketMessage`, `TicketAIMetric`, `RefreshToken`, `Notification`, `AuditLog`) and 6 enums (`UserRole`, `RiskTolerance`, `ApplicationStatus`, `KycDocumentStatus`, `TicketPriority`, `TicketStatus`).
- Zero dependencies on EF Core, ASP.NET Core, or cloud SDKs.

### `BankingPortal.Application`
- Implements business services (`AuthService`, `CustomerService`, `ProductService`, `ApplicationService`, `KycService`, `TicketService`, `AiAssistantService`) and validation rules (`KycFileValidator`, `KycQuotaSettings`).
- Defines persistence and integration abstractions (`IBankingDbContext`, `IFileStorageService`, `IJwtTokenGenerator`, `IPasswordHasher`, `ILlmProvider`, `ICurrentUserService`) plus domain exceptions (`ValidationException`, `NotFoundException`, `UnauthorizedException`, `ForbiddenException`, `ConflictException`, `StorageException`, `AiConfigurationException`, `AiProviderException`).

### `BankingPortal.Infrastructure`
- **Persistence:** `BankingDbContext` (SQL Server migrations under `Persistence/Migrations/`) and `PostgresBankingDbContext` (PostgreSQL migrations under `Persistence/PostgresMigrations/`), plus `BankingDbContextInitialiser` for startup migration and safe data seeding.
- **Storage:** `S3StorageService` implementing `IFileStorageService` via `AWSSDK.S3` (`IAmazonS3`).
- **Security:** `PasswordHasher` (PBKDF2-HMACSHA256), `JwtTokenGenerator`, and `SecurityConfigurationValidator`.
- **AI Provider:** `OpenAiCompatibleLlmProvider` registered via `AddHttpClient<ILlmProvider, OpenAiCompatibleLlmProvider>()`.

### `BankingPortal.API`
- Thin controllers inheriting from `ApiControllerBase` (extracting `CurrentUserId`, `CurrentUserRole`, `CurrentUserEmail` from JWT claims).
- Global exception mapping via `ExceptionHandlingMiddleware`, returning consistent JSON error payloads (`400`, `401`, `403`, `404`, `409`, `502`, `503`, `500`).
- Configures `ForwardedHeadersOptions` (for reverse proxies such as Render and Nginx), CORS policy `BankingPortalCors`, fixed-window rate limiting (`auth`, `kyc-upload`), Swagger/OpenAPI, and `/health` check.

---

## 4. React Frontend Architecture

Under `frontend/src/`:
- **State & Auth (`context/AuthContext.tsx`):** Persists active user metadata and triggers login/logout state updates across protected routes.
- **API Client Layer (`api/*.ts`):** Modular Axios modules (`auth.ts`, `customer.ts`, `products.ts`, `applications.ts`, `kyc.ts`, `tickets.ts`, `admin.ts`, `ai.ts`) built atop `api/client.ts`.
- **Routing (`routes/AppRoutes.tsx`, `routes/ProtectedRoute.tsx`):** Segments routes into Public (`/login`, `/register`), Customer (`/dashboard`, `/products`, `/applications/*`, `/tickets/*`, `/profile`), Shared KYC (`/kyc`), Agent (`/agent/*`), and Admin (`/admin/*`).
- **Reusable UI & Layout (`components/`):** `CustomerLayout`, `Navbar`, `Sidebar`, `AiAssistantDock`, and common primitives (`Alert`, `Badge`, `Button`, `Card`, `EmptyState`, `Input`, `Modal`, `Select`, `Spinner`).

---

## 5. Frontend–Backend Communication

- Every API request uses `apiClient` (`frontend/src/api/client.ts`), configured with `baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api'` and `timeout: 65000` (65 seconds to tolerate Render Free cold starts).
- **JWT Interceptor:** Automatically attaches `Authorization: Bearer <auth_token>` from `localStorage`.
- **Token Refresh Queue:** On `HTTP 401`, `apiClient` queues concurrent failed requests (`failedQueue`), calls `POST /api/auth/refresh`, updates tokens, and replays queued calls cleanly without forcing immediate sign-out unless refresh fails.

```mermaid
sequenceDiagram
    participant Browser as React SPA (client.ts)
    participant API as ASP.NET Core API
    participant DB as PostgreSQL / SQL Server

    Browser->>API: GET /api/customers/me (Bearer JWT)
    alt Access token valid
        API->>DB: Query CustomerProfile by CurrentUserId
        DB-->>API: Profile row
        API-->>Browser: 200 OK (CustomerProfileResponse)
    else Access token expired (401)
        API-->>Browser: 401 Unauthorized
        Browser->>API: POST /api/auth/refresh (refreshToken)
        API->>DB: Validate & rotate RefreshToken hash
        DB-->>API: New RefreshToken persisted
        API-->>Browser: 200 OK (new JWT + new RefreshToken)
        Browser->>API: Replay original GET /api/customers/me
        API-->>Browser: 200 OK
    end
```

---

## 6. Database Architecture

`BankingPortal.Infrastructure/DependencyInjection.cs` inspects `Database:Provider`:
- When `PostgreSQL`: registers `PostgresBankingDbContext` (`Npgsql.EntityFrameworkCore.PostgreSQL` with `EnableRetryOnFailure(6, 10s)`), aliases `BankingDbContext` and `IBankingDbContext` to it, and uses `Persistence/PostgresMigrations/`.
- When `SqlServer` (default): registers `BankingDbContext` (`Microsoft.EntityFrameworkCore.SqlServer` with `EnableRetryOnFailure(5, 10s)`), binds `IBankingDbContext`, and uses `Persistence/Migrations/`.
- On startup, `Program.cs` runs `BankingDbContextInitialiser.InitialiseAsync()` (`Database.MigrateAsync()`) and `SeedAsync()` (4 default `BankingProducts`, plus optional staff seeding when `Seed:AgentPassword` / `Seed:AdminPassword` are present).

---

## 7. External Object Storage Architecture

- Binary KYC files are **never** saved to SQL Server/PostgreSQL or Render's ephemeral container filesystem.
- `S3StorageService` reads `AwsSettings` (`AWS` section):
  - If `AWS__ServiceUrl` is empty, `AmazonS3Client` connects to standard AWS S3 (`ap-southeast-2`) with `ServerSideEncryptionMethod.AES256`.
  - If `AWS__ServiceUrl` is set (such as `https://s3.us-west-004.backblazeb2.com`), `DependencyInjection.cs` sets `ServiceURL`, `ForcePathStyle = true`, and `AuthenticationRegion`, while `S3StorageService` sets `DisablePayloadSigning = true` and `DisableDefaultChecksumValidation = true` for S3-compatible providers.
- Object keys follow the server-generated pattern `kyc/{customerId}/{docId}_{randomGuid}.{ext}`, keeping buckets completely private and returning 15-minute presigned download URLs (`Content-Disposition: attachment`).

---

## 8. Deployment Architecture

### Public Zero-Cost Cloud Topology (Active)
- **Render Static Site (`smart-banking-portal`):** Builds `frontend/` (`npm ci && npm run build`) into `dist/` and applies SPA rewrite `/* -> /index.html` (`200`).
- **Render Docker Web Service (`smart-banking-api` — Singapore):** Runs `backend/Dockerfile` (`mcr.microsoft.com/dotnet/aspnet:8.0`, non-root user `app`, GC heap tuned via `DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=14000000`, `DOTNET_GCConserveMemory=9` for 512 MB Free container limits) and binds `$PORT`.
- **Neon PostgreSQL (`SmartBankingPortalDb` — AWS Singapore `ap-southeast-1`):** Connected via Neon's PgBouncer pooled endpoint with `SslMode.Require`.
- **Backblaze B2 (`smart-banking-kyc-demo` — `us-west-004`):** Private bucket accessed with a bucket-scoped `Read and Write` application key.

### Local Containerized Stack (`docker-compose.yml`)
- Runs three bridged services (`sqlserver`, `backend`, `frontend`) with `sqlserver_data` named volume and Nginx proxying `/api/*` from port `3000` to `backend:5000`.

---

## 9. Core Business & Security Workflow Diagrams

### 9.1 KYC Upload, Private Vault & Compliance Verification

```mermaid
sequenceDiagram
    participant C as Customer
    participant API as KycController / KycService
    participant Vault as Backblaze B2 / AWS S3
    participant Staff as SupportAgent / Admin

    C->>API: POST /api/kyc/upload (PDF/JPEG/PNG <= 10MB)
    API->>API: Validate extension, MIME, magic bytes & quotas (10/user, 500MB)
    API->>Vault: PutObject kyc/{customerId}/{docId}_{guid}.{ext}
    Vault-->>API: Stored privately
    API-->>C: 201 Created (PendingVerification)
    Staff->>API: GET /api/kyc/{id}/download-url
    API-->>Staff: 200 OK (15-min Presigned URL)
    Staff->>Vault: HTTPS GET Presigned URL
    Vault-->>Staff: Document stream
    Staff->>API: PATCH /api/kyc/{id}/review (Verified)
    API->>API: Advance CustomerProfile.KycTier -> Tier1_BasicVerified
```

### 9.2 Product Application Underwriting & Support Ticket Triage

```mermaid
flowchart LR
    P["Customer Selects Product"] --> S["POST /api/applications (Submitted)"]
    S --> R{"Agent / Admin Review"}
    R -->|"UnderReview"| U["UnderReview"]
    U --> R
    R -->|"Approve + ReviewNotes"| AP["Approved (DecisionAt Set)"]
    R -->|"Reject + ReviewNotes"| RJ["Rejected (DecisionAt Set)"]
```

```mermaid
flowchart LR
    O["Open (Customer Created)"] -->|"SupportAgent Claim"| IP["In_Progress"]
    IP -->|"Agent Replies"| PC["Pending_Customer"]
    PC -->|"Customer Replies"| IP
    IP -->|"Agent/Admin Updates Status"| RS["Resolved / Closed"]
    O -->|"Admin Reassigns"| IP
```

---

**Previous:** [01 — Project Overview](01_PROJECT_OVERVIEW.md) | **Next:** [03 — Technology Stack](03_TECHNOLOGY_STACK.md)
