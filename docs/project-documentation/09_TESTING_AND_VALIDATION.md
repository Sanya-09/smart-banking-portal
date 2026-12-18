# 09 — Testing and Validation

All results below strictly reflect executed verification runs observed in this project, separating **automated test suites** from **live API/cloud integration** and **manual/automated browser acceptance tests**.

---

## Table of Contents

1. [Automated Backend Test Suite (xUnit)](#1-automated-backend-test-suite-xunit)
2. [Frontend TypeScript & Build Verification](#2-frontend-typescript--build-verification)
3. [Cloud Database & Storage Verification](#3-cloud-database--storage-verification)
4. [Live Public Render API End-to-End Verification](#4-live-public-render-api-end-to-end-verification)
5. [Live 3-Role Browser Acceptance Testing](#5-live-3-role-browser-acceptance-testing)

---

## 1. Automated Backend Test Suite (xUnit)

- **Command:** `dotnet test backend/BankingPortal.sln --no-restore --verbosity normal`
- **Result:** **84 / 84 tests PASSED** (`0` failed, `0` skipped; build `0` warnings, `0` errors).
- **Test Files Covered:**
  - `AuthServiceTests.cs` — Registration, duplicate email conflict (`409`), login, invalid password (`401`), refresh-token rotation & reuse blocking.
  - `SecurityTests.cs` — PBKDF2 unique salt/hashing, JWT claims, Production secret/placeholder validation (`SecurityConfigurationValidator`), DB provider selection, environment-only staff seeding.
  - `ApplicationAndTicketTests.cs` — Application creation, minimum deposit validation, cross-customer tenant isolation on applications and tickets.
  - `AgentAndAdminSupportTests.cs` — Ticket claiming, status/priority updates, customer context access, agent stats, admin-only assignment RBAC (`403` for non-Admins).
  - `ReviewWorkflowsTests.cs` — Application approval/rejection and KYC verify/reject workflows, invalid transitions, customer review/delete blocks.
  - `KycStorageTests.cs` — File extension/MIME/magic-byte validation (`PDF`, `JPEG`, `PNG`), oversized file rejection, presigned URL generation, S3 exception mapping, tenant isolation, customer (10-doc) & global (500 MB) quotas, AWS S3 `AES256` default vs Backblaze B2 `ServiceUrl` + `ForcePathStyle` config.
  - `AiAssistantServiceTests.cs` — Mocked LLM analysis & suggested replies, malformed JSON error handling (`502`), unconfigured API key fail-closed (`503` / `AiConfigurationException`), customer RBAC block (`403`).
  - `LiveDatabaseTests.cs` — Verified live relational schema table expectations (`LiveSqlServer_ShouldContainAllExpectedTables`).

---

## 2. Frontend TypeScript & Build Verification

- **TypeScript Compiler Check:** `./frontend/node_modules/.bin/tsc -p frontend/tsconfig.json --noEmit` -> **PASS (`0` errors)**.
- **Production Vite Build (on Render Static Site deploy `dep-dchsp96c6qcc7389omfg`):** `npm ci && npm run build` (`vite v6.4.6`) transformed `1,683` modules cleanly into `dist/` in `22.8s`.
- **Bundle Security Inspection:** Verified live bundle (`index-DGMBSH7L.js`) embeds `https://smart-banking-api-4dr6.onrender.com/api`, contains **zero** `localhost` API references, and contains **zero** demo or staff credentials.

---

## 3. Cloud Database & Storage Verification

### Neon PostgreSQL (`SmartBankingPortalDb`)
- Verified TLS (`SslMode.Require`) on both direct (`ep-small-silence-biusi1ly...`) and pooled (`...-pooler...`) Singapore endpoints.
- Applied `InitialPostgresCreate` (`8.0.11`) over `NEON_DIRECT_URL` and verified all **12 tables** + **4 seeded products**.
- Executed live pooled container E2E test (`8/8` concurrent pooled queries `200 OK`, customer register/login/profile update/re-read, cleanup verified).

### Backblaze B2 (`smart-banking-kyc-demo`)
- Verified live S3-compatible round-trip through Production backend container:
  - Synthetic 218-byte PDF upload (`POST /api/kyc/upload`) -> `201 Created`.
  - Anonymous S3 unsigned URL (`401`), B2 friendly URL (`401`), unauthenticated API (`401`), cross-customer API (`403`).
  - Presigned URL (`GET /api/kyc/{id}/download-url`, 15 min) -> HTTPS `200 OK`, exact `218` byte & SHA-256 match.
  - Deletion (`DELETE /api/kyc/{id}` -> `204`) -> post-delete `404` on both API and Backblaze B2.
  - Live quota safeguard check (`KYC__MaxDocumentsPerCustomer=1`) -> 1st upload `201`, 2nd blocked `400`.
- Confirmed AWS S3 defaults in `appsettings.json` (`ap-southeast-2`) remained untouched.

---

## 4. Live Public Render API End-to-End Verification

Executed directly against `https://smart-banking-api-4dr6.onrender.com` and `https://smart-banking-portal.onrender.com`:
- `GET /health` -> `200 Healthy` (**PASS**)
- Swagger disabled (`/swagger/index.html`, `/swagger/v1/swagger.json`) -> `404` (**PASS**)
- CORS strict check (`smart-banking-portal.onrender.com` allowed; `evil.example.com` blocked) -> **PASS**
- Products (`4`), Customer auth/profile, Staff logins (`SupportAgent`, `Admin`), Application submit/cross-tenant `403`/Admin approve (`200`), Tickets create/cross-tenant `403`/claim/message, AI `503` disabled, Admin metrics RBAC (`403`/`403`/`200`), KYC B2 upload/verify/customer-delete-blocked/admin-delete, Refresh token rotation & reuse `401` -> **ALL PASS**
- *(Honest observation during E2E: `Notifications` table count remained `0` because notification generation is not implemented.)*

---

## 5. Live 3-Role Browser Acceptance Testing

Executed in an automated real browser session against `https://smart-banking-portal.onrender.com` using synthetic test customer (`accept.cust@example.test`) and seeded staff accounts:
- **Customer UI:** Registration, login, profile update/reload persistence, 4 wealth products + `$100,000` Term Deposit application submission, synthetic PDF KYC upload (`Pending Verification`), support ticket creation & reply, RBAC redirect on `/agent/dashboard` & `/admin/dashboard`, sign out -> **PASS**.
- **Support Agent UI:** Login, `/agent/dashboard`, `/agent/tickets` claim & reply (`Pending Customer`), Customer 360 context load, AI Copilot `503` graceful UI banner (`"Live AI Provider Key Required"`), `/agent/kyc` **Verify Document** (`Verified`), RBAC redirect on `/admin/dashboard` & `/admin/agents`, nested SPA reload -> **PASS**.
- **Admin UI:** Login, `/admin/dashboard`, `/admin/agents` workload view, `/agent/applications/:id` underwriting **Approved** + reload persistence, `/admin/kyc` B2 presigned download (`200 OK`) & **Admin Delete** (`204`), `/admin/tickets` ticket reassignment -> **PASS**.
- **Browser Telemetry:** `0` uncaught JS / `pageerror` exceptions; `0` unexpected `>= 400` network responses (only expected AI `503` on explicit Analyze click and `404` on initial unanalyzed `/ai/analysis` poll).
- **Cleanup Verified:** Disposable test customer and all test applications/tickets/KYC rows deleted after testing (`2` staff accounts + `4` products preserved).

---

**Previous:** [08 — Deployment and Configuration](08_DEPLOYMENT_AND_CONFIGURATION.md) | **Next:** [10 — Known Limitations and Future Scope](10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md)
