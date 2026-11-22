using BankingPortal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace BankingPortal.Tests;

public class LiveDatabaseTests
{
    private const string ConnectionString = "Server=localhost,1433;Database=SmartBankingPortalDb;User Id=sa;Password=YourStrongPasswordHere!123;TrustServerCertificate=True;MultipleActiveResultSets=true";

    [Fact]
    public async Task LiveSqlServer_ShouldContainAllExpectedTables()
    {
        var options = new DbContextOptionsBuilder<BankingDbContext>()
            .UseSqlServer(ConnectionString)
            .Options;

        using var context = new BankingDbContext(options);
        var canConnect = await context.Database.CanConnectAsync();
        Assert.True(canConnect, "Should successfully connect to live SQL Server instance on localhost:1433");

        // Query INFORMATION_SCHEMA.TABLES
        var connection = context.Database.GetDbConnection();
        await connection.OpenAsync();

        var tableNames = new List<string>();
        using (var cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME;";
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                tableNames.Add(reader.GetString(0));
            }
        }

        // Verify all 11 business entities + EF migration history table
        var expectedTables = new[]
        {
            "Applications",
            "AuditLogs",
            "BankingProducts",
            "CustomerProfiles",
            "KYC_Documents",
            "Notifications",
            "RefreshTokens",
            "Ticket_AI_Metrics",
            "TicketMessages",
            "Tickets",
            "Users",
            "__EFMigrationsHistory"
        };

        foreach (var expected in expectedTables)
        {
            Assert.Contains(expected, tableNames);
        }

        // Verify foreign key count > 0 (relationships exist)
        int fkCount = 0;
        using (var cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT COUNT(*) FROM sys.foreign_keys;";
            var result = await cmd.ExecuteScalarAsync();
            fkCount = Convert.ToInt32(result);
        }
        Assert.True(fkCount >= 10, $"Expected at least 10 foreign key constraints, found {fkCount}");

        // Verify seeded products
        var productCount = await context.BankingProducts.CountAsync();
        Assert.Equal(4, productCount);
    }
}
