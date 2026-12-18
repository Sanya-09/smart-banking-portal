# Smart Banking Portal — Executive Summary

**Wealth Management Onboarding, KYC Compliance & Customer Support Platform**

- **Prepared By:** Sanya Agarwal
- **Live Portal:** `https://smart-banking-portal.onrender.com`
- **Live API:** `https://smart-banking-api-4dr6.onrender.com`
- **Repository:** `https://github.com/Sanya-09/smart-banking-portal` (`main`)

---

## 1. Introduction & Problem Statement

Digital wealth platforms require seamless coordination across investment product onboarding, Know Your Customer (KYC) document verification, underwriting decisions, and high-touch client servicing. When these steps live in separate tools or rely on unencrypted email attachments and raw database file storage, operations slow down and security exposure increases.

The **Smart Banking Portal** solves this fragmentation by unifying client onboarding, private identity document storage, officer underwriting, and agent/admin support operations inside a single role-based platform.

---

## 2. Solution & Key Capabilities

The platform delivers three distinct, permission-isolated experiences over a unified API and database:

1. **Customer Portal:** Self-service registration, investment suitability profiling (`RiskTolerance`, annual income, occupation), wealth product catalog browsing (`4` active products), product application submission and live status tracking, private KYC document upload/retrieval, and threaded support tickets.
2. **Support Agent Portal:** Live ticket queue triage, case claiming, Client 360 Context (suitability profile, active applications, KYC records, and prior inquiries in one screen), conversation replies, and KYC compliance verification (promoting verified clients from `Tier0_Unverified` to `Tier1_BasicVerified`).
3. **Administrator Portal:** Organization-wide metrics dashboard, staff workload monitoring, cross-agent ticket reassignment, final application underwriting (`Approved` / `Rejected` with audit timestamps and notes), and privileged KYC compliance governance.

---

## 3. Architecture & Technology Highlights

Built for modularity, cloud portability, and clean separation of concerns:

- **Backend:** **ASP.NET Core 8** following **Clean Architecture** (`Domain`, `Application`, `Infrastructure`, `API`, `Tests`).
- **Frontend:** **React 18 + TypeScript + Vite + Tailwind CSS**, using Axios with automatic token refresh and role-guarded client routing (`ProtectedRoute`).
- **Dual Database Support:** **Entity Framework Core 8** supporting both **PostgreSQL** (`Npgsql`, running live on **Neon Serverless PostgreSQL** in Singapore) and **Microsoft SQL Server** (preserved via separate migrations and Docker Compose).
- **Private Object Storage:** **AWSSDK.S3** targeting a private **Backblaze B2** vault in the free public demo (with full **AWS S3** support preserved).

```mermaid
flowchart LR
    Users["Customer / Agent / Admin"] -->|"HTTPS"| FE["Render Static Site (React SPA)"]
    Users -->|"HTTPS + JWT + Strict CORS"| API["Render Docker API (.NET 8, Singapore)"]
    API -->|"SSL/TLS Pooled"| DB[("Neon PostgreSQL (Singapore)")]
    API -->|"S3-Compatible + 15m Presign"| B2[("Backblaze B2 Private Bucket")]
```

---

## 4. Security & Reliability Highlights

- **Strong Authentication:** Salted PBKDF2-HMACSHA256 (`100,000` iterations) credential storage paired with `60`-minute JWTs and SHA-256 hashed rotating refresh tokens (`7`-day validity; reuse rejected with `401`).
- **Strict Tenant Isolation & RBAC:** Customers access only their own records (`403` on cross-tenant requests), cannot approve their own KYC documents, and cannot delete `Verified` compliance files. Admin endpoints block Customers and Support Agents (`403`).
- **Private KYC Document Security:** Files (`PDF`, `JPEG`, `PNG`, max `10 MB`) undergo extension, MIME, and binary magic-byte validation, store under non-guessable keys (`kyc/{customerId}/{guid}`), enforce quotas (`10` files/customer, `500 MB` global), and never expose public bucket URLs.
- **Production Hardening:** Startup guards reject missing/placeholder secrets (`SecurityConfigurationValidator`), Swagger returns `404` in Production, CORS restricts access exclusively to the deployed frontend origin, and fixed-window rate limits protect `auth` and `kyc-upload` routes.

---

## 5. Deployment, Testing & Validation Achievements

Deployed publicly on a **strict ₹0/month architecture** (no payment cards on file, `$0` build/usage caps):

- **Automated Backend Tests:** **84 / 84 passing** (`dotnet test`, `0` failures, `0` skipped) covering auth, security, RBAC, workflows, KYC quotas, storage adapters, and AI fail-closed behavior.
- **Frontend Verification:** TypeScript `--noEmit` passed (`0` errors); production Vite bundle compiled `1,683` modules cleanly with zero `localhost` URLs or embedded credentials.
- **Live Cloud Integration:** Verified live Neon PostgreSQL migrations/pooling (`12` tables), Backblaze B2 upload/presigned download (exact SHA-256 match)/private denial (`401`)/deletion (`404`), and **full 3-role live browser acceptance** across `https://smart-banking-portal.onrender.com` with **0** uncaught JavaScript errors.

---

## 6. Current Limitations & Future Scope

In keeping with transparent engineering evaluation:

- **AI Copilot Disabled (`HTTP 503`):** Implemented end-to-end with 11 mocked unit tests, but intentionally disabled in the hosted demo (`AI__ApiKey` unset) to prevent paid LLM charges; the UI displays `"Live AI Provider Key Required"` cleanly.
- **Notifications Schema-Only:** The `Notifications` database table is deployed, while notification creation/retrieval endpoints are planned for a future release.
- **Free-Tier Hosting Behavior & Minor UI Notes:** Render Free sleeps after 15 minutes idle (~45–60s cold wake-up, handled by a `65s` client timeout). Minor staff UI refinements (responsive `1280px` ticket table wrapping, customer column in staff KYC view, and returning `204` instead of `404` on unanalyzed AI polls) are queued next, alongside production migration to always-on cloud compute.
