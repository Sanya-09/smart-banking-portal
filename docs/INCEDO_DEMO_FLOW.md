# Smart Banking Portal — Timed Recording Sequence (5m 15s)

**Target Duration:** 5 minutes 15 seconds (within the 4–6 minute requirement)
**Core Storyline:** `Customer -> Banking Product -> Application Submission -> KYC Upload -> Support Ticket -> Agent Review -> Admin Oversight`

---

## Master Timeline Summary

| Time | Duration | Role / Window | Route / Screen | Primary Focus |
| :--- | :--- | :--- | :--- | :--- |
| `0:00 – 0:45` | 45s | Public / Intro | `/login` -> `/dashboard` | Problem statement & unified wealth workflow |
| `0:45 – 1:25` | 40s | Architecture | `/dashboard` | .NET 8 Clean Architecture, Neon PostgreSQL, Backblaze B2 |
| `1:25 – 1:45` | 20s | Customer | `/dashboard` -> `/profile` | KYC tier & client risk suitability profile |
| `1:45 – 2:20` | 35s | Customer | `/products` -> `/applications/new` -> `/applications/:id` | Catalog inspection & `$100,000` application submission |
| `2:20 – 2:45` | 25s | Customer | `/kyc` | Synthetic PDF upload to private Backblaze B2 (`Pending Verification`) |
| `2:45 – 3:05` | 20s | Customer | `/tickets` -> `/tickets/:id` | Support ticket creation |
| `3:05 – 3:45` | 40s | Support Agent | `/agent/dashboard` -> `/agent/tickets/:id` | Queue, Customer 360 context, claim/reply & AI Copilot framing |
| `3:45 – 4:15` | 30s | Support Agent | `/agent/kyc` | Compliance review & document verification (`Verified`) |
| `4:15 – 4:30` | 15s | Admin | `/admin/dashboard` -> `/admin/agents` | Organization oversight & staff workload view |
| `4:30 – 5:00` | 30s | Admin | `/agent/applications/:id` -> `/admin/kyc` | Final underwriting approval (`Approved`) & presigned KYC download |
| `5:00 – 5:20` | 20s | Closing | `/admin/dashboard` | Summary of engineering value & honest demo scope |

---

## Beat-by-Beat Screen & Action Plan

### Segment 1: Opening & Architecture (`0:00 – 1:25`)
- **Screen:** Start on `/login` (`https://smart-banking-portal.onrender.com/login`) to briefly show the clean sign-in UI (notice no insecure demo credential buttons are exposed in production), then switch immediately to the pre-authenticated **Customer** window (`/dashboard`).
- **Actions:** Point cursor cleanly over the summary cards (`KYC Tier`, `Applications`, `Support Tickets`).
- **Explain:** Problem statement (fragmented onboarding, insecure document handling, missing support context) + tech stack (.NET 8 Clean Architecture, React 18 + TypeScript, Neon PostgreSQL, Backblaze B2 private storage).

### Segment 2: Customer Onboarding & Submission (`1:25 – 3:05`)
1. **`/profile` (`1:25 – 1:45`):** Show pre-filled synthetic suitability details (`City: Singapore`, `Occupation`, `Risk Tolerance: Moderate`) without typing lengthy fields live.
2. **`/products` -> `/applications/new` -> `/applications/:id` (`1:45 – 2:20`):**
   - Scroll briefly across the 4 wealth banking products.
   - Click details on **12-Month High-Yield Term Deposit** (`WM-FIXED-DEP-12M`), click Apply, enter `$100,000`, and submit.
   - Pause 2 seconds on `/applications/:id` to highlight the generated reference number (`APP-...`) and progression bar (`Submitted`).
3. **`/kyc` (`2:20 – 2:45`):**
   - Select **Government Passport**, upload `demo-passport-sample.pdf`, and click Submit/Upload.
   - Highlight the confirmation row (`Pending Verification`).
4. **`/tickets` (`2:45 – 3:05`):**
   - Click **New Support Ticket**, enter a concise subject (e.g., `"Term Deposit Application & KYC Verification"`), select category & priority, submit, and briefly show the created ticket thread.

### Segment 3: Support Agent Operations (`3:05 – 4:15`)
*(Switch directly to the pre-logged **Support Agent** browser window — no login delay)*
1. **`/agent/dashboard` -> `/agent/tickets` (`3:05 – 3:20`):** Briefly show the agent queue metrics and click into the customer's newly created ticket.
2. **`/agent/tickets/:id` (`3:20 – 3:45`):**
   - Highlight the right-hand **Customer Context** panel (suitability profile, active `$100,000` application, uploaded KYC file).
   - Click **Claim Ticket**, type a short professional reply, and send (**Status -> Pending Customer**).
   - Point briefly to the **AI Assistant Copilot** card and state accurately that live AI generation is intentionally disabled (`HTTP 503`) to maintain zero-cost external API usage.
3. **`/agent/kyc` (`3:45 – 4:15`):**
   - Click **KYC & Compliance** in the left sidebar.
   - Locate the synthetic Passport upload and click **Verify Document** (**Status -> Verified**).

### Segment 4: Admin Oversight & Final Underwriting (`4:15 – 5:20`)
*(Switch directly to the pre-logged **Admin** browser window)*
1. **`/admin/dashboard` -> `/admin/agents` (`4:15 – 4:30`):**
   - Show executive system metrics and click **Staff & Workload** (`/admin/agents`) to show agent ticket distribution and reassignment capability.
2. **`/agent/applications/:id` (`4:30 – 4:50`):**
   - Open the customer's `$100,000` Term Deposit application (either via `/admin/tickets` -> ticket Customer Context -> `Review Application`, or kept open in a second Admin tab).
   - Choose **Approved**, enter concise review notes (`"KYC verified and suitability confirmed."`), submit, and point to the progression bar moving cleanly to **Approved** with timestamp.
3. **`/admin/kyc` & Closing (`4:50 – 5:20`):**
   - Briefly click **Download** on the verified KYC row to demonstrate the 15-minute presigned Backblaze B2 retrieval working end-to-end, then return cleanly to `/admin/dashboard` for your closing summary.

---

## Recovery Tip During Recording
- If Render Free had slept (unlikely after pre-warming `/health`) and an API spinner pauses > 3 seconds, calmly remark that Render Free spins down after 15 minutes of inactivity and wakes automatically with a 65-second resilient frontend timeout — or simply pause and trim the wait if needed.
