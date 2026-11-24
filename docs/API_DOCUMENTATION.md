# RESTful API Specification
## Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

---

## 1. API Overview & Design Principles

The Smart Banking Portal API is engineered as a clean RESTful interface following OpenAPI 3.0 conventions.

- **Standard Base URI:** `/api`
- **Transport Security:** HTTP/HTTPS supported
- **Data Exchange Format:** JSON (`application/json`) with standard camelCase keys
- **Authentication Scheme:** HTTP Authorization header using the `Bearer` JWT scheme
- **Standard HTTP Status Codes:**
  - `200 OK`: Request succeeded with payload.
  - `201 Created`: Resource successfully created (includes `Location` header).
  - `204 No Content`: Successful execution with no return body.
  - `400 Bad Request`: Validation failure or malformed payload.
  - `401 Unauthorized`: Missing, expired, or invalid JWT bearer token.
  - `403 Forbidden`: Authenticated user lacks required role claims or customer tenant isolation denied access.
  - `404 Not Found`: Requested resource does not exist.
  - `409 Conflict`: Conflict with current resource state (e.g., duplicate email address).
  - `500 Internal Server Error`: Unhandled server exception with sanitized problem details.

---

## 2. Implemented API Endpoints (Phase 2)

| Method | Endpoint | Access / Auth | Description | Status |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Anonymous | Register customer account and create profile | **Implemented** |
| **POST** | `/api/auth/login` | Anonymous | Authenticate credentials and issue JWT + refresh token | **Implemented** |
| **POST** | `/api/auth/refresh` | Anonymous | Rotate refresh token and issue new JWT access token | **Implemented** |
| **POST** | `/api/auth/logout` | Authenticated | Revoke active refresh token | **Implemented** |
| **GET** | `/api/customers/me` | Authenticated (Customer) | Retrieve authenticated customer profile | **Implemented** |
| **PUT** | `/api/customers/me` | Authenticated (Customer) | Update customer profile details | **Implemented** |
| **GET** | `/api/products` | Anonymous / Authenticated | List all active wealth management banking products | **Implemented** |
| **GET** | `/api/products/{id}` | Anonymous / Authenticated | Retrieve specific banking product by GUID | **Implemented** |
| **POST** | `/api/applications` | Authenticated (Customer) | Submit wealth management product application | **Implemented** |
| **GET** | `/api/applications` | Authenticated | List applications (Scoped to customer; all for Agent/Admin) | **Implemented** |
| **GET** | `/api/applications/{id}`| Authenticated | Get application details (Enforces tenant isolation) | **Implemented** |
| **GET** | `/api/kyc` | Authenticated | List KYC document records (Scoped to customer; all for Agent/Admin) | **Implemented** |
| **POST** | `/api/kyc` | Authenticated (Customer) | Register KYC document metadata (Backward compatibility) | **Implemented** |
| **POST** | `/api/kyc/upload` | Authenticated (Customer) | Physical binary upload (PDF/JPEG/PNG) to AWS S3 with magic byte checks | **Implemented** |
| **POST** | `/api/kyc/upload-url` | Authenticated (Customer) | Generate pre-signed AWS S3 upload PUT URL (15 min expiry) | **Implemented** |
| **POST** | `/api/kyc/{id}/confirm-upload` | Authenticated (Customer) | Verify S3 object presence and confirm direct upload | **Implemented** |
| **GET** | `/api/kyc/{id}/download-url` | Authenticated | Generate pre-signed AWS S3 download GET URL (15 min expiry) | **Implemented** |
| **DELETE**| `/api/kyc/{id}` | Authenticated | Delete KYC document from S3 & SQL Server (Customer unverified; Admin all) | **Implemented** |
| **POST** | `/api/tickets` | Authenticated (Customer) | Raise customer support ticket with initial message | **Implemented** |
| **GET** | `/api/tickets` | Authenticated | List tickets (Scoped to customer; all for Agent/Admin) | **Implemented** |
| **GET** | `/api/tickets/{id}` | Authenticated | Get ticket thread details (Enforces tenant isolation) | **Implemented** |
| **POST** | `/api/tickets/{id}/messages`| Authenticated | Post message to ticket thread | **Implemented** |
| **GET** | `/health` | Anonymous | Health check probe (Returns 200 "Healthy") | **Implemented** |
| **GET** | `/swagger` | Anonymous | Interactive Swagger UI & OpenAPI 3.0 specification | **Implemented** |

