# Smart Banking Portal — Incedo Leadership Demo Script (~5 min 15 sec)

> **Presenter Note:** Speak at a steady, conversational pace. Keep all passwords and `.env.*` files off-screen, and use pre-authenticated role windows or pause-resume cuts between roles so recording time stays focused on the product and architecture.

---

## [0:00 – 0:45] Introduction & Problem Statement (~45s)

*(Screen: Clean landing view of `https://smart-banking-portal.onrender.com/login`)*

> "Hello everyone, today I am walking you through the **Smart Banking Portal** — an end-to-end wealth management, KYC compliance, and customer support platform I engineered to solve a common fragmentation problem in digital banking.
>
> In many legacy wealth onboarding workflows, product applications live in one system, identity documents are emailed or stored insecurely, and support teams lack context when a high-value client asks about their status.
>
> The Smart Banking Portal unifies that entire lifecycle into a single role-based platform with three distinct workspaces — **Customer**, **Support Agent**, and **Administrator** — enforcing strict tenant isolation, private document storage, and full auditability from end to end."

---

## [0:45 – 1:25] Technology Stack & Architecture (~40s)

*(Screen: Briefly stay on `/login` or transition into Customer `/dashboard`)*

> "From an engineering standpoint, the platform is built with **ASP.NET Core 8** following **Clean Architecture** across four core layers — Domain, Application, Infrastructure, and API — paired with a **React 18 + TypeScript + Vite** frontend.
>
> Persistence runs on **Entity Framework Core 8** with dual-provider support: keeping full Microsoft SQL Server migration compatibility while running live here on **Neon PostgreSQL**. KYC documents are never stored as database binaries or exposed publicly; instead, they go into private S3-compatible object storage on **Backblaze B2** using non-guessable keys and short-lived, 15-minute presigned download URLs.
>
> Now let's follow one complete client journey across all three roles."

---

## [1:25 – 3:05] Customer Experience (~1m 40s)

### 1A. Customer Dashboard & Profile (~20s)
*(Screen: `/dashboard` -> quick glance at `/profile`)*

> "I am signed in as a synthetic wealth client. On the Customer Dashboard, clients see their current KYC verification tier, active applications, and support requests in real time. Under **Profile**, suitability details such as occupation, annual income, and risk tolerance are validated and persisted for underwriting."

### 1B. Wealth Product Catalog & Application Submission (~35s)
*(Screen: `/products` -> open Product Details modal -> `/applications/new` -> `/applications/:id`)*

> "Next, under **Wealth Products**, clients can browse active offerings such as term deposits, ESG equity portfolios, premier advisory, and secured credit lines. Opening a product shows eligibility thresholds and yields. Let's apply for the **12-Month High-Yield Term Deposit** with a requested allocation of `$100,000`.
>
> Submitting the application generates a unique reference number and initializes an underwriting progression tracker starting at **Submitted**."

### 1C. Private KYC Upload (~25s)
*(Screen: `/kyc` -> select Passport -> upload `demo-passport-sample.pdf`)*

> "To advance beyond Tier 0 verification, the client visits **KYC & Compliance** and uploads a synthetic sample PDF. The backend validates file type, size — capped at 10 MB — and per-customer storage quotas, then stores the file inside our private Backblaze B2 vault under an opaque object key. The document immediately enters **Pending Verification**."

### 1D. Support Ticket Creation (~20s)
*(Screen: `/tickets` -> create ticket -> `/tickets/:id`)*

> "Finally, if the client needs assistance, they open **Support** and submit an inquiry referencing their onboarding request. With that submitted, let's switch to the **Support Agent** desk."

---

## [3:05 – 4:15] Support Agent Workflow (~1m 10s)

### 2A. Agent Queue & Customer 360 Context (~40s)
*(Switch to Support Agent window on `/agent/dashboard` -> `/agent/tickets` -> open the new ticket `/agent/tickets/:id`)*

> "In the **Support Operations Hub**, Support Agent Marcus Vance sees the live queue metrics and opens the client's new ticket. Notice on the right side: without switching tools, the agent gets full **Customer Context** — client suitability profile, active applications, prior tickets, and uploaded KYC compliance documents, strictly scoped by RBAC policies.
>
> Marcus claims the ticket and sends a client response, updating the status to **Pending Customer**.
>
> You will also see the **AI Assistant Copilot** panel here. It is architected with an OpenAI-compatible provider abstraction and persistence metrics, and intentionally disabled in this zero-cost demo environment — failing safely with HTTP 503 rather than fabricating responses."

### 2B. Compliance Document Verification (~30s)
*(Click `/agent/kyc` in sidebar -> click **Verify Document**)*

> "From **KYC & Compliance**, Marcus reviews the uploaded document and marks it **Verified**. That compliance decision is audit-logged and advances the client's KYC verification status, while customers are automatically prevented from verifying their own documents or deleting verified compliance records."

---

## [4:15 – 5:00] Admin Oversight, Underwriting & Security (~45s)

### 3A. Admin Metrics & Workload Management (~15s)
*(Switch to Admin window on `/admin/dashboard` -> brief click to `/admin/agents`)*

> "Finally, switching to **System Administration** as Elena Rostova, administrators get organization-wide KPIs, ticket SLA distributions, and **Staff & Workload** monitoring, where managers can rebalance tickets across support agents."

### 3B. Application Underwriting & Private KYC Retrieval (~30s)
*(Open `/agent/applications/:id` -> set **Approved** + review notes -> brief glance at `/admin/kyc` Download button)*

> "Administrators can also complete final underwriting decisions. Opening the client's `$100,000` Term Deposit application, Elena records review notes and approves the application — locking in a permanent decision timestamp and audit trail. Back on **Admin KYC**, authorized staff can generate a 15-minute presigned download URL directly from private Backblaze B2 storage, while anonymous or cross-tenant requests are strictly blocked with HTTP 401 or 403."

---

## [5:00 – 5:20] Closing Value & Honest Scope (~20s)

*(Screen: Stay cleanly on `/admin/dashboard` or approved `/agent/applications/:id`)*

> "In summary, this platform demonstrates end-to-end financial engineering: Clean Architecture on .NET 8, strict RBAC and tenant isolation, dual-database EF Core portability, and private presigned object storage.
>
> As a note on scope, this public demo intentionally keeps paid external AI keys and production notifications unconfigured while running on free-tier hosting. Thank you for watching — I welcome any questions on the architecture or security model."
