using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace BankingPortal.Infrastructure.Persistence;

/// <summary>
/// PostgreSQL-specific DbContext sharing the exact domain model and Fluent API configurations
/// from BankingDbContext while maintaining an independent EF Core migration history.
/// </summary>
public class PostgresBankingDbContext : BankingDbContext
{
    public PostgresBankingDbContext(DbContextOptions<PostgresBankingDbContext> options) : base(options)
    {
    }
}

/// <summary>
/// Design-time factory for generating PostgreSQL EF Core migrations via dotnet-ef
/// without requiring an active PostgreSQL server connection.
/// </summary>
public class PostgresBankingDbContextFactory : IDesignTimeDbContextFactory<PostgresBankingDbContext>
{
    public PostgresBankingDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<PostgresBankingDbContext>();
        optionsBuilder.UseNpgsql(
            "Host=localhost;Port=5432;Database=SmartBankingPortalDb;Username=postgres;Password=postgres",
            npgsql => npgsql.MigrationsAssembly(typeof(PostgresBankingDbContext).Assembly.FullName));

        return new PostgresBankingDbContext(optionsBuilder.Options);
    }
}
