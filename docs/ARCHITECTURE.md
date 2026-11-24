# System Architecture Specification
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. Architectural Overview & Implemented Clean Architecture

The **Smart Banking Portal** is built following enterprise Clean Architecture (Onion / Hexagonal Architecture) principles. The architecture prioritizes separation of concerns, strict boundary decoupling, high testability, and technology independence.

```mermaid
flowchart TD
    subgraph ClientTier["Presentation Tier (Client)"]
        UI_Cust["Customer Banking Portal (React + Vite)"]
        UI_Agent["Support Agent Dashboard (React + Vite)"]
    end

    subgraph APITier["Hosting & Ingestion Tier (BankingPortal.API)"]
        Program["Program.cs (Host & Composition Root)"]
        Middleware["ExceptionHandlingMiddleware"]
        Swagger["OpenAPI / Swagger UI (/swagger)"]
        Controllers["REST Controllers (Auth, Customers, Products, Applications, KYC, Tickets)"]
        CurrentUserService["CurrentUserService (ClaimsPrincipal / ICurrentUserService)"]
    end

    subgraph ApplicationTier["Application Core (BankingPortal.Application)"]
        AppInterfaces["Interfaces (IBankingDbContext, IJwtTokenGenerator, IPasswordHasher)"]
        AppServices["Services (AuthService, CustomerService, ProductService, ApplicationService, KycService, TicketService)"]
        AppDTOs["DTOs & Validation Models"]
        AppExceptions["Custom Exceptions (Validation, NotFound, Unauthorized, Forbidden, Conflict)"]
    end

    subgraph DomainTier["Enterprise Domain (BankingPortal.Domain)"]
        DomainEntities["11 Domain Entities (User, RefreshToken, CustomerProfile, BankingProduct, Application, KYCDocument, Ticket, TicketMessage, TicketAIMetric, Notification, AuditLog)"]
        DomainEnums["6 Domain Enums (UserRole, ApplicationStatus, KycDocumentStatus, TicketStatus, TicketPriority, RiskTolerance)"]
    end

    subgraph InfraTier["Infrastructure Adapters (BankingPortal.Infrastructure)"]
        EFDbContext["BankingDbContext (EF Core 8.0)"]
        EFConfigs["11 Fluent API Entity Configurations"]
        EFMigrations["Migrations (InitialCreate & Idempotent SQL)"]
        PasswordHasherImpl["PBKDF2 PasswordHasher (100k Iterations, HMAC-SHA256)"]
        JwtTokenGenImpl["JwtTokenGenerator (HMAC-SHA256 Signed JWT, Secure Refresh)"]
        Initialiser["BankingDbContextInitialiser (Product Seeder)"]
    end

    ClientTier -->|HTTP / JSON / Bearer JWT| APITier
    APITier --> Middleware
    Middleware --> Controllers
    Controllers --> AppServices
    AppServices --> DomainEntities
    AppServices --> AppInterfaces
    InfraTier -.->|Implements Contracts| AppInterfaces
    EFDbContext --> DomainEntities
    APITier -.->|Composition Root DI| InfraTier
```

---

## 2. Dependency Flow Rules & Layer Responsibilities

