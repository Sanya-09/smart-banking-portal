using BankingPortal.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace BankingPortal.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<IApplicationService, ApplicationService>();
        services.AddScoped<IKycService, KycService>();
        services.AddScoped<ITicketService, TicketService>();
        services.AddScoped<IAiAssistantService, AiAssistantService>();

        return services;
    }
}
