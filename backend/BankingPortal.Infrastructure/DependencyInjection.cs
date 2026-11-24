using System.Text;
using Amazon;
using Amazon.S3;
using BankingPortal.Application.Common.Interfaces;
using BankingPortal.Infrastructure.AI;
using BankingPortal.Infrastructure.Configuration;
using BankingPortal.Infrastructure.Persistence;
using BankingPortal.Infrastructure.Security;
using BankingPortal.Infrastructure.Storage;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace BankingPortal.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection") 
            ?? "Server=localhost,1433;Database=SmartBankingPortalDb;User Id=sa;Password=YourStrongPasswordHere!123;TrustServerCertificate=True;MultipleActiveResultSets=true";

        services.AddDbContext<BankingDbContext>(options =>
            options.UseSqlServer(connectionString, sqlOptions =>
            {
                sqlOptions.MigrationsAssembly(typeof(BankingDbContext).Assembly.FullName);
                sqlOptions.EnableRetryOnFailure(maxRetryCount: 3, maxRetryDelay: TimeSpan.FromSeconds(5), errorNumbersToAdd: null);
            }));

        services.AddScoped<IBankingDbContext>(provider => provider.GetRequiredService<BankingDbContext>());
        services.AddScoped<BankingDbContextInitialiser>();

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();

        // JWT Authentication Configuration
        var jwtSecret = configuration["Jwt:Secret"] ?? "SuperSecretKeyForBankingPortalSecurityNeedsToBeAtLeast32BytesLong!";
        var jwtIssuer = configuration["Jwt:Issuer"] ?? "SmartBankingPortalAPI";
        var jwtAudience = configuration["Jwt:Audience"] ?? "SmartBankingPortalClients";

        services.AddAuthentication(options =>
        {
            options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
            options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        })
        .AddJwtBearer(options =>
        {
            options.RequireHttpsMetadata = false; // Allow local dev testing
            options.SaveToken = true;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                ValidateIssuer = true,
                ValidIssuer = jwtIssuer,
                ValidateAudience = true,
                ValidAudience = jwtAudience,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromSeconds(30)
            };
        });

        services.AddAuthorization(options =>
        {
            options.AddPolicy("RequireCustomerRole", policy => policy.RequireRole("Customer"));
            options.AddPolicy("RequireAgentRole", policy => policy.RequireRole("SupportAgent", "Admin"));
            options.AddPolicy("RequireAdminRole", policy => policy.RequireRole("Admin"));
        });

        // AI Assistant LLM Provider Configuration
        services.Configure<AiSettings>(configuration.GetSection(AiSettings.SectionName));
        services.AddHttpClient<ILlmProvider, OpenAiCompatibleLlmProvider>();

        // AWS S3 Storage Provider Configuration
        services.Configure<AwsSettings>(configuration.GetSection(AwsSettings.SectionName));
        services.AddSingleton<IAmazonS3>(sp =>
        {
            var awsSettings = sp.GetRequiredService<IOptions<AwsSettings>>().Value;
            var region = RegionEndpoint.GetBySystemName(awsSettings.Region);
            var config = new AmazonS3Config
            {
                RegionEndpoint = region,
                Timeout = TimeSpan.FromSeconds(30),
                MaxErrorRetry = 3
            };
            return new AmazonS3Client(config);
        });
        services.AddScoped<IFileStorageService, S3StorageService>();

        return services;
    }
}
