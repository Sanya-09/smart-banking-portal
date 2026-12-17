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
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        bool? explicitIsProduction = null)
    {
        var isProduction = SecurityConfigurationValidator.IsProductionMode(configuration, explicitIsProduction);
        var connectionString = SecurityConfigurationValidator.ResolveConnectionString(configuration, isProduction, out var usePostgres);

        if (usePostgres)
        {
            services.AddDbContext<PostgresBankingDbContext>(options =>
                options.UseNpgsql(connectionString, npgsqlOptions =>
                {
                    npgsqlOptions.MigrationsAssembly(typeof(PostgresBankingDbContext).Assembly.FullName);
                    npgsqlOptions.CommandTimeout(60);
                    npgsqlOptions.EnableRetryOnFailure(maxRetryCount: 6, maxRetryDelay: TimeSpan.FromSeconds(10), errorCodesToAdd: null);
                }));

            services.AddScoped<BankingDbContext>(provider => provider.GetRequiredService<PostgresBankingDbContext>());
            services.AddScoped<IBankingDbContext>(provider => provider.GetRequiredService<PostgresBankingDbContext>());
        }
        else
        {
            services.AddDbContext<BankingDbContext>(options =>
                options.UseSqlServer(connectionString, sqlOptions =>
                {
                    sqlOptions.MigrationsAssembly(typeof(BankingDbContext).Assembly.FullName);
                    sqlOptions.CommandTimeout(60);
                    sqlOptions.EnableRetryOnFailure(maxRetryCount: 6, maxRetryDelay: TimeSpan.FromSeconds(10), errorNumbersToAdd: null);
                }));

            services.AddScoped<IBankingDbContext>(provider => provider.GetRequiredService<BankingDbContext>());
        }

        services.AddScoped<BankingDbContextInitialiser>();

        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IJwtTokenGenerator, JwtTokenGenerator>();

        // JWT Authentication Configuration (strict non-placeholder secret enforcement in Production)
        var jwtSecret = SecurityConfigurationValidator.ResolveJwtSecret(configuration, isProduction);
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

        // AWS S3 / S3-Compatible Storage Provider Configuration (supports AWS S3 default or custom ServiceUrl e.g. Backblaze B2)
        services.Configure<AwsSettings>(configuration.GetSection(AwsSettings.SectionName));
        services.AddSingleton<IAmazonS3>(sp =>
        {
            var awsSettings = sp.GetRequiredService<IOptions<AwsSettings>>().Value;
            var config = new AmazonS3Config
            {
                Timeout = TimeSpan.FromSeconds(30),
                MaxErrorRetry = 3
            };

            if (!string.IsNullOrWhiteSpace(awsSettings.ServiceUrl))
            {
                config.ServiceURL = awsSettings.ServiceUrl;
                config.ForcePathStyle = awsSettings.ForcePathStyle;
                config.AuthenticationRegion = awsSettings.Region;
            }
            else
            {
                config.RegionEndpoint = RegionEndpoint.GetBySystemName(awsSettings.Region);
            }

            return new AmazonS3Client(config);
        });
        services.AddScoped<IFileStorageService, S3StorageService>();

        return services;
    }
}