---

## 3. Implemented Endpoint Contracts & Payloads

### 3.1 Authentication

#### `POST /api/auth/register`
- **Request:**
  ```json
  {
    "email": "sarah.jenkins@example.com",
    "password": "SecurePassword123!",
    "fullName": "Sarah Jenkins",
    "phoneNumber": "+1-555-0199"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "email": "sarah.jenkins@example.com",
    "fullName": "Sarah Jenkins",
    "role": "Customer",
    "message": "Registration successful. You can now log in to access your portal."
  }
  ```

#### `POST /api/auth/login`
- **Request:**
  ```json
  {
    "email": "sarah.jenkins@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "dGhpcy1pcy1hLXNlY3VyZS1yZWZyZXNoLXRva2Vu",
    "expiresAt": "2026-11-21T16:45:00Z",
    "user": {
      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "email": "sarah.jenkins@example.com",
      "fullName": "Sarah Jenkins",
      "role": "Customer"
    }
  }
  ```

#### `POST /api/auth/refresh`
- **Request:**
  ```json
  {
    "refreshToken": "dGhpcy1pcy1hLXNlY3VyZS1yZWZyZXNoLXRva2Vu"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "bmV3LXJlZnJlc2gtdG9rZW4tdmFsdWU=",
    "expiresAt": "2026-11-21T17:45:00Z"
  }
  ```

#### `POST /api/auth/logout`
- **Headers:** `Authorization: Bearer <token>`
- **Request:**
  ```json
  {
    "refreshToken": "bmV3LXJlZnJlc2gtdG9rZW4tdmFsdWU="
  }
  ```
- **Response `204 No Content`**

---

### 3.2 Customer Profile

#### `GET /api/customers/me`
- **Headers:** `Authorization: Bearer <token>`
- **Response `200 OK`:**
  ```json
  {
    "userId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "email": "sarah.jenkins@example.com",
    "fullName": "Sarah Jenkins",
    "phoneNumber": "+1-555-0199",
    "addressLine1": "742 Evergreen Terrace",
    "city": "Springfield",
    "state": "IL",
    "postalCode": "62704",
    "country": "United States",
    "occupation": "Senior Architect",
    "annualIncome": 185000.00,
    "riskTolerance": "Moderate",
    "kycTier": "Tier0_Unverified",
    "updatedAt": "2026-11-21T15:20:00Z"
  }
  ```

#### `PUT /api/customers/me`
- **Headers:** `Authorization: Bearer <token>`
- **Request:**
  ```json
  {
    "fullName": "Sarah Jenkins, Ph.D.",
    "phoneNumber": "+1-555-0199",
    "addressLine1": "742 Evergreen Terrace, Suite 400",
    "city": "Springfield",
    "state": "IL",
    "postalCode": "62704",
    "country": "United States",
    "occupation": "VP of Engineering",
    "annualIncome": 220000.00,
    "riskTolerance": "Aggressive"
  }
  ```
- **Response `200 OK`:** Returns updated profile object.

---

### 3.3 Banking Products

#### `GET /api/products`
- **Query Params:** `?category=WealthAdvisory` (optional)
- **Response `200 OK`:**
  ```json
  [
    {
      "id": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
      "code": "WM-ADVISORY-PREMIER",
      "name": "Premier Wealth Advisory Portfolio",
      "category": "WealthAdvisory",
      "description": "Bespoke wealth management with dedicated portfolio manager and global asset allocation.",
      "minimumDeposit": 100000.00,
      "interestRate": 6.85,
      "currency": "USD",
      "isActive": true
    }
  ]
  ```

---

### 3.4 Applications

