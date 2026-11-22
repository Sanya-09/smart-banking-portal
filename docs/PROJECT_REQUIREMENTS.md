# Project Requirements Specification
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. Document Control & Status

| Attribute | Specification |
| :--- | :--- |
| **Project Name** | Smart Banking Portal with AI-Powered Customer Support |
| **Assessment Context** | Wealth Management (WM) Pre-Joining Assessment |
| **Current Development Phase** | Phase 2 – Database, Backend APIs & Authentication (Completed) |
| **Document Status** | Approved Baseline; Outlines Planned & Implemented Specifications |
| **Target Audience** | Technical Evaluators, Architects, Full-Stack Developers |

> [!IMPORTANT]
> **Implementation Scope Notice:** This document establishes the complete requirement baseline for the entire multi-phase development plan. All functional modules, workflows, and database entities described herein are **planned specifications**. As of Phase 1, only the core architectural foundation, build pipelines, and documentation baseline are active.

---

## 2. Project Overview

The **Smart Banking Portal** is an enterprise-grade, secure, full-stack financial services web application developed specifically for Wealth Management (WM) customer engagement and operational efficiency. The application bridges the gap between high-net-worth/retail banking customers and financial support representatives by integrating two cohesive, role-segregated modules into a unified system:

1. **Module A: Customer Banking Portal:** A self-service portal empowering banking customers to manage their profile, evaluate wealth and retail banking products, initiate product applications, securely transmit KYC compliance documentation, and track customer service interactions.
2. **Module B: AI-Powered Support Agent Dashboard:** An intelligence-amplified command center for banking support officers, equipped with generative and predictive AI capabilities to summarize customer communications, produce empathetic and policy-aligned draft responses, evaluate customer sentiment in real time, and recommend proactive next-best resolution actions.

---

## 3. Problem Statement

Modern wealth management and retail banking systems face dual challenges:
- **Customer Experience Friction:** Customers often face fragmented onboarding and service journeys—dealing with opaque application statuses, tedious KYC submission processes, and delayed communication during support escalations.
- **Support Operational Overhead:** Banking support representatives spend disproportionate amounts of time reading through unstructured, multi-turn message histories, formulating repetitive responses according to strict compliance guidelines, and manually determining the appropriate operational next step, resulting in elevated resolution times and inconsistent customer experience.

The Smart Banking Portal addresses these challenges through a unified clean architecture, streamlined digital onboarding, and an integrated AI copilot that assists support representatives without compromising banking security or regulatory compliance.

---

## 4. Project Objectives

- **Architectural Excellence:** Establish a scalable, maintainable Clean Architecture (Domain-Driven, Onion Architecture) separating presentation, business logic, domain contracts, and infrastructure adapters.
- **Secure Self-Service Onboarding:** Enable frictionless customer registration, profile management, and end-to-end product application workflows backed by verified KYC file ingestion.
- **Operational Acceleration via AI:** Deliver real-time intelligence for support personnel (summarization, sentiment analysis, response drafting, next-best action recommendations) with a modular provider abstraction supporting both cloud LLMs and an offline mock engine.
- **Enterprise-Grade Security:** Ensure strict role-based access control (RBAC), tenant-level customer data isolation, end-to-end auditability, and bank-grade document protection.

---

## 5. Scope of the System

```mermaid
graph TD
    subgraph SystemScope["Smart Banking Portal System Scope"]
        subgraph CustomerPortal["Module A: Customer Portal"]
            A1["Profile & Identity Management"]
            A2["Product Catalog & Application"]
            A3["Secure KYC Upload & Verification"]
            A4["Support Ticket Raising & Chat"]
        end
        subgraph SharedCore["Core Banking Engine"]
            S1["Identity & JWT Authentication"]
            S2["Role-Based Access Control"]
            S3["Audit Logging & Compliance"]
            S4["Document Storage Engine"]
        end
        subgraph AgentDashboard["Module B: AI Agent Dashboard"]
            B1["Queue & Ticket Management"]
            B2["AI Ticket Summarization"]
            B3["AI Sentiment Analysis"]
            B4["AI Suggested Responses"]
            B5["AI Next-Best Actions"]
        end
    end
    CustomerPortal --> SharedCore
    AgentDashboard --> SharedCore
```

---

## 6. Functional Requirements

### 6.1 Module A: Customer Banking Portal (Planned)

