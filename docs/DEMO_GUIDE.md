# End-to-End Demonstration & Setup Guide
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. Quick Verification & Live Server Status

The application foundation, live Microsoft SQL Server database, and Phase 2 backend capabilities are currently active and listening:

| Service | Local URL / Port | Status | Description |
| :--- | :--- | :--- | :--- |
| **SQL Server** | `localhost:1433` | **Running** (Docker: `sqlserver`) | Microsoft Azure SQL Edge Engine |
| **Backend API** | `http://localhost:5001` | **Running** (Kestrel) | ASP.NET Core 8 Web API (Port 5001 avoids macOS AirPlay 5000 conflict) |
| **Swagger UI** | `http://localhost:5001/swagger` | **Running** (200 OK) | Interactive OpenAPI 3.0 testing dashboard |
| **Health Check** | `http://localhost:5001/health` | **Running** (200 OK) | Returns `Healthy` |
| **Frontend Client** | `http://localhost:3000` | **Running** (Vite) | React + TypeScript + Tailwind SPA |

---

## 2. Prerequisites & Local Environment

- **.NET SDK:** `.NET 8.0 SDK` (Tested with version 8.0.428 on macOS arm64)
- **Node.js:** `v20.x` or later (Tested with Node v24.21.0, npm 11.19.0)
- **Docker / Colima:** Colima VM runtime with Docker CLI (ARM64-native `mcr.microsoft.com/azure-sql-edge:latest`)

---

## 3. Database Setup & Migrations (SQL Server)

### 3.1 Local SQL Server via Docker
If starting a fresh environment:
```bash
# 1. Start SQL Server container on port 1433
docker run -d --name sqlserver -p 1433:1433 \
  -e "ACCEPT_EULA=Y" \
  -e "MSSQL_SA_PASSWORD=YourStrongPasswordHere!123" \
  mcr.microsoft.com/azure-sql-edge:latest

# 2. Check port connectivity
nc -zv localhost 1433
```

### 3.2 Running Migrations
To apply the EF Core migrations against SQL Server:
```bash
cd backend
dotnet dotnet-ef database update --project BankingPortal.Infrastructure --startup-project BankingPortal.API
```
Alternatively, apply the pre-generated idempotent SQL script:
```bash
sqlcmd -S localhost,1433 -U sa -P "YourStrongPasswordHere!123" -i docs/migrations.sql
```

> [!NOTE]
> The backend application automatically runs `BankingDbContextInitialiser` on startup. If the database does not exist, it applies pending migrations and seeds 4 wealth management banking products (`WM-ADVISORY-PREMIER`, `WM-FIXED-DEP-12M`, `WM-GROWTH-ESG`, `WM-CREDIT-LINE`).

---

## 4. Automated Verification Scripts

### 4.1 End-to-End Live API & Database Test Script
Execute the comprehensive Python verification script against the live backend and SQL Server:
```bash
python3 backend/verify_live_api.py
```
This script exercises:
1. Health check verification (`GET /health`)
2. Customer registration (`sarah.jenkins@example.com`)
3. Customer login and JWT access/refresh token generation
4. Bad credential rejection (HTTP 401 Unauthorized)
5. Customer profile retrieval and update (`GET /api/customers/me`, `PUT /api/customers/me`)
6. Seeded product retrieval (`GET /api/products`)
7. Wealth product application submission (`POST /api/applications`)
8. Customer application retrieval (`GET /api/applications`)
9. Support ticket creation with initial message (`POST /api/tickets`)
10. Ticket retrieval and follow-up message posting (`GET /api/tickets/{id}`, `POST /api/tickets/{id}/messages`)
11. Refresh token rotation (`POST /api/auth/refresh`)
12. Multi-tenant customer data isolation: Bob Miller registering and receiving HTTP 403 Forbidden when attempting to access Sarah's application or ticket.

---

## 5. Manual Testing Implemented APIs (Step-by-Step)

You can execute these requests using `curl` or directly via the interactive Swagger UI at `http://localhost:5000/swagger`.

### Step 1: Check System Health
```bash
curl -i http://localhost:5000/health
# Returns HTTP 200 OK "Healthy"
```

