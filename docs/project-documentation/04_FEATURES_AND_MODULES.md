# 04 — Features and Modules

This document details every functional module implemented across the **Customer**, **Support Agent**, and **Admin** portals, mapped to its exact frontend pages, backend controllers/services, and domain entities.

---

## Table of Contents

1. [Customer Portal Modules](#1-customer-portal-modules)
2. [Support Agent Portal Modules](#2-support-agent-portal-modules)
3. [Admin Portal Modules](#3-admin-portal-modules)

---

## 1. Customer Portal Modules

### 1.1 Registration & Authentication
- **Purpose:** Allow new wealth clients to register self-service accounts (`UserRole.Customer`), log in cleanly, rotate refresh tokens transparently, and log out.
- **Workflow:**
  1. Registration creates a `User` plus a default `CustomerProfile` (`Country = "United States"`, `RiskTolerance = Moderate`, `KycTier = "Tier0_Unverified"`).
  2. Login verifies password hash, checks `IsActive`, generates a 60-minute JWT, and persists a 7-day hashed `RefreshToken`.
  3. Refresh rotates the old token (`IsRevoked = true`, sets `ReplacedByTokenHash`) and issues a new pair.
  4. Logout revokes the active refresh token (`204 No Content`).
- **Frontend:** `pages/auth/RegisterPage.tsx`, `pages/auth/LoginPage.tsx`, `api/auth.ts`, `context/AuthContext.tsx`
- **Backend:** `AuthController` -> `AuthService` -> `Users`, `CustomerProfiles`, `RefreshTokens`, `AuditLogs`

### 1.2 Customer Dashboard & Suitability Profile
- **Purpose:** Provide clients an at-a-glance financial onboarding summary and allow maintaining risk/income suitability metadata.
- **Workflow:** Customers view their KYC verification tier, recent applications, and open support tickets on the dashboard, and update address, occupation, annual income, and risk tolerance (`Conservative`, `Moderate`, `Aggressive`).
- **Frontend:** `pages/customer/DashboardPage.tsx`, `pages/customer/ProfilePage.tsx`, `api/customer.ts`
- **Backend:** `CustomersController` (`GET /api/customers/me`, `PUT /api/customers/me`) -> `CustomerService` -> `CustomerProfiles`, `AuditLogs`

### 1.3 Banking Product Catalogue
- **Purpose:** Present active wealth management offerings to clients and prospective customers (`[AllowAnonymous]`).
- **Workflow:** Displays 4 seeded active products (`WM-ADVISORY-PREMIER`, `WM-FIXED-DEP-12M`, `WM-GROWTH-ESG`, `WM-CREDIT-LINE`) with optional category filtering (`?category=...`) and product detail modal inspection.
- **Frontend:** `pages/customer/ProductsPage.tsx`, `api/products.ts`
- **Backend:** `ProductsController` (`GET /api/products`, `GET /api/products/{id}`) -> `ProductService` -> `BankingProducts`

### 1.4 Product Applications & Status Tracking
- **Purpose:** Enable customers to apply for wealth products and monitor underwriting progression.
- **Workflow:** Customer selects an active product and enters `RequestedAmount` (`1` to `100,000,000`). The service validates `MinimumDeposit` suitability, generates a unique `ApplicationNumber` (`APP-YYYYMMDD-XXXXXX`), persists status `Submitted`, and logs an audit entry. Customers can track status progression (`Submitted` -> `UnderReview` / `KYC_Pending` -> `Approved` / `Rejected`) and review notes.
- **Frontend:** `pages/customer/ApplicationFlowPage.tsx`, `pages/customer/ApplicationsListPage.tsx`, `pages/customer/ApplicationDetailPage.tsx`, `api/applications.ts`
- **Backend:** `ApplicationsController` (`POST`, `GET`, `GET {id}`) -> `ApplicationService` -> `Applications`, `BankingProducts`, `AuditLogs`

### 1.5 KYC Document Upload, Retrieval & Lifecycle
- **Purpose:** Collect identity verification documents privately in cloud object storage without exposing public URLs or persisting binaries in SQL databases.
- **Workflow:**
  1. Customer uploads PDF/JPEG/PNG (`<= 10 MB`) via multipart form (`POST /api/kyc/upload`) or requests a 15-minute presigned PUT URL (`POST /api/kyc/upload-url` + `POST /api/kyc/{id}/confirm-upload`).
  2. `KycFileValidator` checks extension, MIME type, file size, and binary magic bytes (`%PDF`, JPEG `FF D8 FF`, PNG `89 50 4E 47`).
  3. `KycService` enforces quotas (`10` documents per customer, `500 MB` global default) and stores under `kyc/{customerId}/{docId}_{guid}.{ext}`.
  4. Customer can retrieve a 15-minute presigned download URL (`GET /api/kyc/{id}/download-url`) or delete only `PendingVerification`/`Rejected` documents (`DELETE /api/kyc/{id}`). Verified documents cannot be deleted by customers.
- **Frontend:** `pages/customer/KycPage.tsx`, `api/kyc.ts`
- **Backend:** `KycController` -> `KycService` -> `S3StorageService` -> `KYC_Documents`, `AuditLogs`

### 1.6 Customer Support Tickets & Messaging
- **Purpose:** Provide threaded case communication between wealth clients and support operations.
- **Workflow:** Customer submits a ticket (`Subject`, `Category`, `Priority`, `InitialMessage`), receives a generated `TicketNumber` (`TCK-YYYYMMDD-XXXXXX`), and exchanges messages on the ticket thread. Tenant ownership prevents customers from viewing other clients' tickets.
- **Frontend:** `pages/customer/TicketsListPage.tsx`, `pages/customer/TicketDetailPage.tsx`, `api/tickets.ts`
- **Backend:** `TicketsController` (`POST`, `GET`, `GET {id}`, `POST {id}/messages`) -> `TicketService` -> `Tickets`, `TicketMessages`, `AuditLogs`

---

## 2. Support Agent Portal Modules

### 2.1 Agent Dashboard & Ticket Queue
- **Purpose:** Give support staff real-time visibility into open, unassigned, high-priority, and assigned support cases.
- **Workflow:** Agents review distribution metrics (`/api/tickets/stats`) and filter the ticket queue before claiming unassigned cases (`POST /api/tickets/{id}/claim`), which transitions `Open` tickets to `In_Progress`.
- **Frontend:** `pages/agent/AgentDashboardPage.tsx`, `pages/agent/AgentTicketsQueuePage.tsx`
- **Backend:** `TicketsController` (`GET`, `GET stats`, `POST {id}/claim`) -> `TicketService` -> `Tickets`

### 2.2 Ticket Handling & Customer 360 Context
- **Purpose:** Equip agents with full client background inside a single view.
- **Workflow:** Opening `/agent/tickets/:id` loads conversation history alongside `CustomerContextResponse`: client suitability profile, active applications, KYC compliance summaries, and prior support tickets. Agents can post replies (automatically moving `In_Progress` tickets to `Pending_Customer`), update status (`Open`, `In_Progress`, `Pending_Customer`, `Resolved`, `Closed`), and adjust priority (`Low`, `Medium`, `High`, `Critical`).
- **Frontend:** `pages/agent/AgentTicketDetailPage.tsx`, `components/agent/AiAssistantDock.tsx`
- **Backend:** `TicketsController` (`GET {id}/customer-context`, `POST {id}/messages`, `PATCH {id}/status`, `PATCH {id}/priority`) & `TicketAiController` (AI panel fails closed with `HTTP 503` when `AI__ApiKey` is unconfigured)

### 2.3 Agent KYC Compliance Review & Permitted Application Operations
- **Purpose:** Enable Support Agents to verify or reject client KYC documents and perform application reviews.
- **Workflow:**
  1. On `/agent/kyc` (or directly in Customer Context), agents download KYC files via short-lived presigned URLs and call `PATCH /api/kyc/{id}/review` with `Verified` or `Rejected` (rejection requires `RejectionReason`).
  2. Marking a document `Verified` automatically promotes the customer's `CustomerProfile.KycTier` from `Tier0_Unverified` to `Tier1_BasicVerified`.
  3. Agents can also open customer applications (`/agent/applications/:id`) and submit underwriting reviews (`PATCH /api/applications/{id}/review`), though Agents **cannot** delete KYC documents (`403`) or assign/rebalance tickets across other agents (`403`).
- **Frontend:** `pages/customer/KycPage.tsx` (shared compliance view), `pages/customer/ApplicationDetailPage.tsx`
- **Backend:** `KycController` (`PATCH {id}/review`), `ApplicationsController` (`PATCH {id}/review`) -> `KycService`, `ApplicationService`

---

## 3. Admin Portal Modules

### 3.1 Admin System Oversight Dashboard & Metrics
- **Purpose:** Provide leadership and operations managers with global ticket counts, status/priority breakdowns, and staffing balance.
- **Frontend:** `pages/admin/AdminDashboardPage.tsx`, `api/admin.ts`
- **Backend:** `AdminController` (`GET /api/admin/metrics`, `[Authorize(Roles = "Admin")]`) -> `TicketService.GetTicketStatsAsync`

### 3.2 Staff & Workload Management & Ticket Reassignment
- **Purpose:** Monitor assigned vs resolved ticket loads across all `SupportAgent` and `Admin` staff and rebalance tickets between agents.
- **Frontend:** `pages/admin/AdminAgentsPage.tsx`, `pages/admin/AdminTicketsPage.tsx`
- **Backend:** `AdminController` (`GET /api/admin/agents`, `[Authorize(Roles = "Admin,SupportAgent")]`) and `TicketsController` (`PUT /api/tickets/{id}/assign`, `[Authorize(Roles = "Admin")]`)

### 3.3 Admin Application Underwriting & KYC Compliance Governance
- **Purpose:** Empower Admins with final underwriting decisions (`Approved` / `Rejected` with `ReviewNotes` and `DecisionAt`) and unrestricted KYC document lifecycle management, including Admin-only deletion of verified compliance documents (`DELETE /api/kyc/{id}`).
- **Frontend:** `pages/customer/ApplicationDetailPage.tsx` (under `/agent/applications/:id`), `pages/customer/KycPage.tsx` (under `/admin/kyc`)
- **Backend:** `ApplicationsController` (`PATCH {id}/review`), `KycController` (`PATCH {id}/review`, `DELETE {id}`) -> `ApplicationService`, `KycService`, `S3StorageService`

---

**Previous:** [03 — Technology Stack](03_TECHNOLOGY_STACK.md) | **Next:** [05 — Database Design](05_DATABASE_DESIGN.md)
