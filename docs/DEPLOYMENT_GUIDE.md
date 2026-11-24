# Smart Banking Portal — Production Deployment Guide
## Architecture: ASP.NET Core 8 Web API + React 18 + Microsoft SQL Server + AWS S3

---

## 1. Production Architecture Overview

The Smart Banking Portal is containerized into two independent production images with an externalized database and cloud object storage:

```
                      ┌───────────────────────────────────────┐
                      │          AWS Cloud / Host             │
                      │                                       │
                      │   Application Load Balancer (ALB)     │
                      └───────┬───────────────────────┬───────┘
                              │                       │
                     HTTPS / (Port 443)       HTTPS /api/ (Port 443)
                              │                       │
                              ▼                       ▼
            ┌───────────────────────────┐   ┌───────────────────────────┐
            │   Frontend Container      │   │    Backend Container      │
            │   (Nginx 1.27 + React 18) │   │ (ASP.NET Core 8 Web API)  │
            │   Non-root, Gzip, CSP     │   │ Non-root user 'app'       │
            │   Port 80 (Internal)      │   │ Port 5000 (Internal)      │
            └───────────────────────────┘   └─────────────┬─────────────┘
                                                          │
                                         ┌────────────────┴────────────────┐
                                         │                                 │
                                         ▼                                 ▼
                         ┌─────────────────────────┐     ┌─────────────────────────┐
                         │   Microsoft SQL Server  │     │      AWS S3 Bucket      │
                         │   (AWS RDS / Azure SQL) │     │  (smart-banking-kyc-    │
                         │   Encrypted at Rest     │     │   2026-sanya-ap-se-2)   │
                         └─────────────────────────┘     └─────────────────────────┘
```

---

## 2. Environment Variables & Secret Configuration

All production configuration is injected via environment variables. **Never bake credentials into Docker images or commit them to Git.**

### 2.1 Backend Environment Variables

| Variable Name | Required | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `ASPNETCORE_ENVIRONMENT` | Yes | `Production` | Sets runtime environment; disables development exceptions and Swagger in locked environments. |
| `ASPNETCORE_URLS` | Yes | `http://+:5000` | Binds Kestrel to all network interfaces inside the container. |
| `ConnectionStrings__DefaultConnection` | Yes | `Server=db.example.com,1433;Database=SmartBankingDb;User Id=appuser;Password=***;TrustServerCertificate=False;Encrypt=True;` | Production SQL Server connection string with TLS encryption enabled. |
| `Jwt__Secret` | Yes | `[Cryptographically Secure 256-bit Key]` | Symmetric HMAC-SHA256 signing key for JWT access tokens. |
| `Jwt__Issuer` | Yes | `SmartBankingPortalAPI` | Validates JWT token issuer claim. |
| `Jwt__Audience` | Yes | `SmartBankingPortalClients` | Validates JWT token audience claim. |
| `Jwt__ExpirationMinutes` | No | `60` | Lifespan of access token in minutes. |
| `AWS__Region` | Yes | `ap-southeast-2` | AWS Region hosting the KYC S3 bucket. |
| `AWS__BucketName` | Yes | `smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an` | Name of the dedicated, private KYC S3 bucket. |
| `AWS__UploadUrlExpiryMinutes` | No | `15` | S3 presigned PUT upload URL expiration window. |
| `AWS__DownloadUrlExpiryMinutes` | No | `15` | S3 presigned GET download URL expiration window. |
| `AWS_ACCESS_KEY_ID` | Optional | `AKIA...` | AWS IAM credentials (omit when running on AWS ECS with Task Role or IAM Instance Profile). |
| `AWS_SECRET_ACCESS_KEY` | Optional | `[Secret Key]` | AWS IAM secret key (omit when using Task Role). |
| `AI__ApiKey` | Optional | `sk-...` | API key for OpenAI / Azure OpenAI LLM provider (when live Copilot is enabled). |
| `AI__Model` | No | `gpt-4o-mini` | LLM model identifier. |
| `CORS_ALLOWED_ORIGINS` | Yes | `https://banking.example.com` | Comma-separated list of trusted frontend origins allowed for cross-origin requests. |

### 2.2 Frontend Environment Variables

| Variable Name | Required | Build/Runtime | Example | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Yes | Build Argument | `/api` | Base path for API calls. When deployed behind Nginx reverse proxy or ALB path-routing, `/api` avoids cross-origin requests entirely. |

---

## 3. Database Migration Strategy

The application applies Entity Framework Core migrations automatically at startup via `BankingDbContextInitialiser.InitialiseAsync()`:
- Inspects database schema against `__EFMigrationsHistory`.
- Applies any pending migrations in transactional order.
- Seeds base banking products and operational administrative accounts if missing.

### Manual / CI/CD Migration Execution (Optional)
If database migrations must be applied independently before container deployment:
```bash
# Generate deterministic SQL migration script
dotnet ef migrations script \
    --project backend/BankingPortal.Infrastructure \
    --startup-project backend/BankingPortal.API \
    --idempotent \
    --output migrations.sql

# Execute script against production SQL Server via sqlcmd
sqlcmd -S "<PROD_DB_HOST>,1433" -U "<DB_USER>" -P "<DB_PASSWORD>" -d "SmartBankingPortalDb" -i migrations.sql
```

---

## 4. Container Build & Push (AWS ECR Target)