### Step 2: Register New Customer
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sarah.jenkins@example.com",
    "password": "Password123!",
    "fullName": "Sarah Jenkins",
    "phoneNumber": "+1-555-0199"
  }'
```

### Step 3: Login & Obtain JWT Token
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "sarah.jenkins@example.com",
    "password": "Password123!"
  }'
```
*Note the `token` and `refreshToken` in the response.*

### Step 4: Access Protected Profile (Requires Token)
```bash
export TOKEN="<paste-token-here>"

curl -X GET http://localhost:5000/api/customers/me \
  -H "Authorization: Bearer $TOKEN"
```

### Step 5: Browse Wealth Products
```bash
curl -X GET http://localhost:5000/api/products
```

### Step 6: Submit Product Application
```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "dad36b81-6e6e-4540-9c75-ba825c9b5961",
    "requestedAmount": 150000.00
  }'
```

### Step 7: Raise Support Ticket
```bash
curl -X POST http://localhost:5000/api/tickets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Question regarding advisory onboarding timeline",
    "category": "WealthAdvisory",
    "priority": 1,
    "initialMessage": "Hello, I submitted my application and would like to schedule an onboarding call."
  }'
```

### Step 8: Rotate Refresh Token
```bash
curl -X POST http://localhost:5000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "<refresh-token-from-step-3>"
  }'
```

---

## 6. Automated Test Suite Execution

Run the complete automated test suite (including live SQL Server schema tests):
```bash
cd backend
dotnet test BankingPortal.Tests/BankingPortal.Tests.csproj -m:1
```
**Results:** **14 Passed, 0 Failed, 0 Skipped** (All security, auth, application, tenant isolation, and live SQL Server schema tests pass).

---

## 7. Interactive Web UI Testing Guide (Customer Portal)

You can explore the full customer journey directly in your web browser:

1. **Launch Browser:** Open `http://localhost:3000`
2. **Client Sign In:**
   - URL: `http://localhost:3000/login`
   - Verified Client Accounts:
     - `alex.morris@wealthclient.com` (Registered in Phase 3 QA with submitted application `APP-20261121-021EF1`, ticket `TCK-20261121-914340`, and Aggressive risk profile)
     - `sarah.jenkins@example.com` (Verified Phase 2/3 account)
   - Or click **Register client profile** (`http://localhost:3000/register`) to onboard any fresh customer account.
3. **Portfolio Dashboard (`/dashboard`):**
   - Review personalized greeting, profile completion meter, KYC compliance badge, and submitted applications count.
   - Inspect recent applications and advisory inquiries pulled directly from SQL Server.
4. **Explore Wealth Products (`/products`):**
   - Browse 4 institutional banking products (`WM-ADVISORY-PREMIER`, `WM-FIXED-DEP-12M`, `WM-GROWTH-ESG`, `WM-CREDIT-LINE`).
   - Filter by category tab (*All Portfolios*, *Wealth Advisory*, *Fixed Term Deposits*, *Sustainable Equities*, *Secured Lending*).
   - Click **Product Details** to open the full terms and APY specification modal.
   - Click **Apply Now** on any product card.
5. **Submit Product Application (`/applications/new`):**
   - Product is preselected; enter capital allocation (validates minimum deposit threshold).
   - Select primary objective and source of funds.
   - Click **Proceed to Review & Acknowledgement**.
   - Check legal disclosure checkbox and click **Submit Application to Underwriting**.
6. **Track Applications (`/applications` and `/applications/:id`):**
   - View newly submitted application with reference number `APP-YYYYMMDD-XXXXXX`.
   - Click to inspect the 4-stage visual underwriting progression pipeline.
7. **KYC Document Compliance (`/kyc`):**
   - Review registered compliance documents and verification tiers.
   - Click **Register KYC Document** to record document classification and metadata.
8. **Support & Advisory Inquiries (`/tickets` and `/tickets/:id`):**
   - Review existing support tickets or click **Create Support Ticket**.
   - Click into a ticket thread to view chronological messages and submit a customer reply.
