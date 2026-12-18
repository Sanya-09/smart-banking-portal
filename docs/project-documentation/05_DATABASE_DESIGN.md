# 05 — Database Design

---

## Table of Contents

1. [Database Strategy & Dual-Provider Support](#1-database-strategy--dual-provider-support)
2. [Entity Relationship Diagram](#2-entity-relationship-diagram)
3. [Tables, Fields & Constraints](#3-tables-fields--constraints)
4. [EF Core Migrations & Schema Management](#4-ef-core-migrations--schema-management)
5. [Seeded Data Behavior](#5-seeded-data-behavior)

---

## 1. Database Strategy & Dual-Provider Support

The persistence layer uses **Entity Framework Core 8.0.11** and supports two relational engines selected at startup via `Database__Provider` (evaluated by `SecurityConfigurationValidator.ResolveDatabaseProvider`):

| Provider | Package | Context Class | Migrations Namespace / Path | Primary Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **PostgreSQL** (`PostgreSQL` / `Postgres` / `Npgsql`) | `Npgsql.EntityFrameworkCore.PostgreSQL` `8.0.11` | `PostgresBankingDbContext` | `Persistence/PostgresMigrations/` (`20261217085448_InitialPostgresCreate`) | Live Render + Neon Free cloud deployment (PostgreSQL 18.7, `SslMode.Require`, retry up to 6 times / 10s). |
| **SQL Server** (`SqlServer`, default) | `Microsoft.EntityFrameworkCore.SqlServer` `8.0.11` | `BankingDbContext` | `Persistence/Migrations/` (`20261121100846_InitialCreate`) | Local Windows/macOS SQL Server and Docker Compose Azure SQL Edge (`sqlserver`). |

`SecurityConfigurationValidator.NormalizeConnectionStringForProvider` automatically parses `postgresql://` / `postgres://` URIs into Npgsql keyword/value format with `SslMode = SslMode.Require`, `TrustServerCertificate = true`, and `Timeout = 60` (accommodating Neon free-compute wake-ups).

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    Users ||--o| CustomerProfiles : "has profile"
    Users ||--o{ RefreshTokens : "owns tokens"
    Users ||--o{ Applications : "submits"
    Users ||--o{ KYCDocuments : "uploads"
    Users ||--o{ Tickets : "opens"
    Users ||--o{ TicketMessages : "sends"
    Users ||--o{ Notifications : "receives"
    Users ||--o{ AuditLogs : "triggers"
    BankingProducts ||--o{ Applications : "receives"
    Applications ||--o{ KYCDocuments : "links optional"
    Tickets ||--o{ TicketMessages : "contains"
    Tickets ||--o| TicketAIMetrics : "has analysis"

    Users {
        uuid Id PK
        string Email
        string NormalizedEmail UK
        string PasswordHash
        string FullName
        string Role
        bool IsActive
    }
    CustomerProfiles {
        uuid Id PK
        uuid UserId FK
        string Country
        string RiskTolerance
        string KycTier
        decimal AnnualIncome
    }
    BankingProducts {
        uuid Id PK
        string Code UK
        string Name
        string Category
        decimal MinimumDeposit
        decimal InterestRate
        bool IsActive
    }
    Applications {
        uuid Id PK
        uuid CustomerId FK
        uuid ProductId FK
        uuid ReviewedByAgentId FK
        string ApplicationNumber UK
        decimal RequestedAmount
        string Status
        datetime SubmittedAt
        datetime DecisionAt
    }
    KYCDocuments {
        uuid Id PK
        uuid CustomerId FK
        uuid ApplicationId FK
        string DocumentType
        string StorageProvider
        string StorageKey
        long FileSizeBytes
        string Status
    }
    Tickets {
        uuid Id PK
        uuid CustomerId FK
        uuid AssignedAgentId FK
        string TicketNumber UK
        string Subject
        string Priority
        string Status
    }
    TicketMessages {
        uuid Id PK
        uuid TicketId FK
        uuid SenderId FK
        string SenderRole
        string MessageText
        datetime SentAt
    }
    TicketAIMetrics {
        uuid Id PK
        uuid TicketId UK
        string SentimentLabel
        decimal SentimentScore
        string ModelVersion
    }
    RefreshTokens {
        uuid Id PK
        uuid UserId FK
        string TokenHash
        datetime ExpiresAt
        bool IsRevoked
    }
    Notifications {
        uuid Id PK
        uuid UserId FK
        string Title
        string Type
        bool IsRead
    }
    AuditLogs {
        uuid Id PK
        uuid UserId FK
        string Action
        string EntityName
        string EntityId
        datetime Timestamp
    }
```

---

## 3. Tables, Fields & Constraints

Defined across `UserConfigurations.cs`, `ProductAndAppConfigurations.cs`, and `SupportAndSystemConfigurations.cs`:

| Table | Primary Key | Foreign Keys & Delete Behavior | Unique / Composite Indexes |
| :--- | :--- | :--- | :--- |
| **`Users`** | `Id` (`Guid`) | — | `IX_Users_NormalizedEmail` (**Unique** on `NormalizedEmail`, max 256) |
| **`CustomerProfiles`** | `Id` (`Guid`) | `UserId -> Users.Id` (`Cascade`) | 1:1 with `Users`; `AnnualIncome` precision `(18,2)`; `RiskTolerance` stored as string |
| **`RefreshTokens`** | `Id` (`Guid`) | `UserId -> Users.Id` (`Cascade`) | `IX_RefreshTokens_TokenHash` on `TokenHash` |
| **`BankingProducts`** | `Id` (`Guid`) | — | `IX_BankingProducts_Code` (**Unique** on `Code`, max 50); `MinimumDeposit` `(18,2)`, `InterestRate` `(5,2)` |
| **`Applications`** | `Id` (`Guid`) | `CustomerId -> Users.Id` (`Restrict`), `ProductId -> BankingProducts.Id` (`Restrict`), `ReviewedByAgentId -> Users.Id` (`Restrict`, nullable) | `IX_Applications_ApplicationNumber` (**Unique**), `IX_Applications_CustomerId_Status`, `IX_Applications_Status_SubmittedAt` |
| **`KYC_Documents`** | `Id` (`Guid`) | `CustomerId -> Users.Id` (`Restrict`), `ApplicationId -> Applications.Id` (`SetNull`, nullable) | `IX_KYCDocuments_CustomerId`; `StorageKey` max 500 |
| **`Tickets`** | `Id` (`Guid`) | `CustomerId -> Users.Id` (`Restrict`), `AssignedAgentId -> Users.Id` (`Restrict`, nullable) | `IX_Tickets_TicketNumber` (**Unique**), `IX_Tickets_CustomerId_Status`, `IX_Tickets_Status_Priority_CreatedAt` |
| **`TicketMessages`** | `Id` (`Guid`) | `TicketId -> Tickets.Id` (`Cascade`), `SenderId -> Users.Id` (`Restrict`) | `IX_TicketMessages_TicketId_SentAt` |
| **`Ticket_AI_Metrics`** | `Id` (`Guid`) | `TicketId -> Tickets.Id` (`Cascade`) | `IX_TicketAIMetrics_TicketId` (**Unique**); `SentimentScore` precision `(4,3)` |
| **`Notifications`** | `Id` (`Guid`) | `UserId -> Users.Id` (`Cascade`) | `IX_Notifications_UserId_IsRead` *(Table deployed; service/UI endpoints not implemented)* |
| **`AuditLogs`** | `Id` (`Guid`) | `UserId -> Users.Id` (`SetNull`, nullable) | `IX_AuditLogs_UserId_Timestamp` |

*Note:* All enum properties (`User.Role`, `CustomerProfile.RiskTolerance`, `Application.Status`, `KYCDocument.Status`, `Ticket.Priority`, `Ticket.Status`) are configured with `.HasConversion<string>()` (`maxLength: 50`) for human-readable persistence in SQL tables.

---

## 4. EF Core Migrations & Schema Management

- **SQL Server Initial Migration:** `20261121100846_InitialCreate` creates all 11 tables + `__EFMigrationsHistory` using SQL Server column types (`uniqueidentifier`, `nvarchar`, `decimal(18,2)`, `bit`, `datetime2`).
- **PostgreSQL Initial Migration:** `20261217085448_InitialPostgresCreate` creates identical logical tables + `__EFMigrationsHistory` using PostgreSQL native types (`uuid`, `character varying`, `numeric(18,2)`, `boolean`, `timestamp with time zone`).
- **Execution Safety:** `BankingDbContextInitialiser.InitialiseAsync()` invokes `MigrateAsync()` only on relational providers (`IsRelational()`) and gracefully logs/skips EF InMemory contexts used in unit tests. On Neon, initial DDL migration was applied cleanly via the direct connection string (`NEON_DIRECT_URL`), while runtime container starts check `__EFMigrationsHistory` over the pooled connection string (`NEON_POOLED_URL`) with zero pending migrations.

---

## 5. Seeded Data Behavior

Implemented in `BankingDbContextInitialiser.SeedAsync()`:

1. **Wealth Products (Seeded if `BankingProducts` is empty):**
   - `WM-ADVISORY-PREMIER` — *Premier Wealth Advisory Portfolio* (`Advisory`, Min `$100,000.00`, `6.85%`)
   - `WM-FIXED-DEP-12M` — *12-Month High-Yield Term Deposit* (`FixedDeposit`, Min `$25,000.00`, `5.25%`)
   - `WM-GROWTH-ESG` — *Global Sustainable Growth Portfolio* (`Equities`, Min `$10,000.00`, `7.40%`)
   - `WM-CREDIT-LINE` — *Secured Wealth Line of Credit* (`Lending`, Min `$50,000.00`, `4.75%`)
2. **Staff Accounts (Environment-Driven Only):**
   - Seeded Support Agent (`UserRole.SupportAgent`, `<seeded-agent-email>`) is created **only** if missing and `Seed:AgentPassword` (`Seed__AgentPassword`) is configured.
   - Seeded Administrator (`UserRole.Admin`, `<seeded-admin-email>`) is created **only** if missing and `Seed:AdminPassword` (`Seed__AdminPassword`) is configured.
   - No hardcoded fallback staff passwords exist in code.

---

**Previous:** [04 — Features and Modules](04_FEATURES_AND_MODULES.md) | **Next:** [06 — API Reference](06_API_REFERENCE.md)
