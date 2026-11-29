using LuxeDrive.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LuxeDrive.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
}