| Requirement ID | Requirement Name | Description | Status |
| :--- | :--- | :--- | :--- |
| **FR-CUST-01** | User Registration & Profile | Customers can register with email, strong password, legal name, phone number, and address. Initial state is set to pending KYC. | *Planned (Phase 3)* |
| **FR-CUST-02** | Secure Authentication | Multi-factor ready JWT authentication with access token (short-lived) and secure HTTP-only refresh tokens. | *Planned (Phase 2)* |
| **FR-CUST-03** | Profile Management | Customers can view their account metadata, update contact details, and review compliance tier levels. | *Planned (Phase 3)* |
| **FR-CUST-04** | Banking Product Catalog | Customers can browse structured wealth management products (e.g., Premium Wealth Advisory, Fixed Deposit Portfolio, High-Yield Savings, Mortgages) with interest rates, eligibility criteria, and fee structures. | *Planned (Phase 3)* |
| **FR-CUST-05** | Product Application Flow | Multi-step application submission for selected products, capturing declared income, employment status, investment goals, and funding source. | *Planned (Phase 3)* |
| **FR-CUST-06** | KYC Document Upload | Secure upload of government-issued IDs, address verification documents, and tax filings with client-side file inspection and backend antivirus/MIME validation. | *Planned (Phase 3)* |
| **FR-CUST-07** | Application Tracking | Real-time status tracker (`Draft`, `Submitted`, `UnderReview`, `KYC_Pending`, `Approved`, `Rejected`) with timeline visualization. | *Planned (Phase 3)* |
| **FR-CUST-08** | In-App Notifications | Automated notifications upon status changes, KYC validation results, and support agent ticket replies. | *Planned (Phase 3)* |
| **FR-CUST-09** | Support Ticket Creation | Customers can raise support tickets categorized by category (e.g., KYC, Account, Product, Technical), specify priority, and attach messages. | *Planned (Phase 3)* |
| **FR-CUST-10** | Interactive Ticket Messaging | Two-way asynchronous communication between customer and support agent within an open ticket thread. | *Planned (Phase 3)* |

### 6.2 Module B: AI-Powered Support Agent Dashboard (Planned)

| Requirement ID | Requirement Name | Description | Status |
| :--- | :--- | :--- | :--- |
| **FR-AGNT-01** | Agent Authentication & RBAC | Dedicated agent access requiring `SupportAgent` or `Admin` role claims, directing to the operational dashboard upon login. | *Planned (Phase 2)* |
| **FR-AGNT-02** | Ticket Queue Management | Triage queue displaying all pending, assigned, and resolved customer tickets with filtering by priority, sentiment, and category. | *Planned (Phase 4)* |
| **FR-AGNT-03** | Ticket Assignment & Status Update | Agents can claim tickets, reassign to specialized tiers, transition states (`Open`, `In_Progress`, `Pending_Customer`, `Resolved`, `Closed`), and view customer history. | *Planned (Phase 4)* |
| **FR-AGNT-04** | Application Review & KYC Audit | Support agents/compliance officers can review customer product applications and attached KYC documents, marking them verified or requesting re-upload. | *Planned (Phase 4)* |

### 6.3 AI Copilot Capabilities (Planned - Phase 5)

The AI assistant operates within the agent dashboard to provide assistive intelligence without automatic customer-facing actions. All outputs are presented to the human agent for confirmation:

1. **Ticket Summarization (`AI-01`):**
   - Ingests lengthy multi-turn conversations and customer issue descriptions.
   - Generates an executive 3-bullet summary highlighting: (1) Core customer issue, (2) Actions already attempted, (3) Customer sentiment/urgency.
2. **Suggested Response Generation (`AI-02`):**
   - Synthesizes conversation context, customer profile, and wealth management guidelines.
   - Produces a polite, professional, empathetic, and context-specific response draft.
   - Provides one-click insertion into the reply editor for agent review, modification, and transmission.
3. **Sentiment Analysis (`AI-03`):**
   - Classifies customer text into `Positive`, `Neutral`, or `Negative` sentiment classes with an associated confidence score (0.00 – 1.00).
   - Dynamically highlights frustrated or urgent messages in the queue to facilitate priority triage.
4. **Next-Best Action Recommendations (`AI-04`):**
   - Evaluates ticket context against banking resolution playbooks.
   - Outputs ranked procedural actions (e.g., "Request high-resolution ID proof", "Trigger expedited KYC check", "Offer Wealth Advisory waiver for delayed settlement", "Escalate to Fraud Desk").

---

## 7. Non-Functional Requirements (NFRs)