```bash
# 1. Authenticate Docker with AWS Elastic Container Registry (ECR)
aws ecr get-login-password --region ap-southeast-2 | \
    docker login --username AWS --password-stdin <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com

# 2. Build and tag Backend Image
docker build -t smart-banking-portal-backend:latest ./backend
docker tag smart-banking-portal-backend:latest <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-backend:v1.0.0

# 3. Build and tag Frontend Image
docker build --build-arg VITE_API_BASE_URL=/api -t smart-banking-portal-frontend:latest ./frontend
docker tag smart-banking-portal-frontend:latest <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-frontend:v1.0.0

# 4. Push to ECR
docker push <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-backend:v1.0.0
docker push <AWS_ACCOUNT_ID>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-frontend:v1.0.0
```

---

## 5. Hosting Target: AWS ECS (Fargate) Deployment

### 5.1 IAM Roles Configuration
- **ECS Task Execution Role (`ecsTaskExecutionRole`)**:
  - Managed policy: `AmazonECSTaskExecutionRolePolicy`
  - Allows ECS agent to pull container images from ECR and retrieve secrets from AWS Secrets Manager / SSM Parameter Store.
- **ECS Task Role (`SmartBankingBackendTaskRole`)**:
  - Custom policy allowing S3 actions strictly on the KYC bucket:
    ```json
    {
      "Version": "2012-10-17",
      "Statement": [
        {
          "Sid": "AllowKycS3Access",
          "Effect": "Allow",
          "Action": [
            "s3:PutObject",
            "s3:GetObject",
            "s3:DeleteObject",
            "s3:HeadObject"
          ],
          "Resource": "arn:aws:s3:::smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an/*"
        }
      ]
    }
    ```
  - **Zero IAM Keys**: With the Task Role assigned, the AWS SDK automatically obtains temporary STS credentials through the container metadata service. No access keys are needed in environment variables.

### 5.2 ECS Task Definition (JSON Snippet)
```json
{
  "family": "smart-banking-portal",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "taskRoleArn": "arn:aws:iam::<ACCOUNT>:role/SmartBankingBackendTaskRole",
  "executionRoleArn": "arn:aws:iam::<ACCOUNT>:role/ecsTaskExecutionRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "<ACCOUNT>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-backend:v1.0.0",
      "essential": true,
      "portMappings": [{ "containerPort": 5000 }],
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:5000/health || exit 1"],
        "interval": 15,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 15
      },
      "secrets": [
        { "name": "ConnectionStrings__DefaultConnection", "valueFrom": "arn:aws:secretsmanager:ap-southeast-2:<ACCOUNT>:secret:BankingDbConnection" },
        { "name": "Jwt__Secret", "valueFrom": "arn:aws:secretsmanager:ap-southeast-2:<ACCOUNT>:secret:BankingJwtSecret" }
      ],
      "environment": [
        { "name": "ASPNETCORE_ENVIRONMENT", "value": "Production" },
        { "name": "AWS__Region", "value": "ap-southeast-2" },
        { "name": "AWS__BucketName", "value": "smart-banking-kyc-2026-sanya-509581810745-ap-southeast-2-an" },
        { "name": "CORS_ALLOWED_ORIGINS", "value": "https://banking.example.com" }
      ]
    },
    {
      "name": "frontend",
      "image": "<ACCOUNT>.dkr.ecr.ap-southeast-2.amazonaws.com/smart-banking-frontend:v1.0.0",
      "essential": true,
      "portMappings": [{ "containerPort": 80 }],
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:80/health || exit 1"],
        "interval": 15,
        "timeout": 5,
        "retries": 3
      }
    }
  ]
}
```

---

## 6. Health Checks & Monitoring

Both services expose lightweight, automated health check endpoints:
- **Backend API**: `GET /health` returns HTTP 200 OK `"Healthy"` verifying database connection status and application responsiveness.
- **Frontend Nginx**: `GET /health` returns HTTP 200 OK `"healthy\n"` verifying static web server availability.

Load balancers (AWS ALB / CloudFront) should be configured to target:
- Path `/health` on port 5000 for backend target group.
- Path `/health` on port 80 for frontend target group.

---

## 7. Rollback Procedures

If an operational defect is identified post-deployment:

### Immediate Traffic Rollback (ECS Service)
```bash
# Revert ECS service to previous stable task definition revision
aws ecs update-service \
    --cluster smart-banking-cluster \
    --service smart-banking-service \
    --task-definition smart-banking-portal:<PREVIOUS_REVISION_NUMBER> \
    --force-new-deployment
```

### Database Rollback (EF Core)
If a migration needs to be reversed:
```bash
# Revert database to a specific migration
dotnet ef database update <TargetPreviousMigrationName> \
    --project backend/BankingPortal.Infrastructure \
    --startup-project backend/BankingPortal.API
```

---

## 8. Local Verification via Docker Compose

To run the complete production-grade containerized system locally:

```bash
# 1. Copy template and configure environment variables
cp .env.example .env

# 2. Build and launch all three services
docker compose up --build -d

# 3. Check service health
docker compose ps

# 4. View real-time logs
docker compose logs -f backend

# 5. Stop services
docker compose down
```
Access points:
- Frontend Portal: `http://localhost:3000`
- Backend API / Swagger: `http://localhost:5001/swagger`
- Backend Health: `http://localhost:5001/health`
