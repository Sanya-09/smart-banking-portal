# Smart Banking Portal — Official Project Documentation Index

Welcome to the comprehensive technical and functional documentation package for the **Smart Banking Portal**, prepared for senior leadership and engineering review at **Incedo**.

- **GitHub Repository:** `https://github.com/Sanya-09/smart-banking-portal` (`main`)
- **Live Frontend Demo:** `https://smart-banking-portal.onrender.com`
- **Live Backend API:** `https://smart-banking-api-4dr6.onrender.com`

---

## Documentation Directory

| # | Document | Purpose |
| :---: | :--- | :--- |
| **01** | [`01_PROJECT_OVERVIEW.md`](01_PROJECT_OVERVIEW.md) | Problem statement, objectives, scope, personas, business value, and verified implementation status |
| **02** | [`02_SYSTEM_ARCHITECTURE.md`](02_SYSTEM_ARCHITECTURE.md) | End-to-end architecture, .NET 8 Clean Architecture, React SPA, dual DB, B2/S3 storage, and Mermaid diagrams |
| **03** | [`03_TECHNOLOGY_STACK.md`](03_TECHNOLOGY_STACK.md) | Exact frameworks, NuGet/npm packages, versions, and rationale behind technology choices |
| **04** | [`04_FEATURES_AND_MODULES.md`](04_FEATURES_AND_MODULES.md) | Detailed breakdown of Customer, Support Agent, and Admin modules mapped to UI & APIs |
| **05** | [`05_DATABASE_DESIGN.md`](05_DATABASE_DESIGN.md) | Entity descriptions, Mermaid ER diagram, constraints, indexes, migrations, and seeding |
| **06** | [`06_API_REFERENCE.md`](06_API_REFERENCE.md) | Complete REST API specification verified against controllers and DTOs |
| **07** | [`07_SECURITY_AND_ACCESS_CONTROL.md`](07_SECURITY_AND_ACCESS_CONTROL.md) | Auth, PBKDF2, JWT rotation, tenant isolation, KYC presigned security, rate limits & role-permission matrix |
| **08** | [`08_DEPLOYMENT_AND_CONFIGURATION.md`](08_DEPLOYMENT_AND_CONFIGURATION.md) | Local dev, Docker Compose, Render + Neon + Backblaze B2 deployment, env vars & troubleshooting |
| **09** | [`09_TESTING_AND_VALIDATION.md`](09_TESTING_AND_VALIDATION.md) | Automated backend tests (`84/84`), TS check, live B2/Neon verification & 3-role browser acceptance |
| **10** | [`10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md`](10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md) | Honest gap analysis (AI Copilot disabled, Notifications schema-only, minor UI issues, free-tier sleep) & roadmap |
| **11** | [`11_USER_GUIDE.md`](11_USER_GUIDE.md) | Practical step-by-step usage guide across Customer, Support Agent, and Admin portals |
| **12** | [`12_GLOSSARY_AND_TERMINOLOGY.md`](12_GLOSSARY_AND_TERMINOLOGY.md) | Plain-English definitions of key banking and engineering concepts |

---

## Recommended Reading Order by Audience

1. **Senior Leadership (Incedo Executives / Delivery Heads):**
   - [`01_PROJECT_OVERVIEW.md`](01_PROJECT_OVERVIEW.md) -> [`02_SYSTEM_ARCHITECTURE.md`](02_SYSTEM_ARCHITECTURE.md) -> [`09_TESTING_AND_VALIDATION.md`](09_TESTING_AND_VALIDATION.md) -> [`10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md`](10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md)
2. **Technical Reviewers / Architects:**
   - [`02_SYSTEM_ARCHITECTURE.md`](02_SYSTEM_ARCHITECTURE.md) -> [`03_TECHNOLOGY_STACK.md`](03_TECHNOLOGY_STACK.md) -> [`05_DATABASE_DESIGN.md`](05_DATABASE_DESIGN.md) -> [`06_API_REFERENCE.md`](06_API_REFERENCE.md) -> [`07_SECURITY_AND_ACCESS_CONTROL.md`](07_SECURITY_AND_ACCESS_CONTROL.md)
3. **Developers / Maintainers:**
   - [`03_TECHNOLOGY_STACK.md`](03_TECHNOLOGY_STACK.md) -> [`04_FEATURES_AND_MODULES.md`](04_FEATURES_AND_MODULES.md) -> [`06_API_REFERENCE.md`](06_API_REFERENCE.md) -> [`08_DEPLOYMENT_AND_CONFIGURATION.md`](08_DEPLOYMENT_AND_CONFIGURATION.md) -> [`09_TESTING_AND_VALIDATION.md`](09_TESTING_AND_VALIDATION.md)
4. **Application Users / QA Testers:**
   - [`11_USER_GUIDE.md`](11_USER_GUIDE.md) -> [`12_GLOSSARY_AND_TERMINOLOGY.md`](12_GLOSSARY_AND_TERMINOLOGY.md) -> [`10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md`](10_KNOWN_LIMITATIONS_AND_FUTURE_SCOPE.md)

---

*Executive brief & live presentation materials:* [`SMART_BANKING_PORTAL_EXECUTIVE_SUMMARY.md`](../SMART_BANKING_PORTAL_EXECUTIVE_SUMMARY.md) | [`INCEDO_DEMO_SCRIPT.md`](../INCEDO_DEMO_SCRIPT.md) | [`INCEDO_DEMO_FLOW.md`](../INCEDO_DEMO_FLOW.md) | [`INCEDO_DEMO_RECORDING_CHECKLIST.md`](../INCEDO_DEMO_RECORDING_CHECKLIST.md)