### 7.1 Security & Compliance
- **NFR-SEC-01 (Authentication):** Passwords hashed using ASP.NET Core Identity PBKDF2 with HMAC-SHA256 and high iteration counts.
- **NFR-SEC-02 (Token Lifetime):** Short-lived JWT access tokens (15–60 minutes) combined with secure HTTP-only refresh tokens.
- **NFR-SEC-03 (Tenant Isolation):** Customer data queries must be strictly scoped to the authenticated user's ID via query filters; agents are bounded by organizational role claims.
- **NFR-SEC-04 (Document Protection):** KYC files stored outside web root with pre-signed ephemeral URLs (valid for 15 minutes) for authorized viewing.
- **NFR-SEC-05 (AI Privacy):** Customer PII (SSN, credit card numbers, passwords) must be masked before transmission to third-party LLM providers.

### 7.2 Performance & Scalability
- **NFR-PERF-01 (API Response Times):** Standard transactional API endpoints must respond within 250ms under normal load (p95).
- **NFR-PERF-02 (AI Generation Latency):** AI inference requests must complete within 3.5 seconds; asynchronous streaming or loading states must provide immediate visual feedback.
- **NFR-PERF-03 (Database Throughput):** Optimized indexes on foreign keys, customer IDs, and status columns to prevent table scans on high-concurrency ticket tables.

### 7.3 Reliability & Availability
- **NFR-REL-01 (Failover AI Engine):** If the external LLM provider encounters rate limits or service degradation, the system must seamlessly fall back to deterministic rule-based templates without halting support workflows.
- **NFR-REL-02 (Atomic Transactions):** Critical state changes (e.g., application submission with document linking) must execute within EF Core database transactions.

### 7.4 Maintainability & Clean Architecture
- **NFR-MAINT-01 (Decoupled Layers):** Zero references from Domain to outer layers. Business logic in Application layer isolated from database technology and presentation controllers.
- **NFR-MAINT-02 (Testability):** All infrastructure dependencies (DbContext, Cloud Storage, AI Provider) must be injected via interfaces to enable 100% unit and mock testing.

---

## 8. Technology Stack Specification

| Tier | Technology | Justification |
| :--- | :--- | :--- |
| **Frontend Framework** | React.js (v18+) with TypeScript | Industry standard for single-page web applications; strict type safety prevents runtime defects in financial workflows. |
| **Frontend Build Tool** | Vite | Lightning-fast HMR and optimized production ES-module bundling. |
| **Styling & Design** | Tailwind CSS | Utility-first CSS allowing strict adherence to the banking design palette without CSS bloat. |
| **Routing** | React Router (v6+) | Declarative client-side routing with route guards for authenticated customer and agent experiences. |
| **HTTP Client** | Axios | Configurable client with interceptors for transparent JWT authorization injection and unified error handling. |
| **Icons & Charts** | Lucide React & Recharts | Clean, lightweight SVG banking icons and responsive financial data visualization. |
| **Backend Framework** | ASP.NET Core Web API (.NET 8 LTS) | High-performance, cross-platform enterprise framework offering native DI, async pipelines, and memory safety. |
| **ORM & Persistence** | Entity Framework Core (.NET 8) | Code-first database schema management, LINQ query generation, and migration tracking. |
| **Identity & Security** | ASP.NET Core Identity & JWT | Robust token-based authentication and claim-based authorization engine. |
| **Database** | Microsoft SQL Server | ACID-compliant relational storage designed for complex transactional banking schemas. |
| **Cloud Storage** | AWS S3 / Azure Blob Storage | Scalable, encrypted object storage for sensitive KYC documents with pre-signed access URL support. |
| **AI Integration** | Modular LLM Provider (OpenAI/Azure/Mock) | Configurable interface (`IAIService`) allowing hot-swapping between enterprise LLMs, internal models, or offline mock mode. |

---

## 9. Assumptions & Constraints

### Assumptions
1. Customers have access to modern web browsers (Chrome, Edge, Safari, Firefox) with JavaScript enabled.
2. The initial deployment environment assumes an accessible SQL Server instance (local Developer Edition, Docker container, or Azure SQL).
3. Cloud storage credentials can be provisioned via environment variables or IAM roles in staging/production environments; a local disk fallback is maintained for disconnected environments.
4. The AI assistant functions as a human-in-the-loop co-pilot: it never commits financial decisions or replies without agent review.

### Limitations
1. Initial Phase 1 scope is strictly limited to codebase foundation, Clean Architecture solution setup, build verification, and architectural documentation.
2. Financial transactions (actual funds transfers, payment gateway integration) are simulated via product applications and account balances; live clearing house (ACH/SWIFT) integration is out of scope.
3. Mobile application deployment is out of scope; the web application is fully responsive across desktop, tablet, and mobile viewports.
