# 06 — API Reference

All endpoints below are derived directly from `backend/BankingPortal.API/Controllers/*.cs`, `Program.cs`, and `BankingPortal.Application/DTOs/*.cs`.

- **Base URL (Production Demo):** `https://smart-banking-api-4dr6.onrender.com`
- **Base URL (Local Default):** `http://localhost:5001`
- **Authentication:** `Authorization: Bearer <JWT>` (unless marked `Anonymous`)
- **Enum Serialization:** Default `System.Text.Json` integer enum values (`ApplicationStatus`, `KycDocumentStatus`, `RiskTolerance`, `TicketPriority`, `TicketStatus`).

---

## Table of Contents

1. [Health Check](#1-health-check)
2. [Authentication (`/api/auth`)](#2-authentication-apiauth)
3. [Customers (`/api/customers`)](#3-customers-apicustomers)
4. [Products (`/api/products`)](#4-products-apiproducts)
5. [Applications (`/api/applications`)](#5-applications-apiapplications)
6. [KYC Documents (`/api/kyc`)](#6-kyc-documents-apikyc)
7. [Support Tickets (`/api/tickets`)](#7-support-tickets-apitickets)
8. [Admin (`/api/admin`)](#8-admin-apiadmin)
9. [AI Copilot (`/api/tickets/{ticketId}/ai`)](#9-ai-copilot-apiticketsticketidai)

---

## 1. Health Check

| Method | Route | Auth | Purpose | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/health` | Anonymous | Render / Docker container readiness probe returning `"Healthy"`. | `200` |

---

## 2. Authentication (`/api/auth`)

Controller: `AuthController` (`auth` fixed-window rate limiter on register, login, refresh).

| Method | Route | Auth | Purpose | Request Body | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Anonymous | Register new `Customer` account & `Tier0_Unverified` profile | `RegisterRequest` (`email`, `password` [min 8], `fullName`, `phoneNumber?`) | `RegisterResponse` (`userId`, `email`, `fullName`, `role`, `message`) | `201`, `400`, `409` |
| `POST` | `/api/auth/login` | Anonymous | Authenticate user and issue JWT + refresh token | `LoginRequest` (`email`, `password`) | `LoginResponse` (`token`, `refreshToken`, `expiresAt`, `user`) | `200`, `400`, `401`, `403` |
| `POST` | `/api/auth/refresh` | Anonymous | Rotate refresh token & return new JWT | `RefreshTokenRequest` (`refreshToken`) | `RefreshTokenResponse` (`token`, `refreshToken`, `expiresAt`) | `200`, `401` |
| `POST` | `/api/auth/logout` | Authenticated | Revoke active refresh token | `LogoutRequest` (`refreshToken`) | — | `204`, `401` |

---

## 3. Customers (`/api/customers`)

Controller: `CustomersController` (`[Authorize]`).

| Method | Route | Auth | Purpose | Request Body | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/customers/me` | Authenticated | Fetch current user's suitability & KYC tier profile | — | `CustomerProfileResponse` | `200`, `401`, `404` |
| `PUT` | `/api/customers/me` | Authenticated | Update personal, financial & `RiskTolerance` fields | `UpdateCustomerProfileRequest` | `CustomerProfileResponse` | `200`, `400`, `401` |

---

## 4. Products (`/api/products`)

Controller: `ProductsController` (`[AllowAnonymous]`).

| Method | Route | Auth | Purpose | Query / Params | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Anonymous | List active wealth banking products | `?category=<string>` (optional) | `IReadOnlyList<BankingProductResponse>` | `200` |
| `GET` | `/api/products/{id:guid}` | Anonymous | Retrieve single product details | `id` (Guid) | `BankingProductResponse` | `200`, `404` |

---

## 5. Applications (`/api/applications`)

Controller: `ApplicationsController` (`[Authorize]`).

| Method | Route | Auth | Purpose | Request Body | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/applications` | Authenticated | Submit new product application (`RequestedAmount` >= `MinimumDeposit`) | `CreateApplicationRequest` (`productId`, `requestedAmount`) | `ApplicationResponse` | `201`, `400`, `401`, `404` |
| `GET` | `/api/applications` | Authenticated | List own applications (Customer) or all applications (Agent/Admin) | — | `IReadOnlyList<ApplicationResponse>` | `200`, `401` |
| `GET` | `/api/applications/{id:guid}` | Authenticated | View application details (owner or Agent/Admin) | — | `ApplicationResponse` | `200`, `401`, `403`, `404` |
| `PATCH` | `/api/applications/{id:guid}/review` | `SupportAgent`, `Admin` | Underwrite application (`UnderReview=3`, `Approved=5`, `Rejected=6`) | `ReviewApplicationRequest` (`status`, `reviewNotes?`) | `ApplicationResponse` | `200`, `400`, `401`, `403`, `404` |

---

## 6. KYC Documents (`/api/kyc`)

Controller: `KycController` (`[Authorize]`; `kyc-upload` rate limiter on registration/upload endpoints).

| Method | Route | Auth | Purpose | Request Body / Form | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/kyc` | Authenticated | List own documents (Customer) or all records (Agent/Admin) | — | `IReadOnlyList<KycDocumentResponse>` | `200`, `401` |
| `POST` | `/api/kyc` | Authenticated | Legacy metadata-only registration (retained for compatibility) | `RegisterKycMetadataRequest` | `KycDocumentResponse` | `201`, `400`, `401`, `403`, `404` |
| `POST` | `/api/kyc/upload` | Authenticated | Multipart binary upload (`PDF/JPEG/PNG`, `<= 10 MB`, `[RequestSizeLimit(12MB)]`) | `multipart/form-data`: `file`, `documentType`, `applicationId?` | `KycDocumentResponse` | `201`, `400`, `401`, `403`, `502` |
| `POST` | `/api/kyc/upload-url` | Authenticated | Generate 15-min presigned PUT URL for direct upload | `PresignedUploadUrlRequest` | `PresignedUploadUrlResponse` | `200`, `400`, `401`, `403` |
| `POST` | `/api/kyc/{id:guid}/confirm-upload` | Authenticated | Verify object landed in S3/B2 after direct upload | — | `KycDocumentResponse` | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/kyc/{id:guid}/download-url` | Authenticated | Generate 15-min presigned GET download URL | — | `PresignedDownloadUrlResponse` (`downloadUrl`, `expiresInMinutes`) | `200`, `401`, `403`, `404` |
| `DELETE` | `/api/kyc/{id:guid}` | Authenticated (Admin for Verified) | Delete object from S3/B2 and DB; Customer can delete own non-verified docs; Agent receives `403`; Admin can delete any | — | — | `204`, `401`, `403`, `404` |
| `PATCH` | `/api/kyc/{id:guid}/review` | `SupportAgent`, `Admin` | Approve (`Verified=2`) or reject (`Rejected=3` + reason) KYC doc | `ReviewKycDocumentRequest` (`status`, `rejectionReason?`) | `KycDocumentResponse` | `200`, `400`, `401`, `403`, `404` |

---

## 7. Support Tickets (`/api/tickets`)

Controller: `TicketsController` (`[Authorize]`).

| Method | Route | Auth | Purpose | Request Body | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/tickets` | Authenticated | Create new support ticket & initial message | `CreateTicketRequest` (`subject`, `category`, `priority`, `initialMessage`) | `TicketResponse` | `201`, `400`, `401` |
| `GET` | `/api/tickets` | Authenticated | List own tickets (Customer) or all queue tickets (Agent/Admin) | — | `IReadOnlyList<TicketResponse>` | `200`, `401` |
| `GET` | `/api/tickets/{id:guid}` | Authenticated | View ticket & conversation messages (owner or staff) | — | `TicketResponse` | `200`, `401`, `403`, `404` |
| `POST` | `/api/tickets/{id:guid}/messages` | Authenticated | Append reply to ticket thread (owner or staff) | `AddTicketMessageRequest` (`message`) | `TicketMessageResponse` | `201`, `400`, `401`, `403`, `404` |
| `POST` | `/api/tickets/{id:guid}/claim` | `SupportAgent`, `Admin` | Claim unassigned ticket (`In_Progress`) | — | `TicketResponse` | `200`, `401`, `403`, `404` |
| `PUT` | `/api/tickets/{id:guid}/assign` | `Admin` | Assign/rebalance ticket to target agent | `AssignTicketRequest` (`agentId`) | `TicketResponse` | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/tickets/{id:guid}/status` | `SupportAgent`, `Admin` | Update ticket status (`Open`..`Closed`) | `UpdateTicketStatusRequest` (`status`) | `TicketResponse` | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/tickets/{id:guid}/priority` | `SupportAgent`, `Admin` | Update ticket priority (`Low`..`Critical`) | `UpdateTicketPriorityRequest` (`priority`) | `TicketResponse` | `200`, `400`, `401`, `403`, `404` |
| `GET` | `/api/tickets/{id:guid}/customer-context` | `SupportAgent`, `Admin` | Retrieve client profile, applications, KYC & ticket history | — | `CustomerContextResponse` | `200`, `401`, `403`, `404` |
| `GET` | `/api/tickets/stats` | `SupportAgent`, `Admin` | Retrieve queue metrics, priority & category counts | — | `TicketStatsResponse` | `200`, `401`, `403` |

---

## 8. Admin (`/api/admin`)

Controller: `AdminController` (`[Authorize]`).

| Method | Route | Auth | Purpose | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/metrics` | `Admin` | System-wide ticket & SLA operational metrics | `TicketStatsResponse` | `200`, `401`, `403` |
| `GET` | `/api/admin/agents` | `Admin`, `SupportAgent` | List staff accounts & active/resolved workload counts | `IReadOnlyList<AgentWorkloadResponse>` | `200`, `401`, `403` |

---

## 9. AI Copilot (`/api/tickets/{ticketId}/ai`)

Controller: `TicketAiController` (`[Authorize(Roles = "SupportAgent,Admin")]`).

| Method | Route | Auth | Purpose | Request Body | Response DTO | Status Codes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/tickets/{ticketId:guid}/ai/analyze` | `SupportAgent`, `Admin` | Summarize ticket, detect sentiment, intent & next actions | — | `TicketAiAnalysisResponse` | `200`, `401`, `403`, `404`, `502`, `503` |
| `GET` | `/api/tickets/{ticketId:guid}/ai/analysis` | `SupportAgent`, `Admin` | Fetch latest stored AI analysis (`Ticket_AI_Metrics`) | — | `TicketAiAnalysisResponse` | `200`, `401`, `403`, `404` |
| `POST` | `/api/tickets/{ticketId:guid}/ai/suggest-reply` | `SupportAgent`, `Admin` | Generate Concise, Professional & Detailed reply drafts | `GenerateReplyRequest` | `SuggestedRepliesResponse` | `200`, `401`, `403`, `404`, `502`, `503` |
| `POST` | `/api/tickets/{ticketId:guid}/ai/apply-category` | `SupportAgent`, `Admin` | Apply suggested category to ticket | `ApplySuggestedCategoryRequest` | `TicketResponse` | `200`, `400`, `401`, `403`, `404` |

> **Current Demo State:** With `AI__ApiKey` left blank, `POST .../analyze` and `POST .../suggest-reply` intentionally throw `AiConfigurationException` mapped by `ExceptionHandlingMiddleware` to **`HTTP 503`** (`isConfigError: true`).

---

**Previous:** [05 — Database Design](05_DATABASE_DESIGN.md) | **Next:** [07 — Security and Access Control](07_SECURITY_AND_ACCESS_CONTROL.md)
