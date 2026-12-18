# 03 — Technology Stack

Every technology listed below is directly verified in the repository project files (`*.csproj`, `package.json`, `Dockerfile`, `render.yaml`, and `docker-compose.yml`).

---

## Table of Contents

1. [Backend Stack](#1-backend-stack)
2. [Frontend Stack](#2-frontend-stack)
3. [Database & ORM](#3-database--orm)
4. [Cloud Storage & AI Integration](#4-cloud-storage--ai-integration)
5. [Security & Authentication](#5-security--authentication)
6. [Containerization & Hosting](#6-containerization--hosting)
7. [Testing & Developer Tooling](#7-testing--developer-tooling)

---

## 1. Backend Stack

| Technology | Version / Package | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **C# / .NET** | `.NET 8.0` (`net8.0`) | Core backend platform | Long-Term Support (LTS) release with high throughput, minimal container footprint, and built-in rate limiting/health checks. |
| **ASP.NET Core Web API** | Framework (`Microsoft.NET.Sdk.Web`) | REST API layer | Strong typed routing, built-in DI container, middleware pipeline, and OpenAPI support. |
| **Swashbuckle / OpenAPI** | `Swashbuckle.AspNetCore` `6.6.2`, `Microsoft.OpenApi` `1.6.14` | Swagger UI & spec generation | Interactive developer API testing in Development, gated off by default in Production. |
| **System Rate Limiting** | `Microsoft.AspNetCore.RateLimiting` | Fixed-window request throttling | Zero-dependency built-in protection against credential stuffing (`auth`) and upload abuse (`kyc-upload`). |

---

## 2. Frontend Stack

| Technology | Version | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **React** | `^18.3.1` | UI library | Mature component ecosystem and predictable state management across multi-role workflows. |
| **TypeScript** | `^5.6.3` | Static typing | Strict compile-time contracts aligned with backend DTO interfaces (`frontend/src/types/*.ts`). |
| **Vite** | `^6.0.7` | Build tool & dev server | Fast HMR during development and optimized ES module tree-shaking (`vite build`). |
| **React Router** | `^6.28.1` (`react-router-dom`) | Client-side routing | Declarative nested layouts and role-scoped `ProtectedRoute` guards. |
| **Axios** | `^1.7.9` | HTTP client | Request/response interceptors for seamless JWT injection, 401 refresh queuing, and 65s cold-start timeout. |
| **Tailwind CSS** | `^3.4.17` | Utility styling | Rapid, consistent enterprise banking UI styling with minimal CSS bundle size. |
| **Lucide React** | `^0.469.0` | Iconography | Crisp lightweight SVG icon set. |
| **Recharts** | `^2.15.0` | Data visualization | Composable charts for Agent and Admin operational dashboards. |

---

## 3. Database & ORM

| Technology | Version / Package | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **Entity Framework Core** | `8.0.11` | ORM & Migrations | Type-safe LINQ queries, fluent schema configuration, and versioned migration history (`__EFMigrationsHistory`). |
| **Npgsql EF Core** | `Npgsql.EntityFrameworkCore.PostgreSQL` `8.0.11` | PostgreSQL provider | Enables deployment on serverless free-tier **Neon PostgreSQL 18** (`ap-southeast-1` Singapore) with SSL & retry resilience. |
| **SQL Server EF Core** | `Microsoft.EntityFrameworkCore.SqlServer` `8.0.11` | SQL Server provider | Preserves full enterprise SQL Server / local Azure SQL Edge compatibility (`Persistence/Migrations/`). |

---

## 4. Cloud Storage & AI Integration

| Technology | Version / Details | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **AWS SDK for .NET (S3)** | `AWSSDK.S3` `3.7.410.1` | Object storage client | Standard S3 protocol works seamlessly with both **AWS S3** (`ap-southeast-2`) and S3-compatible **Backblaze B2** (`us-west-004`). |
| **Backblaze B2** | S3-compatible private bucket (`smart-banking-kyc-demo`) | Free-tier persistent KYC vault | Zero-card 10 GB free allowance with `$0` hard usage caps, supporting private objects and 15-minute presigned URLs. |
| **OpenAI-Compatible HTTP Client** | `OpenAiCompatibleLlmProvider` (`IHttpClientFactory`) | AI Copilot adapter | Provider-agnostic JSON chat-completions integration with configurable timeout and graceful `503` fail-closed handling when unconfigured. |

---

## 5. Security & Authentication

| Technology | Package / Mechanism | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **JWT Bearer Auth** | `Microsoft.AspNetCore.Authentication.JwtBearer` `8.0.11` | Stateless API authorization | Standard signed `HMAC-SHA256` claims carrying user ID, email, name, role, and `jti`. |
| **PBKDF2 Password Hashing** | `Microsoft.AspNetCore.Cryptography.KeyDerivation` `8.0.11` | Credential storage | 100,000-iteration HMAC-SHA256 with per-user 128-bit random salt and constant-time comparison (`CryptographicOperations.FixedTimeEquals`). |
| **SHA-256 Token Hashing** | `System.Security.Cryptography.SHA256` | Refresh token storage | Stores hashed opaque 64-byte refresh tokens in `RefreshTokens` rather than raw secrets. |

---

## 6. Containerization & Hosting

| Technology | Details | Role | Why Selected |
| :--- | :--- | :--- | :--- |
| **Docker (Multi-stage)** | `mcr.microsoft.com/dotnet/sdk:8.0` -> `aspnet:8.0`; `node:20-alpine` -> `nginx:1.27-alpine` | Packaging & runtime isolation | Reproducible non-root production containers (`app` user on backend, Nginx reverse proxy on frontend). |
| **Docker Compose** | `docker-compose.yml` | Local multi-container verification | Orchestrates SQL Server + API + Nginx frontend locally on one private bridge network. |
| **Render** | Free Docker Web Service + Free Static Site (`render.yaml`) | Cloud demo hosting | Zero-card ₹0/month hosting with Singapore backend co-located near Neon Singapore and SPA rewrite CDN routing. |

---

## 7. Testing & Developer Tooling

| Technology | Version / Package | Role |
| :--- | :--- | :--- |
| **xUnit** | `xunit` `2.9.2`, `xunit.runner.visualstudio` `2.8.2` | Backend unit & integration test framework |
| **Microsoft.NET.Test.Sdk** | `17.11.1` | Test host execution (`dotnet test`) |
| **EF Core InMemory** | `Microsoft.EntityFrameworkCore.InMemory` `8.0.11` | Fast isolated unit database (`TestDbContextFactory`) |
| **Coverlet** | `coverlet.collector` `6.0.2` | Code coverage instrumentation |
| **EF Core CLI / Tools** | `Microsoft.EntityFrameworkCore.Design` `8.0.11` | Migration generation (`dotnet ef`) |

---

**Previous:** [02 — System Architecture](02_SYSTEM_ARCHITECTURE.md) | **Next:** [04 — Features and Modules](04_FEATURES_AND_MODULES.md)