9. **Manage Client Profile (`/profile`):**
   - Update address, occupation, annual income, and risk tolerance profile (*Conservative*, *Moderate*, *Aggressive*).
   - Click **Save Profile Changes** to persist to SQL Server.

---

## 8. Agent & Admin Interactive Testing Guide (Phase 4)

Phase 4 implements dedicated role-based portals for Support Agents and Executive Administrators, with backend-enforced authorization and real-time SQL Server persistence.

### 8.1 Demo Credentials

| Role | Name | Email | Password | Home Portal |
| :--- | :--- | :--- | :--- | :--- |
| **Support Agent** | Marcus Vance | `agent.marcus@smartbank.internal` | `AgentPassword123!` | `/agent/dashboard` |
| **Executive Admin** | Elena Rostova | `admin.elena@smartbank.internal` | `AdminPassword123!` | `/admin/dashboard` |
| **Wealth Client** | Sarah Jenkins | `sarah.jenkins@example.com` | `Password123!` | `/dashboard` |
| **Wealth Client** | Alex Morris | `alex.morris@wealthclient.com` | `SecurePassword123!` | `/dashboard` |

> [!TIP]
> On the sign-in page (`http://localhost:3000/login`), use the 1-click **Quick Demo Fill** buttons (`Customer`, `Agent Marcus`, `Admin Elena`) to instantly populate credentials.

### 8.2 Agent Workflow Demonstration

1. **Sign In as Agent:**
   - Click **Agent Marcus** and submit.
   - Redirects to `/agent/dashboard`.
2. **Inspect Agent Dashboard (`/agent/dashboard`):**
   - Triage counter tiles: *Assigned to Me*, *Unassigned Queue*, *High/Critical Priority*, *Open*, *In Progress*, *Resolved*.
   - Priority and Category breakdown progress bars.
   - Triage Queue table with quick **Claim** and **Open** actions.
3. **Explore Ticket Queue (`/agent/tickets`):**
   - Switch between triage tabs: *All Tickets*, *Assigned to Me*, *Unassigned Queue*.
   - Filter by status dropdown (*Open*, *In Progress*, *Pending Customer*, *Resolved*, *Closed*).
   - Filter by priority dropdown (*Low*, *Medium*, *High*, *Critical*).
   - Filter by category dropdown.
   - Search across ticket numbers, subjects, customer names, or agent names.
4. **Inspect Ticket Detail & Customer Context Panel (`/agent/tickets/:id`):**
   - Click **Open** on any ticket (e.g. `TCK-20261121-914340`).
   - Observe the **2-Column Split Workspace**:
     - **Left Column:** Full chronological communication thread between client and support agents. Includes live Status and Priority editors and the **Compose Agent Response** box.
     - **Right Column (Customer Context Panel):**
       - **Client Profile & Wealth Attributes:** Risk tolerance tier, reported annual income, occupation, and verified KYC status.
       - **Active Banking Applications:** All wealth product applications on file for this client with live statuses and requested amounts.
       - **KYC Compliance Records:** Uploaded compliance documents with verification timestamps.
       - **Prior Support Tickets:** Previous inquiries filed by this customer.
       - **Phase 5 AI Docking Anchor:** Clearly marks where conversational summarization, sentiment analysis, and next-best actions will integrate.
5. **Execute Agent Actions:**
   - Change ticket status from *Open* to *In Progress* via the top header dropdown (persisted to SQL Server via `PATCH /api/tickets/{id}/status`).
   - Change priority to *High* (persisted via `PATCH /api/tickets/{id}/priority`).
   - Type an agent reply (e.g. *"Hello Alex, our wealth advisory desk has received your request and is reviewing your portfolio rebalancing."*) and click **Send Response**.
   - Notice the message appears instantly in the conversation thread with a `SupportAgent` badge.

### 8.3 Administrator Workflow Demonstration

1. **Sign In as Admin:**
   - Click **Admin Elena** on the login page and submit.
   - Redirects to `/admin/dashboard`.
2. **Inspect Executive Oversight (`/admin/dashboard`):**
   - System KPIs: *Total System Tickets*, *Awaiting Allocation*, *Escalated Cases*, *Open & In Progress*, *Resolved Cases*, and *Staff Count*.
   - System-wide priority and category distributions.
   - Support Staff Workload summary table with workload health status badges (*Optimal*, *Moderate*, *High Load*).
