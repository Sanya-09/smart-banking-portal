# ==============================================================================
# Production Dockerfile for Smart Banking Portal - ASP.NET Core 8 Web API
# Multi-stage build for minimal image size and secure non-root execution
# ==============================================================================

# Stage 1: Build & Publish
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files first for optimal layer caching
COPY ["BankingPortal.Domain/BankingPortal.Domain.csproj", "BankingPortal.Domain/"]
COPY ["BankingPortal.Application/BankingPortal.Application.csproj", "BankingPortal.Application/"]
COPY ["BankingPortal.Infrastructure/BankingPortal.Infrastructure.csproj", "BankingPortal.Infrastructure/"]
COPY ["BankingPortal.API/BankingPortal.API.csproj", "BankingPortal.API/"]

# Restore packages
RUN dotnet restore "BankingPortal.API/BankingPortal.API.csproj"

# Copy all source files
COPY . .

# Build and publish release binaries
WORKDIR "/src/BankingPortal.API"
RUN dotnet publish "BankingPortal.API.csproj" \
    -c Release \
    -o /app/publish \
    /p:UseAppHost=false

# Stage 2: Production Runtime
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app

# Install curl for container health checks
USER root
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Configure environment defaults (tuned for 512 MB RAM containers such as Render Free tier)
ENV ASPNETCORE_URLS=http://+:5000 \
    ASPNETCORE_ENVIRONMENT=Production \
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false \
    DOTNET_GCServer=0 \
    DOTNET_GCHeapHardLimit=14000000 \
    DOTNET_GCConserveMemory=9

# Run as dedicated non-root user (app is standard in .NET 8 aspnet image)
USER app

# Copy published output from build stage
COPY --from=build --chown=app:app /app/publish .

# Expose HTTP port
EXPOSE 5000

# Container healthcheck (supports custom PORT such as Render's $PORT)
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:${PORT:-5000}/health || exit 1

ENTRYPOINT ["dotnet", "BankingPortal.API.dll"]
