# 12 — Glossary and Terminology

Quick reference for technical and banking domain terms referenced throughout the Smart Banking Portal documentation.

---

| Term | Definition & Role in This Project |
| :--- | :--- |
| **API (Application Programming Interface)** | HTTP/JSON REST interface exposed by `BankingPortal.API` allowing the React frontend (or authorized clients) to invoke backend services. |
| **Clean Architecture** | Software design pattern organizing the backend into `Domain` -> `Application` -> `Infrastructure` -> `API` layers so core business rules stay decoupled from frameworks and databases. |
| **Cold Start** | Delay (~45–60 seconds on Render Free / ~seconds on Neon Free) when an idle cloud container or serverless database wakes up on the first incoming request. |
| **CORS (Cross-Origin Resource Sharing)** | Browser security control enforced by `BankingPortal.API` permitting cross-origin requests exclusively from the deployed frontend origin (`https://smart-banking-portal.onrender.com`). |
| **EF Core (Entity Framework Core)** | .NET 8 Object-Relational Mapper (`8.0.11`) managing schema migrations, LINQ queries, and change tracking across SQL Server and PostgreSQL. |
| **JWT (JSON Web Token)** | Compact cryptographically signed (`HMAC-SHA256`) bearer token carrying user identity (`NameIdentifier`), email, name, and `Role` claims (`60`-minute lifetime). |
| **KYC (Know Your Customer)** | Regulatory identity verification process where clients upload government IDs (`PDF`/`JPEG`/`PNG`) for compliance verification (`Tier0_Unverified` -> `Tier1_BasicVerified`). |
| **Object Storage** | Unstructured binary file storage (AWS S3 / Backblaze B2) used for private KYC documents instead of storing large blobs inside SQL tables. |
| **ORM (Object-Relational Mapper)** | Library layer mapping C# domain entities (`User`, `Application`, `KYCDocument`) cleanly to relational database tables. |
| **Presigned URL** | Time-limited (15-minute), cryptographically signed storage URL granting temporary direct GET/PUT access to a single private S3/B2 object without exposing bucket credentials or making the bucket public. |
| **Rate Limiting** | Fixed-window request throttling (`AddRateLimiter`) restricting burst traffic to `/api/auth/*` (`auth`) and `/api/kyc/*` (`kyc-upload`) endpoints (`HTTP 429`). |
| **RBAC (Role-Based Access Control)** | Authorization model gating UI routes and API endpoints by role (`Customer`, `SupportAgent`, `Admin`). |
| **Refresh Token Rotation** | Security flow issuing a fresh single-use hashed refresh token on every `/api/auth/refresh` call while immediately revoking the previous token to detect reuse. |
| **SPA (Single Page Application)** | Client-side React application (`index.html` + bundled JS) rewriting all nested routes (`/dashboard`, `/kyc`, etc.) to `index.html`. |
| **Suitability** | Wealth management assessment capturing client occupation, annual income, and `RiskTolerance` (`Conservative`, `Moderate`, `Aggressive`) to guide product eligibility. |
| **Underwriting** | Compliance and financial evaluation workflow (`Submitted` -> `UnderReview` -> `Approved` / `Rejected`) performed by Support Agents and Administrators on product applications. |

---

**Previous:** [11 — User Guide](11_USER_GUIDE.md) | **Back to Index:** [Documentation Index](README.md)