3. **Manage Global Tickets & Reassignment (`/admin/tickets`):**
   - Access global ticket directory across all clients and agents.
   - Click **Reassign** on any ticket row to open the **Reassign Support Ticket Modal**.
   - Select a target agent from the dropdown (e.g. *Marcus Vance (SupportAgent)*).
   - Click **Confirm Assignment** (persisted via `PUT /api/tickets/{id}/assign`).
   - Confirm the assigned agent column updates immediately.
4. **Staff Directory & Resource Balancing (`/admin/agents`):**
   - View staff cards displaying Total Active Tickets, Total Resolved Cases, and individual staff member profiles.
   - Review individual agent load balance ratings.

### 8.4 Role-Based Security & Authorization Isolation

To verify strict security boundaries:
1. Sign in as Customer (`sarah.jenkins@example.com`).
2. Attempt to manually navigate to `http://localhost:3000/agent/dashboard` or `http://localhost:3000/admin/dashboard`.
3. Notice that `ProtectedRoute` blocks unauthorized access and redirects the customer back to `/dashboard`.
4. Run curl commands with a customer JWT token against `/api/admin/metrics` or `/api/tickets/{id}/claim`:
   - Returns **HTTP 403 Forbidden**, verifying that authorization is enforced on the backend, not solely in the browser.

---

### 8.5 AI-Powered Support Assistant Demonstration (Phase 5)

Phase 5 equips banking support agents with an intelligent AI Copilot docked directly inside the ticket workspace (`/agent/tickets/:id`).

#### 1. Configuring the LLM Provider
The AI Copilot connects to any OpenAI or Azure OpenAI compatible endpoint:
```bash
# In your terminal before starting the backend:
export AI__ApiKey="sk-..."
export AI__Model="gpt-4o-mini"
# Optional (defaults to OpenAI API):
export AI__Endpoint="https://api.openai.com/v1"
```
Or in `backend/BankingPortal.API/appsettings.Development.json`:
```json
{
  "AI": {
    "Provider": "OpenAI",
    "ApiKey": "sk-...",
    "Model": "gpt-4o-mini",
    "Endpoint": "https://api.openai.com/v1",
    "TimeoutSeconds": 45
  }
}
```

#### 2. Unconfigured Provider Guardrails
If no API key is set:
1. Navigate to `/agent/tickets/:id` as Agent Marcus.
2. The **AI Intelligence Assistant** dock renders a blue guidance banner:
   > *"AI Copilot Configuration Required: Please configure `AI:ApiKey` (or environment variable `AI__ApiKey`) in the backend to activate real-time LLM features."*
3. The application gracefully disables AI analysis without displaying fabricated mock data or hallucinated predictions.

#### 3. Live AI Copilot Journey (With Configured Key)
1. **Trigger AI Analysis:**
   - In the AI Intelligence Assistant dock, click **Run Analysis** (or **Refresh**).
   - The button shows an animated spinner and executes `POST /api/tickets/{id}/ai/analyze`.
2. **Review Summarization:**
   - On the **Overview** tab, review the structured summary:
     - **Main Concern:** High-level executive synthesis of the customer's request.
     - **Key Facts:** Important context (application numbers, wealth tier, dates).
     - **Actions Taken:** Prior steps logged in the ticket.
     - **Unresolved Issues:** Outstanding questions requiring resolution.
3. **Sentiment & Urgency Scoring:**
   - Switch to the **Sentiment** tab.
   - View sentiment classification (*Positive*, *Neutral*, *Negative*, *Urgent/Distressed*), confidence meter (0-100%), and reasoning.
   - Note: The ticket's priority is **never** automatically changed, honoring human-in-the-loop governance.
4. **Intent & Category Recommendations:**
   - Switch to the **Intent & Category** tab.
   - Inspect detected customer intent and recommended ticket category.
   - Click **Accept & Apply Category** to update the ticket category via `POST /api/tickets/{id}/ai/apply-category`. The ticket header reflects the change immediately.
