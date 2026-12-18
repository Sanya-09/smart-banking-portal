# Smart Banking Portal

**Wealth Management Onboarding, Private KYC Compliance Vault & Multi-Role Support Platform**

[![Backend](https://img.shields.io/badge/Backend-ASP.NET%20Core%208%20%7C%20Clean%20Architecture-163A5F.svg)](#7-high-level-architecture)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%7C%20TypeScript%20%7C%20Vite-teal.svg)](#6-technology-stack)
[![Database](https://img.shields.io/badge/Database-Neon%20PostgreSQL%20%7C%20SQL%20Server-blue.svg)](#9-database--storage-overview)
[![Storage](https://img.shields.io/badge/Object%20Storage-Backblaze%20B2%20%7C%20AWS%20S3-orange.svg)](#9-database--storage-overview)
[![Tests](https://img.shields.io/badge/Backend%20Tests-84%2F84%20Passed-success.svg)](#14-testing-instructions--verified-results)

- **Live Web Application:** https://smart-banking-portal.onrender.com
- **Live Backend Health Endpoint:** https://smart-banking-api-4dr6.onrender.com/health
- **GitHub Repository:** https://github.com/Sanya-09/smart-banking-portal

---

## 1. Introduction

The **Smart Banking Portal** is a full-stack wealth management onboarding, Know Your Customer (KYC) document compliance, product underwriting, and client support platform built with **ASP.NET Core 8** (Clean Architecture) and **React 18 + TypeScript**. It unifies self-service client onboarding, private S3-compatible document storage, role-isolated staff servicing, and administrative underwriting oversight into a single containerized web application.

---

## 2. Problem Statement

Digital wealth platforms often fragment client onboarding across disconnected systems:
- Product applications, suitability assessments, identity documents, and support inquiries sit in separate tools.
- Handling KYC documents via email or storing binary files directly inside SQL tables creates security and backup-bloat risks.
- Support agents lack real-time visibility into a client's risk tolerance, active applications, and KYC tier while answering tickets.
- Hardcoding a single cloud database or storage vendor limits portability between local/enterprise SQL Server + AWS S3 and zero-cost cloud demonstrations.

---

## 3. Key Objectives

1. Deliver isolated, role-governed workspaces for **Customers**, **Support Agents**, and **Administrators**.
2. Enforce stateless JWT Bearer authentication with SHA-256 refresh token rotation, PBKDF2 credential hashing, and strict customer tenant isolation.
3. Protect sensitive KYC documents using private object storage, magic-byte validation, storage quotas, and 15-minute presigned URLs.
4. Maintain dual database portability (**PostgreSQL** and **Microsoft SQL Server**) and dual S3 storage support (**Backblaze B2** and **AWS S3**) purely via configuration.
5. Validate system behavior with automated unit/integration tests, TypeScript checks, container builds, and 3-role live browser acceptance testing.

---

## 4. Main Features

- **Customer Suitability & Registration:** Self-service registration initializing a `CustomerProfile` (`Tier0_Unverified`, `RiskTolerance.Moderate`) with editable income, occupation, address, and risk profile.
- **Wealth Product Catalog & Underwriting:** 4 seeded active wealth products, minimum-deposit validation, application status tracking (`Submitted` -> `UnderReview` -> `Approved` / `Rejected`), and officer review notes with decision timestamps.
- **Private KYC Document Vault:** Supports `.pdf`, `.jpg`, `.jpeg`, `.png` (`<= 10 MB`), verifies file extensions, MIME types, and binary magic bytes, enforces quotas (`10` docs/customer, `500 MB` global), blocks customers from verifying their own documents or deleting `Verified` records, and automatically promotes verified clients to `Tier1_BasicVerified`.
- **Support Tickets & Customer 360 Context:** Threaded inquiries, queue claiming (`Open` -> `In_Progress`), status/priority management, Customer 360 sidebar context, Admin workload metrics, and cross-agent ticket reassignment.
- **Configurable AI Copilot Adapter:** Implemented in `AiAssistantService` + `OpenAiCompatibleLlmProvider` + `AiAssistantDock` (passing 11 mocked unit tests); intentionally disabled in the free live demo when `AI__ApiKey` is blank (returns fail-closed `HTTP 503`).

---

## 5. User Roles

| Role | Access Scope | Primary Capabilities |
| :--- | :--- | :--- |
| **`Customer`** | Own records only (`403` cross-tenant) | Manage suitability profile, browse products, submit applications, upload/download/delete own unverified KYC docs, open and reply to support tickets. |
| **`SupportAgent`** | Queue & compliance review (`403` on Admin metrics/assign/delete) | Claim unassigned tickets, view Customer 360 context, reply to inquiries, update ticket status/priority, verify/reject KYC documents, review applications. |
| **`Admin`** | Platform-wide oversight | View system ticket metrics (`/api/admin/metrics`), view staff workloads (`/api/admin/agents`), reassign tickets, finalize application approvals/rejections, delete any KYC record. |

---

## 6. Technology Stack

- **Backend:** `.NET 8.0`, ASP.NET Core Web API, Entity Framework Core `8.0.11`, Swashbuckle `6.6.2`, `AWSSDK.S3` `3.7.410.1`, xUnit `2.9.2`
- **Frontend:** React `18.3.1`, TypeScript `5.6.3`, Vite `6.0.7`, React Router `6.28.1`, Axios `1.7.9`, Tailwind CSS `3.4.17`, Lucide React, Recharts
- **Databases:** `Npgsql.EntityFrameworkCore.PostgreSQL` `8.0.11` (live on Neon PostgreSQL 18.7) & `Microsoft.EntityFrameworkCore.SqlServer` `8.0.11`
- **Object Storage:** Backblaze B2 (S3-compatible private bucket in live demo) & AWS S3 (`ap-southeast-2` preserved)
- **Containers & Cloud Hosting:** Multi-stage Docker (`backend/Dockerfile`, `frontend/Dockerfile`), Nginx `1.27-alpine`, Docker Compose, Render Free Tier

---

## 7. High-Level Architecture

```mermaid
flowchart LR
    Users["Browser (Customer / Agent / Admin)"] -->|"HTTPS SPA"| FE["Render Static Site / Nginx (React 18 + Vite)"]
    Users -->|"HTTPS REST + Bearer JWT"| API["Render Docker Web Service (ASP.NET Core 8)"]
    FE -.->|"VITE_API_BASE_URL"| API
    API -->|"Npgsql TLS / SqlClient (EF Core 8)"| DB[("Neon PostgreSQL / SQL Server")]
    API -->|"AWSSDK.S3 + 15m Presign"| Vault[("Backblaze B2 / AWS S3 Private Bucket")]
    Users -->|"15-min Presigned HTTPS GET"| Vault
```

---

## 8. Application Modules & Repository Structure

```text
smart-banking-portal/
├── backend/
│   ├── BankingPortal.Domain/           # 11 entities (User, CustomerProfile, Application, KYCDocument, Ticket, etc.) & 6 enums
│   ├── BankingPortal.Application/      # Business services, DTOs, interfaces, KycFileValidator & KycQuotaSettings
│   ├── BankingPortal.Infrastructure/   # BankingDbContext (SQL Server), PostgresBankingDbContext, S3StorageService, Security, AI
│   ├── BankingPortal.API/              # 9 REST controllers, ExceptionHandlingMiddleware, rate limiting, CORS, /health
│   ├── BankingPortal.Tests/            # xUnit test suite (84 passing tests)
│   └── Dockerfile                      # Non-root .NET 8 production image tuned for 512 MB RAM containers
├── frontend/
│   ├── src/api/                        # Axios client (65s timeout + refresh interceptor) & typed resource modules
│   ├── src/components/                 # Navbar, Sidebar, CustomerLayout, AiAssistantDock, common UI primitives
│   ├── src/pages/                      # auth/, customer/, agent/, admin/ views
│   ├── src/routes/                     # AppRoutes.tsx & role-enforced ProtectedRoute.tsx
│   ├── public/_redirects               # SPA fallback rule (/* /index.html 200)
│   ├── nginx.conf                      # Nginx SPA routing, security headers & /api reverse proxy
│   └── Dockerfile                      # Multi-stage Node 20 -> Nginx 1.27 image
├── docs/
│   ├── project-documentation/          # 13-chapter comprehensive technical documentation package
│   ├── SMART_BANKING_PORTAL_EXECUTIVE_SUMMARY.md
│   └── INCEDO_*.md                     # Demonstration script, timed flow & recording checklist
├── docker-compose.yml                  # Local SQL Server + API + Nginx stack
├── render.yaml                         # Render Free deployment Blueprint reference
└── .env.example                        # Environment placeholder template (no secrets)
```

---

## 9. Database & Storage Overview

- **Relational Tables (11 Domain Tables + `__EFMigrationsHistory`):** `Users`, `CustomerProfiles`, `RefreshTokens`, `BankingProducts`, `Applications`, `KYC_Documents`, `Tickets`, `TicketMessages`, `Ticket_AI_Metrics`, `Notifications` *(schema-only)*, and `AuditLogs`.
- **Dual Provider Switching:** Controlled via `Database__Provider` (`PostgreSQL` or `SqlServer`). Separate EF Core migrations live under `Persistence/PostgresMigrations/` (`InitialPostgresCreate`) and `Persistence/Migrations/` (`InitialCreate`).
- **Private KYC Storage (`S3StorageService`):** Objects are stored with opaque keys (`kyc/{customerId}/{docId}_{guid}.{ext}`) inside a private bucket with anonymous/public access denied (`401`/`403`) and served strictly via 15-minute presigned URLs.

---

## 10. Security Features

- **PBKDF2 Password Hashing:** `100,000` iterations of HMAC-SHA256 with unique 16-byte salts and constant-time comparison (`PasswordHasher`).
- **JWT + Refresh Token Rotation:** 60-minute `HMAC-SHA256` access tokens + single-use 64-byte opaque refresh tokens stored as SHA-256 hashes (`RefreshTokens`); reuse of revoked tokens returns `401`.
- **Production Startup Validation:** `SecurityConfigurationValidator` aborts startup in `Production` if `Jwt__Secret` (`>= 32` chars) or `ConnectionStrings__DefaultConnection` is missing or contains placeholder text.
- **API Hardening:** Swagger UI & OpenAPI JSON return `404` when `Swagger__Enabled=false`; CORS allows only configured frontend origin(s); fixed-window rate limits throttle `auth` (`20/min`) and `kyc-upload` (`15/min`).
- **Staff Account Safety:** `agent.marcus` and `admin.elena` accounts are seeded only if `Seed__AgentPassword` / `Seed__AdminPassword` environment variables are provided; zero demo staff passwords exist in the production frontend bundle.

---

## 11. Local Setup Instructions

### Prerequisites
- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Node.js 20 LTS](https://nodejs.org/)
- [Docker Engine & Docker Compose](https://www.docker.com/) (optional for containerized SQL Server + full stack)

### Option A: Docker Compose (Recommended Local Full Stack)
```bash
cp .env.example .env
# Edit .env with your own local DB password and a 32+ char random JWT secret
docker compose up --build -d
```
- Frontend (Nginx): `http://localhost:3000`
- Backend API: `http://localhost:5001` (health check: `http://localhost:5001/health`)

### Option B: Run Backend & Frontend Locally
```bash
# Terminal 1 — Backend API (binds http://localhost:5001 by default)
dotnet run --project backend/BankingPortal.API/BankingPortal.API.csproj --launch-profile http

# Terminal 2 — Frontend Dev Server (binds http://localhost:3000)
cd frontend
npm ci
npm run dev
```

---

## 12. Environment Variable Configuration (Placeholders Only)

Refer to [`.env.example`](.env.example) and [`frontend/.env.example`](frontend/.env.example). Never commit `.env` or `.env.*.local` files.

```env
ASPNETCORE_ENVIRONMENT=Production
Database__Provider=PostgreSQL
ConnectionStrings__DefaultConnection=postgresql://<db_user>:<db_password>@<db_host>/<db_name>?sslmode=require
Jwt__Secret=<cryptographically-random-secret-minimum-32-chars>
Jwt__Issuer=SmartBankingPortalAPI
Jwt__Audience=SmartBankingPortalClients
Seed__AgentPassword=<strong-unique-agent-password>
Seed__AdminPassword=<strong-unique-admin-password>
Swagger__Enabled=false
CORS_ALLOWED_ORIGINS=https://smart-banking-portal.onrender.com

# Storage: Backblaze B2 S3-compatible override (leave ServiceUrl empty for default AWS S3)
AWS__BucketName=<private-bucket-name>
AWS__Region=us-west-004
AWS__ServiceUrl=https://s3.us-west-004.backblazeb2.com
AWS__ForcePathStyle=true
AWS_ACCESS_KEY_ID=<storage-key-id>
AWS_SECRET_ACCESS_KEY=<storage-application-key>
KYC__MaxDocumentsPerCustomer=10
KYC__MaxGlobalStorageBytes=524288000

# Optional AI Provider (leave blank to keep AI Copilot safely disabled at HTTP 503)
AI__ApiKey=
```

---

## 13. Database Migration Instructions

`Program.cs` executes `Database.MigrateAsync()` automatically at startup for relational providers (`SqlServer` or `PostgreSQL`). To scaffold new migrations:

```bash
# SQL Server migration
dotnet ef migrations add <MigrationName> \
  --context BankingDbContext \
  --project backend/BankingPortal.Infrastructure \
  --startup-project backend/BankingPortal.API \
  --output-dir Persistence/Migrations

# PostgreSQL migration
Database__Provider=PostgreSQL dotnet ef migrations add <MigrationName> \
  --context PostgresBankingDbContext \
  --project backend/BankingPortal.Infrastructure \
  --startup-project backend/BankingPortal.API \
  --output-dir Persistence/PostgresMigrations
```

---

## 14. Testing Instructions & Verified Results

```bash
# Run full backend xUnit suite (unit + integration)
dotnet test backend/BankingPortal.sln --no-restore --verbosity normal

# Run frontend TypeScript check and production Vite build
./frontend/node_modules/.bin/tsc -p frontend/tsconfig.json --noEmit
npm --prefix frontend run build
```

### Verified Verification Summary
- **Backend Automated Tests:** **84 / 84 PASSED** (`0` failed, `0` skipped) covering auth, JWT rotation, RBAC, tenant isolation, underwriting & KYC review workflows, file validation & quotas, AWS S3 / Backblaze B2 client config, AI fail-closed behavior (`503`), and relational schema verification.
- **Frontend TypeScript & Build:** `tsc --noEmit` (`0` errors) and Vite production bundle (`1,683` modules compiled cleanly).
- **Live Cloud Integration & Browser Acceptance:** Verified against live Neon PostgreSQL, private Backblaze B2 (SHA-256 download verification + anonymous `401` denial + delete `404`), and live Render URLs across Customer, Support Agent, and Admin browser sessions (`0` uncaught JS errors, `0` unexpected failed HTTP requests).

---

## 15. Deployment Architecture (₹0/Month Cloud Demo)

- **Frontend:** Render Free Static Site (`smart-banking-portal`, Root: `frontend/`, `npm ci && npm run build`, SPA rewrite `/* -> /index.html`) -> https://smart-banking-portal.onrender.com
- **Backend:** Render Free Docker Web Service (`smart-banking-api`, Singapore, `0.1 CPU`, `512 MB RAM`, Health Check `/health`) -> https://smart-banking-api-4dr6.onrender.com/health
- **Database:** Neon Free PostgreSQL (`SmartBankingPortalDb`, AWS Singapore `ap-southeast-1`, PgBouncer pooled TLS connection)
- **Object Storage:** Backblaze B2 private bucket (`us-west-004`, `$0.00` hard usage caps, bucket-scoped Read/Write key)

---

## 16. Detailed Documentation Index

- **Executive Summary:** [`docs/SMART_BANKING_PORTAL_EXECUTIVE_SUMMARY.md`](docs/SMART_BANKING_PORTAL_EXECUTIVE_SUMMARY.md)
- **Complete 13-Chapter Reference:** [`docs/project-documentation/README.md`](docs/project-documentation/README.md)
  - [01 Overview](docs/project-documentation/01_PROJECT_OVERVIEW.md) | [02 Architecture](docs/project-documentation/02_SYSTEM_ARCHITECTURE.md) | [03 Tech Stack](docs/project-documentation/03_TECHNOLOGY_STACK.md) | [04 Features](docs/project-documentation/04_FEATURES_AND_MODULES.md)
  - [05 Database Design](docs/project-documentation/05_DATABASE_DESIGN.md) | [06 API Reference](docs/project-documentation/06_API_REFERENCE.md) | [07 Security & RBAC](docs/project-documentation/07_SECURITY_AND_ACCESS_CONTROL.md) | [08 Deployment](docs/project-documentation/08_DEPLOYMENT_AND_CONFIGURATION.md)
  - [09 Testing](docs/project-documentation/09_TESTING_AND_VALIDATION.md) | [10 Limitations & Roadmap](docs/project-documentation/10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md) | [11 User Guide](docs/project-documentation/11_USER_GUIDE.md) | [12 Glossary](docs/project-documentation/12_GLOSSARY_AND_TERMINOLOGY.md)
- **Incedo Presentation Package:** [`docs/INCEDO_DEMO_SCRIPT.md`](docs/INCEDO_DEMO_SCRIPT.md) | [`docs/INCEDO_DEMO_FLOW.md`](docs/INCEDO_DEMO_FLOW.md) | [`docs/INCEDO_DEMO_RECORDING_CHECKLIST.md`](docs/INCEDO_DEMO_RECORDING_CHECKLIST.md) | [`docs/INCEDO_PROJECT_OVERVIEW.md`](docs/INCEDO_PROJECT_OVERVIEW.md)

---

## 17. Known Limitations & Future Scope

1. **AI Copilot Disabled (`HTTP 503`):** Implemented end-to-end (`AiAssistantService`, `TicketAiController`, `AiAssistantDock`) and verified via 11 mocked unit tests, but intentionally unconfigured in the free hosted demo (`AI__ApiKey` unset) to avoid external LLM costs. Live endpoints return an expected `HTTP 503` configuration response.
2. **Notifications Not Implemented:** The `Notifications` table exists in the database schema (`IBankingDbContext.Notifications`), but no service, controller endpoint, or UI feed creates or retrieves notifications yet.
3. **Render Free Cold Starts:** The free Render backend sleeps after 15 minutes of inactivity and takes ~45–60 seconds to wake on the first request (mitigated by a `65,000 ms` Axios timeout).
4. **Minor UI Polish Items Observed in Acceptance Testing:** Right-edge action buttons on `/agent/tickets` and `/admin/tickets` require horizontal scrolling at `1280px` width; staff KYC tables (`KycPage.tsx`) omit a Customer Name/Email column, display `AWS_S3` from the default `StorageProvider` string even when routed to Backblaze B2, and render the `Register KYC Document` button for staff; `AiAssistantDock.tsx` polls `GET /api/tickets/{id}/ai/analysis` on mount, returning `404` for unanalyzed tickets (handled silently in UI).
5. **Future Roadmap:** Notification service & UI bell feed, staff KYC UI & responsive `1280px` queue improvements, `204` response for empty AI analysis polls, and always-on cloud compute deployment for production SLAs.
