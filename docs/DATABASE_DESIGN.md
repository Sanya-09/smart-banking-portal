# Database Design Specification
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. Overview & Implementation Status

| Attribute | Specification |
| :--- | :--- |
| **Database Engine** | Microsoft SQL Server (2019/2022 / Azure SQL) |
| **ORM** | Entity Framework Core 8.0.11 (`Microsoft.EntityFrameworkCore.SqlServer`) |
| **Status in Phase 2** | **IMPLEMENTED**: DbContext, 11 Domain Entities, 11 Fluent API Configurations, EF Core `InitialCreate` Migration, and Idempotent SQL script (`docs/migrations.sql`). |
| **Connection String** | Configured in `appsettings.json` under `ConnectionStrings:DefaultConnection`. |

---

## 2. Implemented Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "has"
    USERS ||--|| CUSTOMER_PROFILES : "has"
    USERS ||--o{ APPLICATIONS : "submits"
    USERS ||--o{ KYC_DOCUMENTS : "uploads"
    USERS ||--o{ TICKETS : "raises"
    USERS ||--o{ TICKET_MESSAGES : "authors"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "triggers"

    BANKING_PRODUCTS ||--o{ APPLICATIONS : "applied_for"
    APPLICATIONS ||--o{ KYC_DOCUMENTS : "verified_by"
    TICKETS ||--o{ TICKET_MESSAGES : "contains"
    TICKETS ||--o| TICKET_AI_METRICS : "analyzed_by"

    USERS {
        uuid Id PK
        nvarchar Email
        nvarchar NormalizedEmail UK
        nvarchar PasswordHash
        nvarchar FullName
        nvarchar PhoneNumber
        nvarchar Role
        bit IsActive
        datetime2 CreatedAt
        datetime2 UpdatedAt
    }

    CUSTOMER_PROFILES {
        uuid Id PK
        uuid UserId FK
        nvarchar AddressLine1
        nvarchar City
        nvarchar State
        nvarchar PostalCode
        nvarchar Country
        nvarchar Occupation
        decimal AnnualIncome
        nvarchar RiskTolerance
        nvarchar KycTier
        datetime2 UpdatedAt
    }

    BANKING_PRODUCTS {
        uuid Id PK
        nvarchar Code UK
        nvarchar Name
        nvarchar Category
        nvarchar Description
        decimal MinimumDeposit
        decimal InterestRate
        nvarchar Currency
        bit IsActive
        datetime2 CreatedAt
    }

    APPLICATIONS {
        uuid Id PK
        uuid CustomerId FK
        uuid ProductId FK
        nvarchar ApplicationNumber UK
        decimal RequestedAmount
        nvarchar Status
        nvarchar ReviewNotes
        uuid ReviewedByAgentId FK
        datetime2 SubmittedAt
        datetime2 DecisionAt
    }

    KYC_DOCUMENTS {
        uuid Id PK
        uuid CustomerId FK
        uuid ApplicationId FK
        nvarchar DocumentType
        nvarchar StorageProvider
        nvarchar StorageKey
        nvarchar OriginalFileName
        nvarchar ContentType
        bigint FileSizeBytes
        nvarchar Status
        nvarchar RejectionReason
        datetime2 UploadedAt
        datetime2 VerifiedAt
    }

    TICKETS {
        uuid Id PK
        uuid CustomerId FK
        uuid AssignedAgentId FK
        nvarchar TicketNumber UK
        nvarchar Subject
        nvarchar Category
        nvarchar Priority
        nvarchar Status
        datetime2 CreatedAt
        datetime2 ResolvedAt
    }

    TICKET_MESSAGES {
        uuid Id PK
        uuid TicketId FK
        uuid SenderId FK
        nvarchar SenderRole
        nvarchar MessageText
        datetime2 SentAt
    }

    TICKET_AI_METRICS {
        uuid Id PK
        uuid TicketId FK
        nvarchar SummaryText
        nvarchar SentimentLabel
        decimal SentimentScore
        nvarchar RecommendedAction
        nvarchar ModelVersion
        datetime2 GeneratedAt
    }

    NOTIFICATIONS {
        uuid Id PK
        uuid UserId FK
        nvarchar Title
        nvarchar Message
        nvarchar Type
        bit IsRead
        datetime2 CreatedAt
    }

    AUDIT_LOGS {
        uuid Id PK
        uuid UserId FK
        nvarchar Action
        nvarchar EntityName
        nvarchar EntityId
        nvarchar IpAddress
        nvarchar Details
        datetime2 Timestamp
    }
```

---

## 3. Data Dictionary & Implemented Tables

### 3.1 `Users`
- `Id` (GUID, PK): Unique primary key.
- `Email` (NVARCHAR(256), NOT NULL): Customer or agent login email.
- `NormalizedEmail` (NVARCHAR(256), NOT NULL, UNIQUE INDEX `IX_Users_NormalizedEmail`).
- `PasswordHash` (NVARCHAR(MAX), NOT NULL): PBKDF2 hash formatted as `{salt}.{subkey}`.
- `FullName` (NVARCHAR(150), NOT NULL).
- `PhoneNumber` (NVARCHAR(50), NULL).
- `Role` (NVARCHAR(50), NOT NULL): Stored as enum string (`Customer`, `SupportAgent`, `Admin`).
- `IsActive` (BIT, NOT NULL, default 1).
- `CreatedAt`, `UpdatedAt` (DATETIME2, NOT NULL).

### 3.2 `RefreshTokens`
- `Id` (GUID, PK).
- `UserId` (GUID, FK -> Users.Id, ON DELETE CASCADE).
- `TokenHash` (NVARCHAR(256), NOT NULL, INDEX `IX_RefreshTokens_TokenHash`): SHA256 hash.
- `ExpiresAt` (DATETIME2, NOT NULL).
- `IsRevoked` (BIT, NOT NULL).
- `CreatedAt` (DATETIME2, NOT NULL).
- `ReplacedByTokenHash` (NVARCHAR(256), NULL): Token rotation tracking.

### 3.3 `CustomerProfiles`
- `Id` (GUID, PK).
- `UserId` (GUID, FK -> Users.Id, UNIQUE, ON DELETE CASCADE): 1-to-1 link to user.
- `AddressLine1`, `City`, `State`, `PostalCode` (NVARCHAR, NULL).
- `Country` (NVARCHAR(100), NOT NULL, default 'United States').
- `Occupation` (NVARCHAR(100), NULL).
- `AnnualIncome` (DECIMAL(18,2), NULL).
- `RiskTolerance` (NVARCHAR(50), NOT NULL): Enum (`Conservative`, `Moderate`, `Aggressive`).
- `KycTier` (NVARCHAR(50), NOT NULL, default 'Tier0_Unverified').
- `UpdatedAt` (DATETIME2, NOT NULL).

### 3.4 `BankingProducts`
- `Id` (GUID, PK).
- `Code` (NVARCHAR(50), NOT NULL, UNIQUE INDEX `IX_BankingProducts_Code`).
- `Name` (NVARCHAR(150), NOT NULL).
- `Category` (NVARCHAR(100), NOT NULL).
- `Description` (NVARCHAR(1000), NOT NULL).
- `MinimumDeposit` (DECIMAL(18,2), NOT NULL).
- `InterestRate` (DECIMAL(5,2), NOT NULL).
- `Currency` (NVARCHAR(10), NOT NULL, default 'USD').
- `IsActive` (BIT, NOT NULL, default 1).
- `CreatedAt` (DATETIME2, NOT NULL).

### 3.5 `Applications`
- `Id` (GUID, PK).
- `CustomerId` (GUID, FK -> Users.Id, ON DELETE RESTRICT).
- `ProductId` (GUID, FK -> BankingProducts.Id, ON DELETE RESTRICT).
- `ApplicationNumber` (NVARCHAR(50), NOT NULL, UNIQUE INDEX `IX_Applications_ApplicationNumber`).
- `RequestedAmount` (DECIMAL(18,2), NOT NULL).
- `Status` (NVARCHAR(50), NOT NULL): Enum (`Draft`, `Submitted`, `UnderReview`, `KYC_Pending`, `Approved`, `Rejected`).
- `ReviewNotes` (NVARCHAR(1000), NULL).
- `ReviewedByAgentId` (GUID, FK -> Users.Id, NULL, ON DELETE RESTRICT).
- `SubmittedAt` (DATETIME2, NOT NULL).
- `DecisionAt` (DATETIME2, NULL).
- Composite Indexes: `IX_Applications_CustomerId_Status`, `IX_Applications_Status_SubmittedAt`.

### 3.6 `KYC_Documents`
- `Id` (GUID, PK).
- `CustomerId` (GUID, FK -> Users.Id, ON DELETE RESTRICT, INDEX `IX_KYCDocuments_CustomerId`).
- `ApplicationId` (GUID, FK -> Applications.Id, NULL, ON DELETE SET NULL).
- `DocumentType` (NVARCHAR(50), NOT NULL).
- `StorageProvider` (NVARCHAR(50), NOT NULL).
- `StorageKey` (NVARCHAR(500), NOT NULL).
- `OriginalFileName` (NVARCHAR(255), NOT NULL).
- `ContentType` (NVARCHAR(100), NOT NULL).
- `FileSizeBytes` (BIGINT, NOT NULL).
- `Status` (NVARCHAR(50), NOT NULL): Enum (`PendingVerification`, `Verified`, `Rejected`).
- `RejectionReason` (NVARCHAR(500), NULL).
- `UploadedAt` (DATETIME2, NOT NULL).
- `VerifiedAt` (DATETIME2, NULL).

### 3.7 `Tickets`
- `Id` (GUID, PK).
- `CustomerId` (GUID, FK -> Users.Id, ON DELETE RESTRICT).
- `AssignedAgentId` (GUID, FK -> Users.Id, NULL, ON DELETE RESTRICT).
- `TicketNumber` (NVARCHAR(50), NOT NULL, UNIQUE INDEX `IX_Tickets_TicketNumber`).
- `Subject` (NVARCHAR(200), NOT NULL).
- `Category` (NVARCHAR(100), NOT NULL).
- `Priority` (NVARCHAR(50), NOT NULL): Enum (`Low`, `Medium`, `High`, `Critical`).
- `Status` (NVARCHAR(50), NOT NULL): Enum (`Open`, `In_Progress`, `Pending_Customer`, `Resolved`, `Closed`).
- `CreatedAt` (DATETIME2, NOT NULL).
- `ResolvedAt` (DATETIME2, NULL).
- Composite Indexes: `IX_Tickets_CustomerId_Status`, `IX_Tickets_Status_Priority_CreatedAt`.

### 3.8 `TicketMessages`
- `Id` (GUID, PK).
- `TicketId` (GUID, FK -> Tickets.Id, ON DELETE CASCADE).
- `SenderId` (GUID, FK -> Users.Id, ON DELETE RESTRICT).
- `SenderRole` (NVARCHAR(50), NOT NULL).
- `MessageText` (NVARCHAR(MAX), NOT NULL).
- `SentAt` (DATETIME2, NOT NULL).
- Composite Index: `IX_TicketMessages_TicketId_SentAt`.

### 3.9 `Ticket_AI_Metrics`
- `Id` (GUID, PK).
- `TicketId` (GUID, FK -> Tickets.Id, UNIQUE INDEX `IX_TicketAIMetrics_TicketId`, ON DELETE CASCADE).
- `SummaryText` (NVARCHAR(2000), NULL).
- `SentimentLabel` (NVARCHAR(50), NOT NULL).
- `SentimentScore` (DECIMAL(4,3), NOT NULL).
- `RecommendedAction` (NVARCHAR(1000), NULL).
- `ModelVersion` (NVARCHAR(100), NOT NULL).
- `GeneratedAt` (DATETIME2, NOT NULL).

### 3.10 `Notifications`
- `Id` (GUID, PK).
- `UserId` (GUID, FK -> Users.Id, ON DELETE CASCADE).
- `Title` (NVARCHAR(150), NOT NULL).
- `Message` (NVARCHAR(500), NOT NULL).
- `Type` (NVARCHAR(50), NOT NULL).
- `IsRead` (BIT, NOT NULL, default 0).
- `CreatedAt` (DATETIME2, NOT NULL).
- Composite Index: `IX_Notifications_UserId_IsRead`.

### 3.11 `AuditLogs`
- `Id` (GUID, PK).
- `UserId` (GUID, FK -> Users.Id, NULL, ON DELETE SET NULL).
- `Action` (NVARCHAR(100), NOT NULL).
- `EntityName` (NVARCHAR(100), NOT NULL).
- `EntityId` (NVARCHAR(100), NULL).
- `IpAddress` (NVARCHAR(50), NULL).
- `Details` (NVARCHAR(MAX), NULL).
- `Timestamp` (DATETIME2, NOT NULL).
- Composite Index: `IX_AuditLogs_UserId_Timestamp`.

---

## 4. Database Migrations & Initialization

### 4.1 Generated Migration
The initial EF Core code-first migration was compiled and generated:
- File: `backend/BankingPortal.Infrastructure/Persistence/Migrations/20261121100846_InitialCreate.cs`
- Model Snapshot: `backend/BankingPortal.Infrastructure/Persistence/Migrations/BankingDbContextModelSnapshot.cs`
- Idempotent SQL Script: [docs/migrations.sql](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/migrations.sql)

### 4.2 Applying Migrations in SQL Server
When a live SQL Server instance is available, apply the migrations via either:

**Option A: EF Core CLI**
```bash
cd backend
dotnet dotnet-ef database update --project BankingPortal.Infrastructure --startup-project BankingPortal.API
```

**Option B: SQL Server Management Studio (SSMS) / sqlcmd**
Execute the idempotent SQL script against your database:
```bash
sqlcmd -S localhost,1433 -U sa -P "YourStrongPasswordHere!123" -i docs/migrations.sql
```

### 4.3 Automated Seeding on Startup
`BankingDbContextInitialiser` automatically checks and seeds default products into the `BankingProducts` table upon application bootstrapping if the table is empty. If SQL Server is offline, startup handles the exception gracefully without application termination.
