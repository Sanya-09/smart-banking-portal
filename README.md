# Smart Banking Portal with AI-Powered Customer Support
### Wealth Management (WM) Pre-Joining Assessment

[![Phase](https://img.shields.io/badge/Phase-7%20Containerization%20%26%20Deployment-success.svg)](#current-development-phase)
[![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript%20%7C%20Vite%20%7C%20Tailwind-teal.svg)](#technology-stack)
[![Backend](https://img.shields.io/badge/Backend-ASP.NET%20Core%208%20%7C%20Clean%20Architecture-163A5F.svg)](#technology-stack)
[![Database](https://img.shields.io/badge/Database-Microsoft%20SQL%20Server%20%7C%20Port%201433-blue.svg)](#database-integration)
[![Cloud Storage](https://img.shields.io/badge/Storage-AWS%20S3%20%7C%20ap--southeast--2-orange.svg)](#cloud-storage)
[![Docker](https://img.shields.io/badge/Docker-Multi--stage%20%7C%20Compose%20v5-blue.svg)](#containerization)
[![Tests](https://img.shields.io/badge/Tests-70%20Passed-success.svg)](#automated-testing)

---

## 1. Project Overview & Assessment Context

The **Smart Banking Portal** is an enterprise-grade, secure, full-stack financial services application engineered as part of the **Wealth Management (WM) Pre-Joining Assessment**. The application brings together high-net-worth customer self-service capabilities and an intelligence-augmented support command center within a unified, role-governed platform.

### Current Status: PHASE 7 COMPLETED & VERIFIED
- **Phase 1 (Foundation):** Established monorepo, Clean Architecture solution, and full documentation baseline.
- **Phase 2 (Database & REST APIs):** Implemented 11 Domain entities, `BankingDbContext`, EF Core migrations (`InitialCreate`), PBKDF2 password hashing, JWT Bearer authentication, refresh token rotation, customer data isolation, and full RESTful controllers.
- **Phase 2 Validation (Live SQL Server Integration):** Deployed containerized Microsoft Azure SQL Edge on port 1433, executed EF Core migration `InitialCreate`, verified table creation and foreign key constraints, verified automatic product seed data, and executed full end-to-end live API verification tests against `http://localhost:5000` with 100% pass rate.
- **Phase 3 (Customer Banking Portal UI & Workflows):** Built the complete customer-facing Single Page Application in React, TypeScript, and Tailwind CSS. Implemented customer authentication, portfolio dashboard, wealth product catalog with category filters, multi-step application wizard, real-time application tracker, KYC compliance registration, support inquiries queue with chronological conversational threads, and client profile/investor suitability management.
- **Phase 4 (Support Agent & Admin Operations Dashboard):** Built role-based operations interfaces for Support Agents and Administrators. Includes triage dashboards, multi-criteria ticket queues, one-click ticket claiming, 2-column ticket workspace with rich Customer Context Panel, administrative reassignment modal, and staff workload management.
- **Phase 5 (AI-Powered Customer Support Assistant):** Engineered an enterprise-grade AI Copilot (`AiAssistantDock`) docked inside the ticket workspace. Integrates configurable LLM providers (`ILlmProvider` / `OpenAiCompatibleLlmProvider`), conversation summarization, sentiment and urgency classification, intent and category recommendations, contextual response suggestions (Concise, Professional, Detailed), and next-best actions. Enforces strict human-in-the-loop controls, customer data minimization, prompt injection protections (`<CUSTOMER_CONVERSATION>` XML isolation), and SQL Server persistence in `Ticket_AI_Metrics` with audit trails.
- **Phase 6 (Secure AWS S3 Integration for KYC Document Storage):** Integrated secure AWS S3 binary document storage in Clean Architecture (`IFileStorageService` in Application, `S3StorageService` in Infrastructure with `AWSSDK.S3`). Implemented physical binary streaming upload (`POST /api/kyc/upload`), pre-signed upload URL generation (`POST /api/kyc/upload-url`, 15-min expiry), upload confirmation (`POST /api/kyc/{id}/confirm-upload`), secure pre-signed download URLs (`GET /api/kyc/{id}/download-url`, 15-min expiry with Content-Disposition attachment), and document deletion (`DELETE /api/kyc/{id}`). Enforces multi-layer validation (PDF, JPEG, PNG <= 10MB), binary magic-byte inspection (`%PDF-`, JPEG, PNG headers), unguessable structured object keys (`kyc/{customerId}/{documentId}_{guid}.{ext}`), SSE-S3 encryption at rest, customer tenant isolation, and full audit logging.
- **Review Workflows (Underwriting & Compliance):** Implemented multi-tier Application Underwriting (`PATCH /api/applications/{id}/review`) and KYC Document Review (`PATCH /api/kyc/{id}/review`) with mandatory notes/reasons validation, automatic customer profile tier advancement (`Tier1_BasicVerified`), and customer deletion protection on verified records.
- **Phase 7 (Containerization, Deployment Preparation & Assessment Submission):** Engineered multi-stage production Dockerfiles for ASP.NET Core 8 Web API (`backend/Dockerfile`, non-root user `app`, 99.5MB compressed) and React/Nginx SPA (`frontend/Dockerfile`, Nginx reverse proxy, 22MB compressed). Authored `docker-compose.yml` orchestrating SQL Server, backend API, and frontend client with health checks. Verified 10/10 automated tests against the running containerized stack including live AWS S3 integration. Authored production deployment guide (`docs/DEPLOYMENT_GUIDE.md`) for AWS ECS Fargate, ECR, and IAM Task Roles with zero committed credentials.
- **Live Servers:** Microsoft SQL Server (`localhost:1433`), Backend API (`http://localhost:5001`), and Frontend Vite dev server (`http://localhost:3000`) are actively running.

---

## 2. Live Server Endpoints

| Service | Local URL / Port | Status | Description |
| :--- | :--- | :--- | :--- |
| **Microsoft SQL Server** | `localhost:1433` | **Active** (Docker) | Microsoft Azure SQL Edge Engine |
| **Backend API** | `http://localhost:5001` | **Active** (Kestrel) | Core ASP.NET Core 8 RESTful API (Port 5001 avoids macOS AirPlay 5000 collision) |
| **Interactive Swagger UI** | `http://localhost:5001/swagger` | **Active** (200 OK) | OpenAPI 3.0 testing dashboard with JWT Bearer auth |
| **Health Check** | `http://localhost:5001/health` | **Active** (200 OK) | Live health status ("Healthy") |
| **Frontend Client** | `http://localhost:3000` | **Active** (Vite) | Single-page application dev server |

---

## 3. Implemented Backend API Endpoints (Phase 2)

| Resource | Method & Path | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Customer registration with PBKDF2 password hashing & default profile |
| **Auth** | `POST /api/auth/login` | Secure authentication issuing JWT access token & 64-byte refresh token |
| **Auth** | `POST /api/auth/refresh` | Refresh token rotation issuing new access and refresh tokens |
| **Auth** | `POST /api/auth/logout` | Revokes active refresh token |
| **Customer** | `GET /api/customers/me` | Returns authenticated customer profile |
| **Customer** | `PUT /api/customers/me` | Updates customer profile details |
| **Products** | `GET /api/products` | Lists active wealth management products (supports `?category=`) |
| **Products** | `GET /api/products/{id}` | Retrieves specific product by GUID |
| **Applications** | `POST /api/applications` | Submits wealth product application (validates minimum deposit) |
| **Applications** | `GET /api/applications` | Lists applications (customer sees own; agent sees all) |
| **Applications** | `GET /api/applications/{id}`| Retrieves application details (enforces customer tenant isolation) |
| **KYC** | `GET /api/kyc` | Lists KYC documents (customer sees own; agent sees all) |
| **KYC** | `POST /api/kyc` | Registers KYC document metadata (backward-compatible) |
| **KYC** | `POST /api/kyc/upload` | Physical binary upload (PDF/JPEG/PNG <= 10MB) to AWS S3 with magic byte checks |
| **KYC** | `POST /api/kyc/upload-url` | Generates pre-signed S3 upload PUT URL (15 min expiry) |
| **KYC** | `POST /api/kyc/{id}/confirm-upload`| Verifies direct S3 upload completion |
| **KYC** | `GET /api/kyc/{id}/download-url` | Generates pre-signed S3 download GET URL (15 min expiry with attachment header) |
| **KYC** | `DELETE /api/kyc/{id}` | Deletes document from S3 and SQL Server (Customer unverified; Admin all) |
| **Tickets** | `POST /api/tickets` | Creates support ticket and initial conversational message |
| **Tickets** | `GET /api/tickets` | Lists tickets (customer sees own; agent sees all) |
| **Tickets** | `GET /api/tickets/{id}` | Retrieves ticket thread (enforces customer tenant isolation) |
| **Tickets** | `POST /api/tickets/{id}/messages` | Appends message to ticket thread |
| **Tickets** | `PATCH /api/tickets/{id}/status` | Updates ticket lifecycle status (`SupportAgent`, `Admin`) |
| **Tickets** | `PATCH /api/tickets/{id}/priority` | Updates ticket priority level (`SupportAgent`, `Admin`) |
| **Tickets** | `POST /api/tickets/{id}/claim` | Assigns unassigned ticket to current agent (`SupportAgent`, `Admin`) |
| **Tickets** | `GET /api/tickets/{id}/customer-context` | Aggregates client profile, applications, KYC, and tickets (`SupportAgent`, `Admin`) |
| **AI Copilot** | `POST /api/tickets/{id}/ai/analyze` | Generates summary, sentiment, category, next actions (`SupportAgent`, `Admin`) |
| **AI Copilot** | `GET /api/tickets/{id}/ai/analysis` | Retrieves persisted AI analysis metrics (`SupportAgent`, `Admin`) |
| **AI Copilot** | `POST /api/tickets/{id}/ai/suggest-reply` | Contextual draft replies (Concise, Professional, Detailed) (`SupportAgent`, `Admin`) |
| **AI Copilot** | `POST /api/tickets/{id}/ai/apply-category` | Explicit human acceptance of suggested category (`SupportAgent`, `Admin`) |
| **Admin** | `GET /api/admin/metrics` | Executive KPIs and enterprise triage metrics (`Admin`) |
| **Admin** | `GET /api/admin/agents` | Support staff directory with active workload balance ratings (`SupportAgent`, `Admin`) |
| **Admin** | `PUT /api/tickets/{id}/assign` | Reassigns ticket to target agent (`Admin`) |
| **Diagnostics** | `GET /health` | Health check probe |
| **Documentation** | `GET /swagger` | Swagger UI & OpenAPI 3.0 documentation |

---

## 4. Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React.js (v18+), TypeScript, Vite, Tailwind CSS, React Router (v6+), Axios, Lucide React, Recharts |
| **Backend** | ASP.NET Core Web API (.NET 8 LTS), C#, Entity Framework Core (.NET 8), ASP.NET Core Identity & JWT |
| **Database** | Microsoft SQL Server (Containerized Azure SQL Edge, EF Core Migrations, Idempotent script in `docs/migrations.sql`) |
| **AI Copilot** | Provider abstraction (`ILlmProvider` / `OpenAiCompatibleLlmProvider`), OpenAI / Azure OpenAI Service, prompt injection protections (`<CUSTOMER_CONVERSATION>` XML isolation), customer data minimization |
| **Cloud Storage** | AWS S3 / Azure Blob Storage abstraction with local disk fallback (Planned Phase 6) |

---

## 5. Repository Structure

```
smart-banking-portal/
│
├── frontend/                               # React + TypeScript + Vite SPA
│   ├── src/
│   │   ├── api/client.ts                   # Centralized Axios API client with JWT interceptor
│   │   ├── App.tsx                         # Application shell
│   │   ├── index.css                       # Tailwind CSS directives
│   │   ├── main.tsx                        # React application entry point
│   │   └── vite-env.d.ts                   # Environment type declarations
│   ├── index.html                          # Single page HTML entry
│   ├── package.json                        # Frontend dependencies & scripts
│   ├── tailwind.config.js                  # Banking design tokens
│   ├── vite.config.ts                      # Vite build configuration (Port 3000)
│   └── .env.example                        # Frontend environment variables template
│
├── backend/                                # ASP.NET Core Web API Solution (.NET 8)
│   ├── BankingPortal.sln                   # Visual Studio Solution File (5 projects)
│   ├── verify_live_api.py                  # End-to-end automated live API & database test suite
│   ├── BankingPortal.API/                  # Presentation API Host Project
│   │   ├── Controllers/                    # Auth, Customers, Products, Applications, KYC, Tickets
│   │   ├── Middleware/                     # ExceptionHandlingMiddleware
│   │   ├── Services/                       # CurrentUserService
│   │   └── Program.cs                      # Application composition root, DI & Swagger
│   ├── BankingPortal.Application/          # Application Business Logic Layer
│   │   ├── Common/Interfaces/              # IBankingDbContext, IJwtTokenGenerator, IPasswordHasher
│   │   ├── Common/Exceptions/              # Validation, NotFound, Unauthorized, Forbidden, Conflict
│   │   ├── DTOs/                           # Request/Response contracts
│   │   └── Services/                       # AuthService, CustomerService, ProductService, etc.
│   ├── BankingPortal.Domain/               # Core Enterprise Domain Layer
│   │   ├── Entities/                       # 11 Domain Entities
│   │   └── Enums/                          # 6 Domain Enums
│   ├── BankingPortal.Infrastructure/       # Technical & Persistence Infrastructure
│   │   ├── Persistence/                    # BankingDbContext & BankingDbContextInitialiser
│   │   ├── Persistence/Configurations/     # 11 Fluent API Configurations
│   │   ├── Persistence/Migrations/         # InitialCreate EF Core Migration & ModelSnapshot
│   │   └── Security/                       # PBKDF2 PasswordHasher & JwtTokenGenerator
│   └── BankingPortal.Tests/                # Automated Test Suite (14 tests)
│       ├── SecurityTests.cs                # Hasher & JWT claims validation
│       ├── AuthServiceTests.cs             # Registration, login, refresh rotation tests
│       ├── ApplicationAndTicketTests.cs    # Application rules & customer data isolation tests
│       └── LiveDatabaseTests.cs            # Live SQL Server schema, table count, FKs & seed tests
│
├── docs/                                   # Mandatory Architecture & Project Documentation
│   ├── PROJECT_REQUIREMENTS.md             # Functional & non-functional requirements
│   ├── ARCHITECTURE.md                     # Clean architecture deep-dive & Mermaid diagrams
│   ├── DATABASE_DESIGN.md                  # Relational schema, Mermaid ER diagram & indexing
│   ├── API_DOCUMENTATION.md                # REST API endpoints, DTO contracts & status codes
│   ├── DEMO_GUIDE.md                       # Evaluator run guide & step-by-step API curl examples
│   ├── IMPLEMENTATION_STATUS.md            # Progress tracker & multi-phase roadmap
│   ├── SECURITY.md                         # Security architecture, PII masking & compliance
│   └── migrations.sql                      # Production-ready idempotent SQL Server migration script
│
├── .gitignore                              # Comprehensive monorepo gitignore
├── .env.example                            # Root environment configuration template
└── README.md                               # Project documentation entry point
```

---

## 6. Comprehensive Project Documentation

Explore the detailed architecture and technical specifications in the [docs/](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs) directory:

1. [docs/PROJECT_REQUIREMENTS.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/PROJECT_REQUIREMENTS.md): Complete functional and non-functional specifications.
2. [docs/ARCHITECTURE.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/ARCHITECTURE.md): Multi-tier architecture, Clean Architecture dependency flow, storage patterns, and sequence diagrams.
3. [docs/DATABASE_DESIGN.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/DATABASE_DESIGN.md): Normalized relational schema, Mermaid ER diagram, field dictionaries, and migration instructions.
4. [docs/API_DOCUMENTATION.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/API_DOCUMENTATION.md): RESTful endpoint catalog covering Auth, Customers, Products, Applications, KYC, and Tickets.
5. [docs/DEMO_GUIDE.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/DEMO_GUIDE.md): Evaluator run guide, step-by-step API requests, and live URLs.
6. [docs/IMPLEMENTATION_STATUS.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/IMPLEMENTATION_STATUS.md): Real-time progress dashboard tracking completed Phase 2 deliverables and pending roadmaps.
7. [docs/SECURITY.md](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/SECURITY.md): Threat modeling, password hashing, JWT rotation, and customer tenant isolation.
8. [docs/migrations.sql](file:///Users/sanyaagarwal/Desktop/INCEDO%20/project/docs/migrations.sql): Idempotent SQL script for Microsoft SQL Server.

---

## 7. Current Development Phase Roadmap

- **Phase 1: Project Foundation & Baseline Architecture** (*Completed*)
- **Phase 2: Database Schema, EF Core, Authentication & Core REST APIs** (*Completed & Verified*)
- **Phase 2 Validation: Live SQL Server Integration & E2E API Verification** (*Completed & Verified*)
- **Phase 3: Customer Banking Portal & Customer Workflows** (*Completed & Verified*)
- **Phase 4: Support Agent Dashboard & Ticket Triage** (*Pending Approval*)
- **Phase 5: AI Assistant Integration (Summarization, Sentiment, Response, Actions)** (*Pending*)
- **Phase 6: End-to-End Integration & Security Audit** (*Pending*)
- **Phase 7: Cloud Readiness, Containerization & Final Sign-Off** (*Pending*)

---

## 8. Quick Verification Commands

```bash
# 1. Run All Automated Tests (14 passed)
cd backend
dotnet test BankingPortal.Tests/BankingPortal.Tests.csproj -m:1

# 2. Run End-to-End Live API & Database Test Script
python3 backend/verify_live_api.py

# 3. Verify Backend Build
dotnet build BankingPortal.sln -m:1 --no-restore

# 4. Verify Frontend Build
cd ../frontend
npm run build
```