#### `POST /api/applications`
- **Headers:** `Authorization: Bearer <token>`
- **Request:**
  ```json
  {
    "productId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "requestedAmount": 150000.00
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "id": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "productId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "productCode": "WM-ADVISORY-PREMIER",
    "productName": "Premier Wealth Advisory Portfolio",
    "applicationNumber": "APP-20261121-AB12CD",
    "requestedAmount": 150000.00,
    "status": "Submitted",
    "reviewNotes": null,
    "submittedAt": "2026-11-21T15:25:00Z",
    "decisionAt": null
  }
  ```

#### `PATCH /api/applications/{id}/review`
- **Headers:** `Authorization: Bearer <token>` (Role: `SupportAgent` or `Admin`)
- **Description:** Evaluates an application through underwriting review. Status can be updated to `UnderReview` (3), `KYC_Pending` (4), `Approved` (5), or `Rejected` (6). When declining (`Rejected`), detailed `reviewNotes` explaining the underwriting decision are strictly required. Emits audit log entry.
- **Request:**
  ```json
  {
    "status": 5,
    "reviewNotes": "All underwriting criteria and net worth verified. Approved for wealth onboarding."
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "id": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "productId": "a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d",
    "productCode": "WM-ADVISORY-PREMIER",
    "productName": "Premier Wealth Advisory Portfolio",
    "applicationNumber": "APP-20261121-AB12CD",
    "requestedAmount": 150000.00,
    "status": "Approved",
    "reviewNotes": "All underwriting criteria and net worth verified. Approved for wealth onboarding.",
    "submittedAt": "2026-11-21T15:25:00Z",
    "decisionAt": "2026-11-24T14:58:22Z"
  }
  ```

---

### 3.5 KYC Document Storage & Verification (AWS S3)

#### `GET /api/kyc`
- **Headers:** `Authorization: Bearer <token>`
- **Description:** Lists KYC documents. Customers see only their own documents; SupportAgents and Admins see all documents.
- **Response `200 OK`:**
  ```json
  [
    {
      "id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
      "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      "applicationId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
      "documentType": "Passport",
      "storageProvider": "AWS_S3",
      "originalFileName": "passport_scan.pdf",
      "contentType": "application/pdf",
      "fileSizeBytes": 1450280,
      "status": "PendingVerification",
      "rejectionReason": null,
      "uploadedAt": "2026-11-21T15:30:00Z",
      "verifiedAt": null
    }
  ]
  ```

#### `POST /api/kyc` (Metadata Registration)
- **Headers:** `Authorization: Bearer <token>`
- **Description:** Backward-compatible metadata-only registration endpoint without physical file payload.
- **Request:**
  ```json
  {
    "applicationId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "documentType": "Passport",
    "originalFileName": "passport_scan.pdf",
    "contentType": "application/pdf",
    "fileSizeBytes": 1450280
  }
  ```
- **Response `201 Created`:** Returns `KycDocumentResponse`.

#### `POST /api/kyc/upload` (Binary Direct Upload)
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Description:** Accepts multipart form data with a file binary, validates extension (`.pdf`, `.jpg`, `.jpeg`, `.png`), MIME type, size (<= 10MB), and magic byte headers (`%PDF-`, JPEG `0xFF,0xD8,0xFF`, PNG `0x89,0x50,0x4E,0x47`), uploads to AWS S3 bucket with SSE-AES256 encryption, and persists document record in SQL Server.
- **Form Fields:**
  - `file`: Binary file stream (Max 10MB)
  - `documentType`: string (Required, e.g. "Passport", "DriversLicense", "UtilityBill")
  - `applicationId`: GUID (Optional, verified against current customer ownership)
- **Response `201 Created`:**
  ```json
  {
    "id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "applicationId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "documentType": "Passport",
    "storageProvider": "AWS_S3",
    "originalFileName": "passport_scan.pdf",
    "contentType": "application/pdf",
    "fileSizeBytes": 1450280,
    "status": "PendingVerification",
    "rejectionReason": null,
    "uploadedAt": "2026-11-23T15:30:00Z",
    "verifiedAt": null
  }
  ```

