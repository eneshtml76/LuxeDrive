using LuxeDrive.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LuxeDrive.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Vehicle> Vehicles => Set<Vehicle>();
    public DbSet<Appointment> Appointments => Set<Appointment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Prevent duplicate bookings for the same vehicle and slot at the database level
        modelBuilder.Entity<Appointment>()
            .HasIndex(a => new { a.VehicleId, a.PreferredSlotUtc })
            .IsUnique();

        modelBuilder.Entity<Appointment>()
            .HasOne(a => a.Vehicle)
            .WithMany()
            .HasForeignKey(a => a.VehicleId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}