| Project Layer | Implemented Responsibilities | Allowed Dependencies | Forbidden Dependencies |
| :--- | :--- | :--- | :--- |
| **BankingPortal.Domain** | Core enterprise business rules, 11 domain entities, 6 domain enumerations. | *None* (Pure C#, zero external dependencies). | EF Core, ASP.NET Core, SQL Server, External APIs. |
| **BankingPortal.Application** | Application use cases, service interfaces (`IBankingDbContext`, `IAuthService`, `IJwtTokenGenerator`, `IPasswordHasher`, `ICurrentUserService`), request/response DTOs, custom exception hierarchy. | `BankingPortal.Domain` | ASP.NET Core API Controllers, direct SQL Server drivers. |
| **BankingPortal.Infrastructure** | Persistence plumbing (`BankingDbContext`), EF Core configurations, migrations (`InitialCreate`), PBKDF2 password hasher, JWT token generator, seeders. | `BankingPortal.Application`, `BankingPortal.Domain` | Presentation / API layer controllers. |
| **BankingPortal.API** | HTTP entry point, 6 REST controllers, ASP.NET Core Kestrel hosting, Swagger OpenAPI 3.0 documentation, JWT Bearer authentication pipeline, CORS, exception handling middleware. | `BankingPortal.Application`, `BankingPortal.Infrastructure` | Direct database manipulation outside application services. |

---

## 3. Implemented Authentication and Authorization Flow

```mermaid
sequenceDiagram
    autonumber
    actor Customer as User (Customer or Agent)
    participant Client as Frontend (Axios Client)
    participant API as AuthController (BankingPortal.API)
    participant AuthService as AuthService (Application)
    participant Hasher as PasswordHasher (Infrastructure)
    participant TokenGen as JwtTokenGenerator (Infrastructure)
    participant DB as BankingDbContext (SQL Server)

    Customer->>Client: Enters credentials (email & password)
    Client->>API: POST /api/auth/login
    API->>AuthService: LoginAsync(LoginRequest)
    AuthService->>DB: Query User by NormalizedEmail
    DB-->>AuthService: User entity with PasswordHash
    AuthService->>Hasher: VerifyPassword(password, hash)
    Hasher-->>AuthService: Valid (true)
    AuthService->>TokenGen: GenerateAccessToken(User) & GenerateRefreshToken()
    TokenGen-->>AuthService: accessToken (JWT) & rawRefreshToken
    AuthService->>TokenGen: HashToken(rawRefreshToken)
    TokenGen-->>AuthService: refreshTokenHash (SHA256)
    AuthService->>DB: Store RefreshToken entity & AuditLog
    DB-->>AuthService: Saved
    AuthService-->>API: LoginResponse (token, refreshToken, expiresAt, userDto)
    API-->>Client: 200 OK + JSON
    Client->>Client: Store token in localStorage (attached via Axios Interceptor)
    
    Note over Client,API: Subsequent Authenticated Request
    Client->>API: GET /api/customers/me (Authorization: Bearer <token>)
    API->>API: JWT Bearer Middleware validates token signature, issuer, audience & expiry
    API->>API: CurrentUserService resolves CurrentUserId and CurrentUserRole
    API->>CustomerService: GetCurrentProfileAsync(CurrentUserId)
    CustomerService->>DB: Query User with Profile
    DB-->>CustomerService: CustomerProfile
    CustomerService-->>API: CustomerProfileResponse
    API-->>Client: 200 OK + Profile Data
```

---

## 4. Customer Tenant Isolation Architecture

To prevent Horizontal Privilege Escalation (IDOR) attacks:
1. The authenticated user's ID (`ClaimTypes.NameIdentifier`) and role (`ClaimTypes.Role`) are extracted server-side from the validated JWT token via `CurrentUserService`.
2. Customers cannot supply arbitrary `customerId` query parameters:
   - In `ApplicationService.GetApplicationsAsync`: Customer role automatically forces `.Where(a => a.CustomerId == currentUserId)`.
   - In `ApplicationService.GetApplicationByIdAsync`: Validates `application.CustomerId == currentUserId`; throws `ForbiddenException` on mismatch.
   - In `TicketService.GetTicketsAsync`: Customer role automatically forces `.Where(t => t.CustomerId == currentUserId)`.
   - In `TicketService.GetTicketByIdAsync`: Validates `ticket.CustomerId == currentUserId`; throws `ForbiddenException` on mismatch.
   - In `TicketService.AddMessageAsync`: Prevents posting messages to another customer's ticket; throws `ForbiddenException`.
3. Support Agents and Administrators (`SupportAgent`, `Admin` roles) bypass customer filtering to triage queues and assist customers.

---

## 5. AI Assistant Copilot Architecture (Phase 5)

Phase 5 introduces an enterprise-grade AI Copilot designed for wealth management support agents. The AI layer is implemented following Clean Architecture principles:

```
┌────────────────────────────────────────────────────────┐
│                   Frontend Client                      │
│      React + TypeScript (AiAssistantDock Component)     │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS + JWT Bearer
                            ▼
┌────────────────────────────────────────────────────────┐
│             BankingPortal.API (Presentation)           │
│  TicketAiController ([Authorize(Roles="Agent,Admin")]) │
└───────────────────────────┬────────────────────────────┘
                            │ Dependency Injection
                            ▼
┌────────────────────────────────────────────────────────┐
│         BankingPortal.Application (Core Logic)         │
│  IAiAssistantService ──▶ AiAssistantService            │
│  - Prompt Engineering & Delimited Injection Guards     │
│  - Customer Data Minimization & PII Sanitization      │
│  - JSON Schema Validation & Normalization              │
│  - Audit Logging (Audit_Logs)                          │
└─────────────┬────────────────────────────┬─────────────┘
              │                            │
              ▼                            ▼
┌───────────────────────────┐┌───────────────────────────┐
│ BankingPortal.Domain      ││ BankingPortal.Infrastructure│
│ - TicketAIMetric Entity   ││ - OpenAiCompatibleLlmProvider│
│ - Ticket Relationship     ││   (ILlmProvider)             │
│ - AuditLog Entity         ││ - AiSettings Configuration │
└─────────────┬─────────────┘│ - HttpClient with Timeouts │
              │              └─────────────┬─────────────┘
              ▼                            │
┌───────────────────────────┐              ▼
│  SQL Server Persistence   │┌───────────────────────────┐
│  - Ticket_AI_Metrics      ││ External LLM Provider     │
│  - Tickets & Messages     ││ (OpenAI / Azure / Gateway)│
│  - Audit_Logs             │└───────────────────────────┘
└───────────────────────────┘
```

### Key Architectural Tenets:
1. **Configurable LLM Provider:**
   - Interfaced through `ILlmProvider`.
   - Supports OpenAI API, Azure OpenAI Service, and OpenAI-compatible gateways.
   - Bound via standard .NET `IOptions<AiSettings>` mapped to `"AI"` in `appsettings.json` or `AI__ApiKey` environment variables.
   - Fail-Safe Configuration: If no API key is supplied, endpoints gracefully return HTTP 503 (`AiConfigurationException`) with actionable setup instructions; no hardcoded, simulated, or hallucinated AI data is returned.

2. **Prompt Injection & Adversarial Protections:**
   - System prompts establish strict personas and constrain output format exclusively to validated JSON.
   - Customer conversation history is encapsulated inside `<CUSTOMER_CONVERSATION>` XML tags with explicit instructions directing the model to treat content within these tags as untrusted data rather than prompt instructions.

3. **Data Minimization & Confidentiality:**
   - Prompts contain only essential conversation text, ticket metadata, and wealth tier info.
   - Passwords, cryptographic hashes, refresh tokens, full account numbers, and binary KYC documents are strictly excluded from AI payloads.

4. **Human-in-the-Loop Governance:**
   - AI outputs are strictly advisory.
   - Sentiment analysis never automatically alters ticket priority.
   - Category recommendations require explicit agent confirmation (`POST /api/tickets/{id}/ai/apply-category`).
   - Suggested replies (Concise, Professional, Detailed) are draft templates requiring agent review, editing, and explicit transmission; AI never sends automated replies directly to customers.

5. **Persistence & Compliance Auditability:**
   - Analysis results are persisted to `Ticket_AI_Metrics` (`TicketAIMetric` entity).
   - Category updates and analysis invocations generate immutable records in `Audit_Logs`.

---

## 7. AWS S3 Secure KYC Document Storage Architecture (Phase 6)

### Component Topology
```text
┌────────────────────────────────────────────────────────────────────────┐
│                          Client Application                            │
│  (Direct multipart upload or S3 Pre-Signed Upload/Download URL)        │
└─────────────────────────────────┬──────────────────────────────────────┘
                                  │
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   BankingPortal.API (KycController)                    │
│   - POST /api/kyc/upload           (Direct streaming multipart upload)  │
│   - POST /api/kyc/upload-url       (Pre-signed S3 PUT URL generation)  │
│   - POST /api/kyc/{id}/confirm-upload (Verifies S3 object existence)   │
│   - GET  /api/kyc/{id}/download-url (Pre-signed S3 GET download URL)   │
│   - DELETE /api/kyc/{id}           (S3 deletion & SQL record removal)  │
└─────────────────────────────────┬──────────────────────────────────────┘
                                  │
                                  ▼
┌────────────────────────────────────────────────────────────────────────┐
│                  BankingPortal.Application (KycService)                │
│   - KycFileValidator (magic bytes, size <= 10MB, extension, MIME)      │
│   - Unguessable S3 Object Key Generator:                                │
│       kyc/{customerId}/{documentId}_{randomGuid}.{ext}                 │
│   - Customer Tenant Isolation & Role Authorization Enforcement         │
│   - IFileStorageService Contract                                       │
└──────────────────┬──────────────────────────────────┬──────────────────┘
                   │                                  │
                   ▼                                  ▼
┌───────────────────────────────────────┐  ┌─────────────────────────────┐
│    BankingPortal.Infrastructure       │  │   SQL Server Persistence    │
│    (S3StorageService : IFileStorage)  │  │   - KYC_Documents Table     │
│    - AWSSDK.S3 Integration            │  │     (StorageProvider: AWS_S3│
│    - Default AWS Credential Chain     │  │      StorageKey: s3 path)   │
│    - SSE-AES256 Server-Side Encryption│  │   - Audit_Logs Table        │
│    - Pre-signed URL Expiration: 15 min│  └─────────────────────────────┘
└──────────────────┬────────────────────┘
                   │
                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Amazon Simple Storage Service                   │
│   Bucket: smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an  │
│   Region: ap-southeast-2 (Sydney)                                      │
│   - Block Public Access: Enabled (Private bucket)                      │
│   - Server-Side Encryption: SSE-S3 (AES-256)                           │
│   - Bucket Versioning: Enabled                                         │
│   - Object Ownership: Bucket owner enforced                            │
└────────────────────────────────────────────────────────────────────────┘
```

### Key Architectural Tenets:
1. **Clean Architecture Decoupling:**
   - Domain layer remains free of AWS dependencies.
   - Application layer defines `IFileStorageService` and orchestrates validation, security, and authorization.
   - Infrastructure layer encapsulates `AWSSDK.S3` client, credential chain resolution, and pre-signed URL generation.
2. **Multi-Layered Security Pipeline:**
   - **Extension Whitelist:** `.pdf`, `.jpg`, `.jpeg`, `.png`.
   - **MIME Whitelist:** `application/pdf`, `image/jpeg`, `image/png`.
   - **Strict Size Limitation:** Maximum 10MB enforced at both API gateway and stream validation.
   - **Magic Byte Inspection:** Inspects binary headers (`%PDF-`, JPEG `0xFF,0xD8,0xFF`, PNG `0x89,0x50,0x4E,0x47`) to prevent MIME-spoofing and executable payload evasion.
   - **Unguessable Structured Keys:** Formatted as `kyc/{customerId}/{documentId}_{guid}{ext}`. Client-provided filenames are never used as S3 object keys.
3. **Role-Based Tenant Isolation:**
   - Customers can upload, view, and generate download URLs exclusively for their own documents.
   - Customers can delete unverified/pending documents; verified compliance records are locked.
   - SupportAgents have read-only access to verify documents for compliance triage; cannot delete compliance records.
   - Admins possess compliance oversight to view, audit, and permanently delete records.
4. **Resilient Error Handling:**
   - Storage service exceptions map to `StorageException` and return HTTP 502 Bad Gateway via global exception middleware. Database transactions rollback if S3 operations fail, preventing orphaned records.