#### `POST /api/kyc/upload-url` (Pre-Signed Upload URL)
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Description:** Validates requested metadata, creates a `PendingVerification` record in SQL Server, and returns a pre-signed AWS S3 `PUT` URL expiring in 15 minutes.
- **Request:**
  ```json
  {
    "applicationId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "documentType": "DriversLicense",
    "originalFileName": "license_front.png",
    "contentType": "image/png",
    "fileSizeBytes": 524288
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "documentId": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "uploadUrl": "https://smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an.s3.ap-southeast-2.amazonaws.com/kyc/3fa85f64-5717-4562-b3fc-2c963f66afa6/e5f6a7b8c9d01e2f3a4b5c6d7e8f9a0b_a1b2c3d4.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=900&...",
    "objectKey": "kyc/3fa85f64-5717-4562-b3fc-2c963f66afa6/e5f6a7b8c9d01e2f3a4b5c6d7e8f9a0b_a1b2c3d4.png",
    "expiresInMinutes": 15,
    "httpMethod": "PUT"
  }
  ```

#### `POST /api/kyc/{id}/confirm-upload`
- **Headers:** `Authorization: Bearer <token>`
- **Description:** Verifies that the client has successfully uploaded the file to AWS S3 before transitioning/confirming document availability.
- **Response `200 OK`:** Returns updated `KycDocumentResponse`.

#### `GET /api/kyc/{id}/download-url` (Pre-Signed Download URL)
- **Headers:** `Authorization: Bearer <token>`
- **Description:** Generates a secure pre-signed AWS S3 `GET` URL expiring in 15 minutes with `response-content-disposition=attachment` containing the original filename.
- **Authorization:**
  - Customers can only generate download URLs for their own documents.
  - SupportAgents and Admins can generate download URLs for any customer's document to perform compliance verification.
- **Response `200 OK`:**
  ```json
  {
    "documentId": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "downloadUrl": "https://smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an.s3.ap-southeast-2.amazonaws.com/kyc/3fa85f64-5717-4562-b3fc-2c963f66afa6/e5f6a7b8c9d01e2f3a4b5c6d7e8f9a0b_a1b2c3d4.pdf?response-content-disposition=attachment%3B%20filename%3Dpassport_scan.pdf&X-Amz-Expires=900&...",
    "originalFileName": "passport_scan.pdf",
    "expiresInMinutes": 15
  }
  ```

#### `PATCH /api/kyc/{id}/review`
- **Headers:** `Authorization: Bearer <token>` (Role: `SupportAgent` or `Admin`)
- **Description:** Reviews and adjudicates a customer KYC document. Permitted statuses: `Verified` (2) or `Rejected` (3). When rejecting, `rejectionReason` is required. Upon document verification, the customer's profile KYC tier automatically advances from `Tier0_Unverified` to `Tier1_BasicVerified`. Emits audit log entry.
- **Request:**
  ```json
  {
    "status": 2,
    "rejectionReason": null
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "id": "e5f6a7b8-c9d0-1e2f-3a4b-5c6d7e8f9a0b",
    "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "applicationId": "c3d4e5f6-a7b8-9c0d-1e2f-3a4b5c6d7e8f",
    "documentType": "Passport",
    "storageProvider": "AWS_S3",
    "originalFileName": "passport_scan.pdf",
    "contentType": "application/pdf",
    "fileSizeBytes": 1450280,
    "status": "Verified",
    "rejectionReason": null,
    "uploadedAt": "2026-11-23T15:30:00Z",
    "verifiedAt": "2026-11-24T14:58:22Z"
  }
  ```

#### `DELETE /api/kyc/{id}`
- **Headers:** `Authorization: Bearer <token>`
- **Description:** Permanently deletes the document from AWS S3 storage and removes the record from SQL Server.
- **Authorization:**
  - Customers can delete unverified/pending documents; verified documents are protected from deletion.
  - SupportAgents are forbidden from deleting compliance records (`403 Forbidden`).
  - Admins can delete any document for compliance remediation.
- **Response `204 No Content`**

---

### 3.6 Support Tickets & Messages

