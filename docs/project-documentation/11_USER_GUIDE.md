# 11 — User Guide

Practical operational guide for **Customers**, **Support Agents**, and **Administrators** using the deployed portal (`https://smart-banking-portal.onrender.com`).

---

## Table of Contents

1. [End-to-End Platform Workflow](#1-end-to-end-platform-workflow)
2. [Customer Guide](#2-customer-guide)
3. [Support Agent Guide](#3-support-agent-guide)
4. [Administrator Guide](#4-administrator-guide)

---

## 1. End-to-End Platform Workflow

```mermaid
flowchart LR
    C1["Customer Registers & Sets Suitability"] --> C2["Customer Applies for Banking Product"]
    C2 --> C3["Customer Uploads Private KYC Document"]
    C3 --> C4["Customer Opens Support Ticket (Optional)"]
    C4 --> A1["Support Agent Claims & Replies with Customer Context"]
    A1 --> A2["Support Agent Verifies or Rejects KYC Document"]
    A2 --> AD1["Admin Reviews Workload & Approves / Rejects Application"]
```

---

## 2. Customer Guide

### 2.1 Register & Sign In
1. Visit `https://smart-banking-portal.onrender.com/register`.
2. Enter your **Full Name**, **Email**, optional **Phone Number**, and a strong **Password** (minimum 8 characters), then click **Create Account**.
3. Sign in at `/login` to arrive on your **Customer Dashboard** (`/dashboard`). *(Note: If the free backend was idle, the first login request may wait up to ~60 seconds while the server wakes.)*

### 2.2 Update Suitability Profile (`/profile`)
1. Open **Profile** from the left navigation sidebar.
2. Fill in residential details, **Occupation**, **Annual Income**, and **Risk Tolerance** (`Conservative`, `Moderate`, or `Aggressive`).
3. Click **Save Changes** — notice your current **KYC Tier** starts at `Tier0_Unverified`.

### 2.3 Browse Wealth Products & Submit an Application (`/products` -> `/applications/new`)
1. Open **Wealth Products** (`/products`) to compare active offerings, minimum deposits, and yields.
2. Click **View Details** or **Apply Now**, choose your **Requested Allocation** (`>=` product minimum deposit), and submit.
3. Track live underwriting progress (`Submitted` -> `Under Review` -> `Approved` / `Rejected`) under **My Applications** (`/applications`).

### 2.4 Upload & Manage KYC Documents (`/kyc`)
1. Open **KYC & Compliance** (`/kyc`).
2. Select the document type (for example `Passport`), choose a `.pdf`, `.jpg`, `.jpeg`, or `.png` file (`<= 10 MB`), and upload.
3. Your file is stored privately (`Pending Verification`). You can download your own documents via secure 15-minute presigned links or delete `Pending Verification` / `Rejected` files. Once verified by compliance, a document cannot be deleted by the customer.

### 2.5 Create & Track Support Tickets (`/tickets`)
1. Open **Support** (`/tickets`), click **New Ticket**, fill **Subject**, **Category**, **Priority**, and initial message.
2. Click any ticket row (`/tickets/:id`) to post follow-up messages and view agent responses.

---

## 3. Support Agent Guide

> Support Agents sign in at `/login` using provisioned staff credentials (`<seeded-agent-email>`) and are routed automatically to `/agent/dashboard`.

### 3.1 Agent Queue & Ticket Handling (`/agent/tickets` -> `/agent/tickets/:id`)
1. Open **Support Ticket Queue** (`/agent/tickets`) to inspect unassigned (`Open`) and active cases.
2. Click a ticket to open `/agent/tickets/:id`. On the right panel, review **Client Profile & Risk Overview**, **Active Banking Applications**, **KYC Compliance Records**, and **Prior Support Tickets**.
3. Click **Claim Ticket** to assign the unassigned case to yourself (`In Progress`).
4. Enter a reply under **Compose Agent Response** and send (moves `In Progress` tickets to `Pending Customer`).
5. Update **Status** (`Open`, `In Progress`, `Pending Customer`, `Resolved`, `Closed`) or **Priority** using the top dropdown controls.
6. *(AI Copilot Note: In the free demo without an external AI key, clicking **Run Analysis** displays `"Live AI Provider Key Required"`.)*

### 3.2 Agent KYC Review (`/agent/kyc`)
1. Open **KYC & Compliance** (`/agent/kyc`) in the sidebar.
2. Click **Download** to inspect a pending document via a temporary presigned URL.
3. Click **Verify Document** (`Verified`, which advances the customer's KYC Tier to `Tier1_BasicVerified`) or **Reject** with an explanatory rejection reason.

---

## 4. Administrator Guide

> Administrators sign in at `/login` using provisioned Admin credentials (`<seeded-admin-email>`) and are routed to `/admin/dashboard`.

### 4.1 System Oversight & Agent Workload (`/admin/dashboard`, `/admin/agents`)
1. Use **System Oversight** (`/admin/dashboard`) to monitor organization-wide ticket volume, high-priority counts, and distributions.
2. Open **Staff & Workload** (`/admin/agents`) to inspect each agent's assigned and resolved ticket counts.
3. Under **Ticket Management** (`/admin/tickets`), use **Reassign** to balance tickets across agents.

### 4.2 Final Application Underwriting (`/agent/applications/:id`)
1. Open any customer's application from the ticket Customer Context panel (`Review Application`).
2. Select **Decision Status** (`Under Review`, `Approved`, or `Rejected`), enter **Review Notes**, and submit. Decision timestamps and notes persist permanently for audit review.

### 4.3 Admin KYC Compliance Governance (`/admin/kyc`)
1. Open **KYC & Compliance** (`/admin/kyc`) to verify, reject, download, or (exclusively for Admins) permanently **Delete** any KYC record (including `Verified` documents) from both the database and private Backblaze B2 object storage.

---

**Previous:** [10 — Known Limitations and Future Scope](10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md) | **Next:** [12 — Glossary and Terminology](12_GLOSSARY_AND_TERMINOLOGY.md)