5. **Contextual Suggested Replies:**
   - Switch to the **Suggested Replies** tab.
   - Explore three pre-drafted replies:
     - **Concise:** Fast, bullet-pointed or 1-2 sentence response.
     - **Professional:** Formal, empathetic wealth management response.
     - **Detailed:** Comprehensive, policy-informed breakdown.
   - Click **Insert into Composer** to copy into the reply box for further agent editing.
   - Alternatively, edit directly in the modal and click **Review & Send Reply**.
6. **Next-Best Action Checklist:**
   - Switch to the **Next Best Action** tab.
   - Review advisory recommended actions categorized by urgency (*High*, *Medium*, *Low*).

---

## 7.5 Phase 6: AWS S3 Secure KYC Document Storage Walkthrough

### 1. AWS S3 Target Configuration
The backend is pre-configured with the dedicated S3 bucket:
- **Bucket:** `smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an`
- **Region:** `ap-southeast-2` (Asia Pacific, Sydney)
- **Bucket Properties:** Block Public Access = Enabled, Versioning = Enabled, SSE-S3 AES-256 Default Encryption.

To run against live AWS S3 locally, configure credentials via standard AWS credential mechanisms:
```bash
# Option A: Standard environment variables
export AWS_ACCESS_KEY_ID="AKIA..."
export AWS_SECRET_ACCESS_KEY="..."
export AWS_DEFAULT_REGION="ap-southeast-2"

# Option B: AWS CLI profile
aws configure --profile default
```
*(In production AWS ECS/EC2 environments, credentials are automatically resolved via Task IAM Roles without any stored keys).*

---

### 2. Testing KYC Binary Document Upload via cURL

#### Step 1: Obtain a Customer JWT
```bash
CUSTOMER_TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"customer.john@smartbank.internal","password":"Password123!"}' \
  | jq -r '.token')
```

#### Step 2: Upload a KYC Document (Direct Streaming Upload)
Upload a passport PDF or driver's license image:
```bash
# Create a test PDF with valid magic bytes (%PDF-)
echo "%PDF-1.4 sample passport content" > test_passport.pdf

# Upload to S3
curl -X POST http://localhost:5000/api/kyc/upload \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -F "file=@test_passport.pdf;type=application/pdf" \
  -F "documentType=Passport"
```
*Response (HTTP 201 Created):*
```json
{
  "id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
  "customerId": "...",
  "documentType": "Passport",
  "storageProvider": "AWS_S3",
  "originalFileName": "test_passport.pdf",
  "contentType": "application/pdf",
  "status": "PendingVerification"
}
```

---

### 3. Testing Pre-Signed S3 Upload Flow

#### Step 1: Request Pre-Signed Upload URL (15-Minute Expiry)
```bash
curl -X POST http://localhost:5000/api/kyc/upload-url \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "documentType": "DriversLicense",
    "originalFileName": "license_front.png",
    "contentType": "image/png",
    "fileSizeBytes": 524288
  }'
```
*Returns `uploadUrl`, `objectKey`, `documentId`, and `expiresInMinutes: 15`.*

#### Step 2: Direct Upload to S3 using PUT
```bash
# Upload binary directly to AWS S3 using the signed PUT URL
curl -X PUT "$UPLOAD_URL" \
  -H "Content-Type: image/png" \
  --data-binary @license_front.png
```

#### Step 3: Confirm Upload
```bash
curl -X POST "http://localhost:5000/api/kyc/$DOCUMENT_ID/confirm-upload" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"
```

---

### 4. Downloading KYC Documents via Secure Pre-Signed GET URL

#### Generate Pre-Signed Download URL
```bash
curl -X GET "http://localhost:5000/api/kyc/$DOCUMENT_ID/download-url" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"
```
*Returns `downloadUrl` expiring in 15 minutes with `response-content-disposition=attachment` forcing download rather than inline execution.*

---

### 5. Verifying S3 Storage in AWS Console / AWS CLI
To verify the uploaded document in the bucket:
```bash
aws s3 ls s3://smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an/kyc/ --recursive
```
*You will observe the structured, unguessable key format:*
`kyc/<customerId>/<documentId>_<guid>.<ext>`