#### `POST /api/tickets`
- **Headers:** `Authorization: Bearer <token>`
- **Request:**
  ```json
  {
    "subject": "Question regarding KYC Tier 1 processing time",
    "category": "KYC",
    "priority": "Medium",
    "initialMessage": "Hello, I uploaded my passport and wanted to confirm if any further documents are needed."
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "id": "f7a8b9c0-d1e2-3f4a-5b6c-7d8e9f0a1b2c",
    "customerId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "customerName": "Sarah Jenkins",
    "assignedAgentId": null,
    "ticketNumber": "TCK-20261121-9876FE",
    "subject": "Question regarding KYC Tier 1 processing time",
    "category": "KYC",
    "priority": "Medium",
    "status": "Open",
    "createdAt": "2026-11-21T15:32:00Z",
    "resolvedAt": null,
    "messages": [
      {
        "id": "a9b8c7d6-e5f4-3a2b-1c0d-9e8f7a6b5c4d",
        "ticketId": "f7a8b9c0-d1e2-3f4a-5b6c-7d8e9f0a1b2c",
        "senderId": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        "senderName": "Sarah Jenkins",
        "senderRole": "Customer",
        "messageText": "Hello, I uploaded my passport and wanted to confirm if any further documents are needed.",
        "sentAt": "2026-11-21T15:32:00Z"
      }
    ]
  }
  ```

#### `POST /api/tickets/{id}/messages`
- **Headers:** `Authorization: Bearer <token>`
- **Request:**
  ```json
  {
    "message": "Thank you for following up. We are reviewing your document now."
  }
  ```
- **Response `201 Created`:** Appended `TicketMessageResponse` object.

---

### 3.7 Agent & Admin Support Operations (Phase 4)

#### `POST /api/tickets/{id}/claim`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Allows an authenticated support agent to claim an unassigned ticket. Sets status to `In_Progress` if previously `Open`.
- **Response `200 OK`:** Full `TicketResponse` with `assignedAgentId` and `assignedAgentName`.

#### `PUT /api/tickets/{id}/assign`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Assigns or reassigns ticket ownership to a designated agent.
- **Request:**
  ```json
  {
    "agentId": "bc0af4a4-7d81-42a5-b53b-81832564fa70"
  }
  ```
- **Response `200 OK`:** Updated `TicketResponse`.

#### `PATCH /api/tickets/{id}/status`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Updates ticket resolution lifecycle status (1=Open, 2=In_Progress, 3=Pending_Customer, 4=Resolved, 5=Closed).
- **Request:**
  ```json
  {
    "status": 2
  }
  ```
- **Response `200 OK`:** Updated `TicketResponse`.

#### `PATCH /api/tickets/{id}/priority`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Adjusts ticket urgency classification (1=Low, 2=Medium, 3=High, 4=Critical).
- **Request:**
  ```json
  {
    "priority": 3
  }
  ```
- **Response `200 OK`:** Updated `TicketResponse`.

#### `GET /api/tickets/{id}/customer-context`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Aggregates full customer context for the ticket inquiry, including client wealth profile, KYC verification tier, active banking applications, and previous support tickets.
- **Response `200 OK`:**
  ```json
  {
    "profile": {
      "userId": "26d11bc9-a81d-4577-ae74-7320e9deae39",
      "email": "alex.morris@wealthclient.com",
      "fullName": "Alex Morris",
      "phoneNumber": "+1-555-0812",
      "annualIncome": 350000.00,
      "riskTolerance": 3,
      "kycTier": "Tier0_Unverified"
    },
    "applications": [
      {
        "id": "c906db59-6836-409c-8c41-d00e4c74493a",
        "applicationNumber": "APP-20261121-021EF1",
        "productName": "Premier Wealth Advisory Portfolio",
        "requestedAmount": 150000.00,
        "status": 2
      }
    ],
    "kycDocuments": [],
    "previousTickets": []
  }
  ```

#### `GET /api/tickets/stats`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Real-time triage metrics across total tickets, unassigned tickets, priority distribution, and category distribution.
- **Response `200 OK`:** `TicketStatsResponse` object.

#### `GET /api/admin/metrics`
- **Authorization:** `Admin` exclusively
- **Description:** Executive-level operational metrics across all tickets and categories.
- **Response `200 OK`:** `TicketStatsResponse` object.

#### `GET /api/admin/agents`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Directory of support personnel with active assigned ticket counts and resolved ticket counts for workload rebalancing.
- **Response `200 OK`:** Array of `AgentWorkloadResponse` objects.

---

