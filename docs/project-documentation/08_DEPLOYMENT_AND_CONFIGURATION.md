# 08 — Deployment and Configuration

---

## Table of Contents

1. [Local Development Prerequisites](#1-local-development-prerequisites)
2. [Environment Variable Configuration](#2-environment-variable-configuration)
3. [Database Setup & Migrations](#3-database-setup--migrations)
4. [Docker Build & Compose Stack](#4-docker-build--compose-stack)
5. [Public Free-Tier Cloud Deployment (Render + Neon + Backblaze B2)](#5-public-free-tier-cloud-deployment-render--neon--backblaze-b2)
6. [Health Checks & Verification](#6-health-checks--verification)
7. [Free-Tier Constraints, Cold Starts & Troubleshooting](#7-free-tier-constraints-cold-starts--troubleshooting)

---

## 1. Local Development Prerequisites

- **.NET 8 SDK** (`dotnet --version` >= 8.0)
- **Node.js 20 LTS & npm** (`frontend/`)
- **Docker Engine / Colima + Docker Compose** (optional for full container stack)
- **Relational Database:** Local SQL Server / Azure SQL Edge container **or** PostgreSQL

### Local Source Run
```bash
# Backend (defaults to http://localhost:5001 to avoid macOS AirPlay conflict on 5000)
dotnet run --project backend/BankingPortal.API/BankingPortal.API.csproj --launch-profile http

# Frontend (http://localhost:3000)
cd frontend && npm ci && npm run dev
```

---

## 2. Environment Variable Configuration

Always start from [`.env.example`](../../.env.example) and [`.env.example` (frontend)](../../frontend/.env.example). Never commit `.env` or `.env.*.local` files.

### Backend Key Variables (Placeholders Only)

| Variable | Example / Placeholder | Purpose |
| :--- | :--- | :--- |
| `ASPNETCORE_ENVIRONMENT` | `Production` / `Development` | Enables strict startup validation and disables Swagger in Production. |
| `PORT` | `10000` (Render) | Overrides listening URL to `http://*:${PORT}`. |
| `Database__Provider` | `SqlServer` or `PostgreSQL` | Selects EF Core provider and migration assembly. |
| `ConnectionStrings__DefaultConnection` | `postgresql://user:pass@host/db?sslmode=require` | Required DB connection string. |
| `Jwt__Secret` | `<64-char random hex>` | Required HMAC-SHA256 signing secret (`>= 32` chars). |
| `Jwt__Issuer` / `Jwt__Audience` | `SmartBankingPortalAPI` / `SmartBankingPortalClients` | Token validation issuer/audience. |
| `Seed__AgentPassword` / `Seed__AdminPassword` | `<strong password without #>` | Required on initial boot to seed `agent.marcus` and `admin.elena`. |
| `Swagger__Enabled` | `false` | Keeps Swagger disabled in Production. |
| `CORS_ALLOWED_ORIGINS` | `https://smart-banking-portal.onrender.com` | Comma-separated allowed browser origins. |
| `AWS__Region` | `ap-southeast-2` (AWS) or `us-west-004` (B2) | Object storage region. |
| `AWS__BucketName` | `<private-bucket-name>` | Target private bucket. |
| `AWS__ServiceUrl` | Empty (AWS) or `https://s3.us-west-004.backblazeb2.com` (B2) | Custom S3-compatible endpoint override. |
| `AWS__ForcePathStyle` | `false` (AWS) or `true` (B2) | Path-style addressing for B2. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | `<storage-key-id>` / `<storage-secret>` | Storage credentials (or IAM/ECS default chain on AWS). |
| `KYC__MaxDocumentsPerCustomer` / `KYC__MaxGlobalStorageBytes` | `10` / `524288000` | Free-tier storage protection quotas. |
| `RateLimiting__AuthPermitLimit` / `KycUploadPermitLimit` | `20` / `15` | Fixed-window request limits per minute. |
| `AI__ApiKey` | Empty (disabled) | OpenAI-compatible API key; leave blank for fail-closed `503`. |

### Frontend Variable
- `VITE_API_BASE_URL`: Build-time Vite variable injected during `npm run build`:
  - Docker Compose Nginx proxy: `/api`
  - Local dev default: `http://localhost:5001/api`
  - Render Static Site: `https://smart-banking-api-4dr6.onrender.com/api`

---

## 3. Database Setup & Migrations

- **Automatic Startup Migration:** `Program.cs` calls `BankingDbContextInitialiser.InitialiseAsync()`, executing `Database.MigrateAsync()` automatically when targeting a relational provider.
- **Generating New Migrations (Developers):**
  ```bash
  # SQL Server migration
  dotnet ef migrations add <Name> --context BankingDbContext --project backend/BankingPortal.Infrastructure --startup-project backend/BankingPortal.API --output-dir Persistence/Migrations

  # PostgreSQL migration
  Database__Provider=PostgreSQL dotnet ef migrations add <Name> --context PostgresBankingDbContext --project backend/BankingPortal.Infrastructure --startup-project backend/BankingPortal.API --output-dir Persistence/PostgresMigrations
  ```
- **Neon Best Practice:** Apply schema migrations using the **direct** Neon host (`NEON_DIRECT_URL`), then run application traffic through the PgBouncer **pooled** URI (`NEON_POOLED_URL`).

---

## 4. Docker Build & Compose Stack

- **Backend Dockerfile (`backend/Dockerfile`):** Multi-stage `.NET 8 SDK` publish -> `aspnet:8.0` runtime running as non-root `app` user with workstation GC (`DOTNET_GCServer=0`, `DOTNET_GCHeapHardLimit=14000000`, `DOTNET_GCConserveMemory=9`) tuned for 512 MB containers.
- **Frontend Dockerfile (`frontend/Dockerfile`):** Multi-stage `node:20-alpine` (`npm ci && npm run build`) -> `nginx:1.27-alpine` with `frontend/nginx.conf` security headers, SPA `try_files`, and `/api/` reverse proxy.
- **Local Verification:**
  ```bash
  docker compose up --build -d
  ```
  Exposes Frontend at `http://localhost:3000`, Backend at `http://localhost:5001`, SQL Server at `1433`.

---

## 5. Public Free-Tier Cloud Deployment (Render + Neon + Backblaze B2)

1. **Neon PostgreSQL Free (`SmartBankingPortalDb`, Singapore `ap-southeast-1`):** Holds all 12 tables (`InitialPostgresCreate`), 4 seeded wealth products, and 2 seeded staff accounts; pooled URI injected as `ConnectionStrings__DefaultConnection`.
2. **Backblaze B2 Private Bucket (`smart-banking-kyc-demo`, `us-west-004`):** Configured with hard `$0.00` usage caps (`10 GB` storage, `1 GB/day` download, `2,500` Class B/C ops/day) and a bucket-scoped `Read and Write` application key (`smart-banking-render-kyc`). *(Existing AWS S3 bucket in `ap-southeast-2` remains untouched.)*
3. **Render Backend Web Service (`smart-banking-api`):**
   - Runtime: `Docker` (`Root Directory: backend`, `Dockerfile Path: ./Dockerfile`), Region: `Singapore`, Plan: `Free` (`0.1 CPU`, `512 MB RAM`), Health Check: `/health`.
4. **Render Frontend Static Site (`smart-banking-portal`):**
   - Plan: `Free`, Root Directory: `frontend`, Build Command: `npm ci && npm run build`, Publish Directory: `dist`, Rewrite Rule: `/* -> /index.html` (`200`), `VITE_API_BASE_URL=https://smart-banking-api-4dr6.onrender.com/api`.

---

## 6. Health Checks

- **Backend Liveness/Readiness:** `GET /health` returns HTTP `200` (`Healthy`).
- **Nginx Frontend Container Check:** `GET /health` returns HTTP `200` (`healthy`).

---

## 7. Free-Tier Constraints, Cold Starts & Troubleshooting

- **Render Free Sleep:** Spins down `smart-banking-api` after 15 minutes with no inbound traffic; the next request takes ~45–60 seconds to wake. Frontend `apiClient` sets `timeout: 65000` ms to handle wake-ups cleanly.
- **Render Hobby Workspace Limits (No Card / `$0` Spend Limit):** `750` free instance hours/month, `5 GB/month` outbound bandwidth, `500` build pipeline minutes/month. At limit without a card, Render suspends Free services or pauses builds rather than billing.
- **Troubleshooting Tips:**
  - **Staff Login Fails (`401`) After `.env` Import:** Unquoted `#` characters in `.env` files are treated as comments by Render's bulk importer; avoid `#` in imported secrets.
  - **Nested Route Returns 404 on Refresh:** Confirm both `frontend/public/_redirects` (`/* /index.html 200`) and Render Static Site Rewrite rule (`/* -> /index.html`) are active.
  - **Localhost macOS Port 5000 Error:** macOS AirPlay Receiver occupies port 5000; backend defaults to `5001` locally when `PORT` / `ASPNETCORE_URLS` are unset.

---

**Previous:** [07 — Security and Access Control](07_SECURITY_AND_ACCESS_CONTROL.md) | **Next:** [09 — Testing and Validation](09_TESTING_AND_VALIDATION.md)
