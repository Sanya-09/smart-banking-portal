# 10 — Known Limitations and Future Scope

This document transparently separates verified current constraints from planned future improvements.

---

## Table of Contents

1. [Current Functional & Configuration Limitations](#1-current-functional--configuration-limitations)
2. [UI & UX Issues Identified in Acceptance Testing](#2-ui--ux-issues-identified-in-acceptance-testing)
3. [Free-Tier Hosting & Availability Limitations](#3-free-tier-hosting--availability-limitations)
4. [Recommended Future Enhancements](#4-recommended-future-enhancements)

---

## 1. Current Functional & Configuration Limitations

### 1.1 AI Support Copilot Currently Disabled (`HTTP 503`)
- **Current State:** `AiAssistantService`, `OpenAiCompatibleLlmProvider`, `TicketAIMetric`, `TicketAiController`, and frontend `AiAssistantDock.tsx` are implemented and verified with 11 mocked unit tests. However, `AI__ApiKey` is intentionally left blank in the free public deployment to prevent external LLM billing.
- **Runtime Behavior:** Calling `POST /api/tickets/{id}/ai/analyze` or `/suggest-reply` fails closed with `HTTP 503` (`AiConfigurationException`), and the Agent UI shows `"Live AI Provider Key Required"` cleanly without fabricating AI output.

### 1.2 Notifications Persistence & Delivery Not Implemented
- **Current State:** The `Notification` domain entity, `Notifications` database table, and `IX_Notifications_UserId_IsRead` index exist in both SQL Server and PostgreSQL migrations.
- **Gap:** No backend service inserts `Notification` rows during application/KYC/ticket events, and no controller or UI feed exposes notifications yet.

### 1.3 Manual Compliance & Underwriting Only
- No automated OCR/document extraction, third-party identity bureau verification, or payment/ledger settlement engine is connected.

---

## 2. UI & UX Issues Identified in Acceptance Testing

Observed during live 3-role browser acceptance testing (non-blocking for core workflows):

1. **Right-Edge Table Clipping at `1280x800` (`/agent/tickets`, `/admin/tickets`):** Header buttons (`Refresh Queue`, `Reset Filters`) and right-column action controls slightly clip off the right edge at `1280px` viewport width without responsive wrapping or horizontal table scrolling (`>= 1440px` renders cleanly).
2. **Staff KYC View (`/agent/kyc`, `/admin/kyc`) Copy & Customer Visibility:**
   - The Compliance Records table lacks a Customer Name/Email column when viewing documents across multiple clients.
   - The storage badge displays `AWS_S3` (originating from legacy `StorageProvider` default string `"AWS_S3"` in `KycService`) even when S3 requests route to Backblaze B2 via `AWS__ServiceUrl`.
   - Staff portals still render the `Register KYC Document` header action designed for customers.
3. **Network `404` Poll on Unanalyzed Tickets:** Opening `/agent/tickets/:id` calls `GET /api/tickets/{id}/ai/analysis`, returning `HTTP 404` before an AI analysis record exists (handled cleanly in UI, but visible in browser network logs).

---

## 3. Free-Tier Hosting & Availability Limitations

- **Render Free Web Service:** Sleeps after 15 minutes of inactivity (~45–60s first-request cold start), capped at `512 MB` RAM, `0.1 CPU`, `750` instance hours/month, and `5 GB/month` workspace outbound bandwidth.
- **Neon Free PostgreSQL:** Auto-suspends compute after 5 minutes idle; capped at `1 GB` storage and `100` CU-hours/month.
- **Backblaze B2 Free Tier:** Hard `$0.00` caps lock storage to `10 GB`, daily download bandwidth to `1 GB/day`, and `2,500` Class B/C transactions/day.
- **Not Production SLA-Rated:** This ₹0/month deployment is designed for technical evaluation and demonstrations, not 24/7 regulated financial production workloads.

---

## 4. Recommended Future Enhancements

1. **Wire Notification Service & In-App Bell Feed:** Emit `Notifications` rows on application decisions, KYC reviews, and agent replies with `GET /api/notifications` and mark-read endpoints.
2. **Responsive Staff Table Refinements & Staff KYC Columns:** Add `overflow-x-auto` / responsive button wrapping at `1280px`, include `CustomerName`/`Email` in `KycDocumentResponse`, and dynamically display storage provider label (`Backblaze B2` vs `AWS S3`).
3. **Return `204`/`200 null` on Unanalyzed AI Poll:** Eliminate routine `404` devtools entries when tickets lack cached AI metrics.
4. **Always-On Cloud Migration:** Deploy on dedicated paid tiers (for example AWS ECS Fargate + Amazon RDS + AWS S3 using the prepared CloudFormation blueprint, or paid Render/Neon tiers) with secrets manager rotation, centralized structured logging (OpenTelemetry), and automated CI/CD integration gates.

---

**Previous:** [09 — Testing and Validation](09_TESTING_AND_VALIDATION.md) | **Next:** [11 — User Guide](11_USER_GUIDE.md)