### AI Assistant & Copilot Endpoints (`/api/tickets/{ticketId}/ai/*`)

#### `POST /api/tickets/{ticketId}/ai/analyze`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Runs comprehensive LLM-based analysis of the entire ticket inquiry thread and customer profile. Analyzes customer's primary concern, key facts, actions taken, unresolved items, sentiment (positive/neutral/negative/urgent) with confidence and reasoning, intent and suggested category, and advisory next-best actions. Persists metrics to `Ticket_AI_Metrics` and records audit log.
- **Response `200 OK`:**
  ```json
  {
    "ticketId": "2062bc47-08d0-4ab1-a35e-453049a1cf4b",
    "summary": {
      "mainConcern": "Client requesting expedited processing of private equity advisory application.",
      "keyFacts": ["Application ref APP-20261121-021EF1", "KYC documents uploaded"],
      "actionsTaken": ["Agent confirmed submission status in queue"],
      "unresolvedIssues": ["Senior underwriter review pending"]
    },
    "sentiment": {
      "overallSentiment": "Neutral",
      "confidenceScore": 0.88,
      "reasoning": "Inquiry is professional and direct without signs of distress.",
      "customerToneSummary": "Professional and urgent"
    },
    "intent": {
      "primaryIntent": "Check Application Status",
      "suggestedCategory": "Wealth Advisory",
      "confidenceScore": 0.94,
      "reasoning": "Content references private equity product onboarding."
    },
    "nextBestActions": [
      {
        "action": "Expedite Compliance Review",
        "rationale": "High net worth tier customer with complete documentation.",
        "urgency": "High"
      }
    ],
    "modelVersion": "gpt-4o-mini",
    "generatedAt": "2026-11-22T12:00:00Z"
  }
  ```
- **Response `503 Service Unavailable`:** Returned if `AI:ApiKey` or `AI__ApiKey` is unconfigured.
  ```json
  {
    "message": "AI Assistant service is not configured. Please configure 'AI:ApiKey' (or environment variable 'AI__ApiKey') in the backend configuration to enable live AI capabilities.",
    "isConfigError": true
  }
  ```
- **Response `502 Bad Gateway`:** Returned if the LLM provider fails, returns non-JSON, or rate limits.
- **Response `403 Forbidden`:** Returned if invoked by customer account.

#### `GET /api/tickets/{ticketId}/ai/analysis`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Retrieves the latest cached/persisted AI analysis for a ticket from `Ticket_AI_Metrics` without re-calling the external LLM provider.
- **Response `200 OK`:** `TicketAiAnalysisResponse` object.
- **Response `404 Not Found`:** If no AI analysis has been performed on this ticket yet.

#### `POST /api/tickets/{ticketId}/ai/suggest-reply`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Generates 3 contextual response options (Concise, Professional, Detailed) tailored to the conversation history and customer wealth tier. Never sends replies automatically to the customer; responses require explicit agent review.
- **Request Body:**
  ```json
  {
    "customerNotes": "Client expressed desire to complete verification before market open.",
    "customInstructions": "Offer to arrange a direct callback with portfolio manager.",
    "preferredStyle": "Professional"
  }
  ```
- **Response `200 OK`:**
  ```json
  {
    "ticketId": "2062bc47-08d0-4ab1-a35e-453049a1cf4b",
    "conciseReply": "Dear Alex, we have flagged your application with compliance for morning review.",
    "professionalReply": "Dear Alex,\n\nThank you for reaching out. We have expedited your application with our wealth underwriting team...",
    "detailedReply": "Dear Alex,\n\nI have reviewed your application and verified your KYC documents...",
    "keyPointsAddressed": ["Application status", "Next steps", "Portfolio manager callback"],
    "modelVersion": "gpt-4o-mini"
  }
  ```

#### `POST /api/tickets/{ticketId}/ai/apply-category`
- **Authorization:** `SupportAgent`, `Admin`
- **Description:** Applies an AI-suggested category to the ticket upon explicit human-agent acceptance. Mutates the ticket in SQL Server and logs an audit trail.
- **Request Body:**
  ```json
  {
    "category": "Wealth Planning & Portfolio Review"
  }
  ```
