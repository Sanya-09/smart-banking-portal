using BankingPortal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace BankingPortal.Tests;

public static class TestDbContextFactory
{
    public static BankingDbContext Create(string dbName)
    {
        var options = new DbContextOptionsBuilder<BankingDbContext>()
            .UseInMemoryDatabase(databaseName: dbName)
            .Options;

        var context = new BankingDbContext(options);
        context.Database.EnsureCreated();
        return context;
    }
}
