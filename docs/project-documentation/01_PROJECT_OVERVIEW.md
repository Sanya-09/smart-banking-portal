# 01 — Project Overview

**Smart Banking Portal** is a full-stack wealth management onboarding, compliance verification, and customer support platform built with **ASP.NET Core 8** (Clean Architecture) and **React 18 + TypeScript**.

- **GitHub Repository:** `https://github.com/Sanya-09/smart-banking-portal` (branch `main`)
- **Live Frontend Demo:** `https://smart-banking-portal.onrender.com`
- **Live Backend API Demo:** `https://smart-banking-api-4dr6.onrender.com`

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Problem Statement](#2-problem-statement)
3. [Objectives](#3-objectives)
4. [Scope](#4-scope)
5. [Target Users](#5-target-users)
6. [Key Features](#6-key-features)
7. [Business Value](#7-business-value)
8. [System Capabilities](#8-system-capabilities)
9. [Current Implementation Status](#9-current-implementation-status)

---

## 1. Introduction

Digital wealth management requires tight coordination across client onboarding, investment suitability capture, identity verification (KYC), product underwriting, and ongoing client servicing. The Smart Banking Portal consolidates these workflows into one cohesive, role-segmented web application backed by relational persistence (SQL Server / PostgreSQL) and private S3-compatible object storage (AWS S3 / Backblaze B2).

---

## 2. Problem Statement

Traditional wealth management onboarding frequently suffers from:
- **Fragmented Systems:** Client product applications, KYC compliance documents, and support inquiries sit in disconnected tools.
- **Insecure Document Handling:** Sending identity documents via email or persisting binary blobs in relational tables creates security and scalability risks.
- **Missing Support Context:** Support representatives lack immediate visibility into a client's risk tolerance, active applications, and KYC verification state when responding to inquiries.
- **Weak Role Boundaries:** Without strict server-side role enforcement and tenant isolation, internal tools risk accidental data leakage across client accounts or privilege levels.

---

## 3. Objectives

1. Deliver a unified multi-role portal with isolated experiences for **Customers**, **Support Agents**, and **Administrators**.
2. Enforce strict server-side authentication, refresh-token rotation, role-based access control (RBAC), and per-customer tenant isolation.
3. Store KYC identity documents in private S3-compatible object storage using non-guessable keys and short-lived (15-minute) presigned URLs.
4. Preserve database portability across **Microsoft SQL Server** and **PostgreSQL** via Entity Framework Core 8.
5. Support containerized local verification (Docker Compose) and zero-cost public cloud demonstration (Render + Neon PostgreSQL + Backblaze B2).

---

## 4. Scope

### In Scope
- Customer registration, JWT authentication, and rotating refresh tokens.
- Customer suitability and demographic profile management (`CustomerProfile`).
- Active wealth product catalog (`BankingProduct`) and product application submission/underwriting (`Application`).
- Private KYC document upload, compliance review (`Verified` / `Rejected`), tier advancement (`Tier0_Unverified` -> `Tier1_BasicVerified`), presigned download, and authorized deletion (`KYCDocument`).
- Support ticket creation, conversation threading, agent queue claiming, status/priority management, workload metrics, and admin reassignment (`Ticket`, `TicketMessage`).
- Immutable security and workflow `AuditLog` tracking.

### Explicitly Out of Scope (Current Release)
- Live payment processing, wire transfers, or core ledger settlement.
- Automated third-party identity/OCR verification (KYC verification is manual officer review).
- Paid LLM subscription keys for the AI Copilot in the free public demo (returns fail-closed `HTTP 503` unless configured).
- Formal banking regulatory certification (for example PCI-DSS, SOC 2, or RBI/MAS licensing).

---

## 5. Target Users

| Persona | Role Enum | Primary Responsibilities |
| :--- | :--- | :--- |
| **Wealth Client** | `Customer` | Manage suitability profile, explore wealth products, submit funding applications, upload KYC documents, and raise support tickets. |
| **Support & Compliance Officer** | `SupportAgent` | Triage and claim support tickets, inspect Customer 360 context, reply to inquiries, verify/reject KYC documents, and review applications. |
| **Operations Administrator** | `Admin` | Monitor platform ticket metrics, manage agent workloads and ticket assignments, perform final application underwriting, and manage compliance document deletion. |

---

## 6. Key Features

- **Unified Client Onboarding:** Registration automatically creates a `CustomerProfile` initialized at `Tier0_Unverified` and `RiskTolerance.Moderate`.
- **Underwriting Progression:** Tracks applications from `Submitted` -> `UnderReview` / `KYC_Pending` -> `Approved` or `Rejected` with decision timestamps and review notes.
- **Private KYC Vault:** Validates extensions (`.pdf`, `.jpg`, `.jpeg`, `.png`), MIME headers, and binary magic bytes (`KycFileValidator`), enforces storage quotas (`10` files/customer, `500 MB` global default), and delivers documents through 15-minute presigned URLs.
- **Agent Customer 360 Context:** Combines profile suitability, active applications, KYC summary, and prior tickets beside the ticket conversation thread.
- **Auditability:** Writes structured records to `AuditLogs` across registration, logins, KYC uploads/reviews/deletions, application submissions/decisions, and ticket operations.

---

## 7. Business Value

- **Faster Client Servicing:** Embedding customer profile, application, and KYC status inside the agent ticket workspace removes cross-system lookups.
- **Reduced Compliance Exposure:** Private object storage prevents public URL exposure of sensitive client documents and restricts deletion of verified compliance records to Admins.
- **Cloud Portability:** Clean Architecture and dual EF Core migrations allow switching between AWS S3 + SQL Server and Backblaze B2 + Neon PostgreSQL purely via configuration.

---

## 8. System Capabilities

- RESTful JSON API (`BankingPortal.API`) with Swagger/OpenAPI support (enabled in Development, disabled by default in Production).
- React 18 SPA (`frontend/`) with role-guarded client routes (`ProtectedRoute`) and resilient HTTP client handling (`65000 ms` timeout and automatic refresh-token retry in `client.ts`).
- Fixed-window API rate limiting on authentication (`auth`) and KYC upload (`kyc-upload`) endpoints.
- Containerized builds via `backend/Dockerfile`, `frontend/Dockerfile`, and `docker-compose.yml`.

---

## 9. Current Implementation Status

| Capability | Status Classification | Evidence / Notes |
| :--- | :--- | :--- |
| Auth, JWT & Refresh Token Rotation | **Implemented and verified** | Automated tests (`AuthServiceTests`), live Render & Neon verification. |
| Customer Profile & Suitability | **Implemented and verified** | Live browser acceptance & API integration on Neon PostgreSQL. |
| Banking Products & Applications + Review | **Implemented and verified** | 4 seeded products; application submission and Admin/Agent approval/rejection verified live. |
| Private KYC Storage (AWS S3 & Backblaze B2) | **Implemented and verified** | Verified with `S3StorageService` unit tests (mocked S3), live AWS S3 verification earlier in project history, and live Backblaze B2 upload/presign/download/delete in current deployment. |
| Support Tickets, Context & Workload Rebalancing | **Implemented and verified** | Verified across Customer, SupportAgent, and Admin roles in live browser acceptance tests. |
| AI Copilot Assistant | **Partially implemented / Disabled by config** | Full backend service (`AiAssistantService`), `OpenAiCompatibleLlmProvider`, `TicketAIMetric` table, and frontend `AiAssistantDock` exist and pass 11 unit tests with mocked HTTP; live calls fail closed with `HTTP 503` when `AI__ApiKey` is unset. |
| Notifications | **Planned / Schema-only** | `Notification` entity, EF Core table (`Notifications`), and `IBankingDbContext.Notifications` exist; no controller or service creates or returns notifications. |
| Multi-stage Docker & Compose Stack | **Implemented and verified** | Images built and verified locally with SQL Server and PostgreSQL configurations. |

---

**Next:** [02 — System Architecture](02_SYSTEM_ARCHITECTURE.md)