- **Response `200 OK`:** Updated `TicketResponse` object.

---

## 4. Planned Endpoints (Deferred to Future Phases)

- **Physical Binary Cloud Upload / Ephemeral Pre-Signed URLs (`/api/kyc/{id}/download-url`):** Direct AWS S3/Azure Blob Storage streaming (*Deferred to Phase 6*).
- **In-App Real-time Notifications (`/api/notifications`):** SignalR push notifications (*Deferred to Phase 6*).

---

## 5. Frontend Client Route & API Consumption Mapping

| Frontend Route | Component | Allowed Roles | Associated Backend APIs | Purpose & Data Flow |
| :--- | :--- | :--- | :--- | :--- |
| `/login` | `LoginPage` | Public | `POST /api/auth/login` | Authenticates user; role-aware redirect to `/admin/dashboard`, `/agent/dashboard`, or `/dashboard` |
| `/register` | `RegisterPage` | Public | `POST /api/auth/register` | Registers customer profile and redirects to login |
| `/dashboard` | `DashboardPage` | `Customer` | `GET /api/customers/me`, `GET /api/applications`, `GET /api/tickets`, `GET /api/kyc` | High-level portfolio overview, metric cards, recent activity |
| `/products` | `ProductsPage` | `Customer` | `GET /api/products`, `GET /api/products?category=` | Browsable wealth management products catalog |
| `/applications/new` | `ApplicationFlowPage` | `Customer` | `GET /api/products`, `POST /api/applications` | Multi-step product application wizard & submission |
| `/applications` | `ApplicationsListPage` | `Customer` | `GET /api/applications` | Tracking table for all customer applications |
| `/applications/:id` | `ApplicationDetailPage` | `Customer` | `GET /api/applications/{id}` | Underwriting progress tracker and decision audit log |
| `/kyc` | `KycPage` | `Customer` | `GET /api/kyc`, `POST /api/kyc` | KYC compliance dashboard & metadata registration |
| `/tickets` | `TicketsListPage` | `Customer` | `GET /api/tickets`, `POST /api/tickets` | Support inquiries queue & new ticket creation |
| `/tickets/:id` | `TicketDetailPage` | `Customer` | `GET /api/tickets/{id}`, `POST /api/tickets/{id}/messages` | Chronological communication thread & customer replies |
| `/profile` | `ProfilePage` | `Customer` | `GET /api/customers/me`, `PUT /api/customers/me` | Client personal details, income & risk suitability settings |
| `/agent/dashboard` | `AgentDashboardPage` | `SupportAgent`, `Admin` | `GET /api/tickets/stats`, `GET /api/tickets` | Agent operational desk: triage metrics, priority charts, unassigned queue |
| `/agent/tickets` | `AgentTicketsQueuePage` | `SupportAgent`, `Admin` | `GET /api/tickets`, `POST /api/tickets/{id}/claim` | Filterable queue (Status, Priority, Category, Mine vs Unassigned) |
| `/agent/tickets/:id` | `AgentTicketDetailPage` | `SupportAgent`, `Admin` | `GET /api/tickets/{id}`, `GET /api/tickets/{id}/customer-context`, `POST /api/tickets/{id}/messages`, `PATCH status`, `PATCH priority`, `POST /api/tickets/{id}/ai/analyze`, `GET /api/tickets/{id}/ai/analysis`, `POST /api/tickets/{id}/ai/suggest-reply`, `POST /api/tickets/{id}/ai/apply-category` | 2-column workspace: communication history, Customer Context Panel, & AI Copilot Assistant Dock |
| `/admin/dashboard` | `AdminDashboardPage` | `Admin` | `GET /api/admin/metrics`, `GET /api/admin/agents` | Executive oversight: enterprise KPIs, SLA monitoring, agent workloads |
| `/admin/tickets` | `AdminTicketsPage` | `Admin` | `GET /api/tickets`, `GET /api/admin/agents`, `PUT /api/tickets/{id}/assign` | Global ticket register with administrative reassignment modal |
| `/admin/agents` | `AdminAgentsPage` | `Admin` | `GET /api/admin/agents` | Support staff directory, case allocations, workload health ratings |

