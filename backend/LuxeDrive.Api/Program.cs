using LuxeDrive.Api.Data;
using LuxeDrive.Api.Models;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Configure SQLite persistence via Entity Framework Core
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite("Data Source=luxedrive.db"));

// Allow the Next.js development origin to query the API from the browser
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:3000")
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors("AllowFrontend");

// Initialize database schema and seed initial luxury showcase inventory if empty
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();

    if (!db.Vehicles.Any())
    {
        db.Vehicles.AddRange(
            new Vehicle
            {
                Brand = "Porsche",
                Model = "911 GT3 Touring",
                Year = 2024,
                PriceText = "$285,000",
                MileageText = "1,490 mi",
                Status = "Available",
                Tagline = "6-speed GT sport manual, carbon-ceramic brakes, single collector owner.",
                SpecsSummary = "4.0L Naturally Aspirated Flat-6 • 502 hp • Rear-Wheel Drive"
            },
            new Vehicle
            {
                Brand = "Mercedes-AMG",
                Model = "G 63 Manufaktur",
                Year = 2025,
                PriceText = "$248,500",
                MileageText = "530 mi",
                Status = "Available",
                Tagline = "Bespoke matte finish, full Nappa leather interior, documented dealer service.",
                SpecsSummary = "4.0L V8 Biturbo • 577 hp • AMG Performance 4MATIC"
            },
            new Vehicle
            {
                Brand = "Aston Martin",
                Model = "Vantage V8",
                Year = 2023,
                PriceText = "$174,900",
                MileageText = "3,790 mi",
                Status = "Available",
                Tagline = "Full multi-point inspection report, concours-grade collector condition.",
                SpecsSummary = "4.0L Twin-Turbo V8 • 503 hp • 8-Speed ZF Automatic"
            }
        );
        db.SaveChanges();
    }
}

static VehicleDto ToDto(Vehicle entity, DateTime nowUtc)
{
    var remainingSeconds = entity.Status == "Reserved" && entity.OptionExpiresAtUtc.HasValue
        ? Math.Max(0, (int)(entity.OptionExpiresAtUtc.Value - nowUtc).TotalSeconds)
        : 0;

    return new VehicleDto(
        entity.Id,
        entity.Brand,
        entity.Model,
        entity.Year,
        entity.PriceText,
        entity.MileageText,
        entity.Status,
        entity.Tagline,
        entity.SpecsSummary,
        remainingSeconds
    );
}

// Normalize expired 15-minute holds before returning inventory
async Task<List<VehicleDto>> GetNormalizedVehiclesAsync(AppDbContext db)
{
    var nowUtc = DateTime.UtcNow;
    var entities = await db.Vehicles.OrderBy(v => v.Id).ToListAsync();
    var hasChanges = false;

    foreach (var v in entities)
    {
        if (v.Status == "Reserved" && v.OptionExpiresAtUtc.HasValue && v.OptionExpiresAtUtc.Value <= nowUtc)
        {
            v.Status = "Available";
            v.OptionExpiresAtUtc = null;
            hasChanges = true;
        }
    }

    if (hasChanges)
    {
        await db.SaveChangesAsync();
    }

    return entities.Select(v => ToDto(v, nowUtc)).ToList();
}

app.MapGet("/api/vehicles", async (AppDbContext db) =>
{
    var list = await GetNormalizedVehiclesAsync(db);
    return Results.Ok(list);
});

app.MapPost("/api/vehicles/{id:int}/option", async (int id, AppDbContext db) =>
{
    await GetNormalizedVehiclesAsync(db);

    var entity = await db.Vehicles.FindAsync(id);
    if (entity is null)
    {
        return Results.NotFound(new { message = "Vehicle not found." });
    }

    if (entity.Status == "Reserved")
    {
        return Results.Conflict(new { message = "Vehicle is already under an active 15-minute hold." });
    }

    if (entity.Status == "Sold")
    {
        return Results.BadRequest(new { message = "Sold vehicles cannot be reserved." });
    }

    var nowUtc = DateTime.UtcNow;
    entity.Status = "Reserved";
    entity.OptionExpiresAtUtc = nowUtc.AddMinutes(15);

    await db.SaveChangesAsync();
    return Results.Ok(ToDto(entity, nowUtc));
});

app.MapGet("/api/vehicles/{id:int}/appointments", async (int id, AppDbContext db) =>
{
    var exists = await db.Vehicles.AnyAsync(v => v.Id == id);
    if (!exists)
    {
        return Results.NotFound(new { message = "Vehicle not found." });
    }

    var appointments = await db.Appointments
        .Where(a => a.VehicleId == id)
        .OrderBy(a => a.PreferredSlotUtc)
        .Select(a => new AppointmentDto(
            a.Id,
            a.VehicleId,
            a.ClientName,
            a.ClientEmail,
            a.PreferredSlotUtc,
            a.Status
        ))
        .ToListAsync();

    return Results.Ok(appointments);
});

app.MapPost("/api/vehicles/{id:int}/appointments", async (int id, CreateAppointmentRequest request, AppDbContext db) =>
{
    var vehicle = await db.Vehicles.FindAsync(id);
    if (vehicle is null)
    {
        return Results.NotFound(new { message = "Vehicle not found." });
    }

    if (vehicle.Status == "Sold")
    {
        return Results.BadRequest(new { message = "Appointments cannot be booked for sold vehicles." });
    }

    if (string.IsNullOrWhiteSpace(request.ClientName) || string.IsNullOrWhiteSpace(request.ClientEmail))
    {
        return Results.BadRequest(new { message = "Client name and email are required." });
    }

    var normalizedSlotUtc = request.PreferredSlotUtc.ToUniversalTime();
    if (normalizedSlotUtc <= DateTime.UtcNow)
    {
        return Results.BadRequest(new { message = "Appointment slot must be in the future." });
    }

    var hasConflict = await db.Appointments.AnyAsync(a =>
        a.VehicleId == id && a.PreferredSlotUtc == normalizedSlotUtc);

    if (hasConflict)
    {
        return Results.Conflict(new { message = "This time slot is already booked for this vehicle." });
    }

    var appointment = new Appointment
    {
        VehicleId = id,
        ClientName = request.ClientName.Trim(),
        ClientEmail = request.ClientEmail.Trim(),
        PreferredSlotUtc = normalizedSlotUtc,
        Status = "Pending",
        CreatedAtUtc = DateTime.UtcNow
    };

    db.Appointments.Add(appointment);

    try
    {
        await db.SaveChangesAsync();
    }
    catch (DbUpdateException)
    {
        return Results.Conflict(new { message = "This time slot was just reserved by another request." });
    }

    var dto = new AppointmentDto(
        appointment.Id,
        appointment.VehicleId,
        appointment.ClientName,
        appointment.ClientEmail,
        appointment.PreferredSlotUtc,
        appointment.Status
    );

    return Results.Created($"/api/vehicles/{id}/appointments/{appointment.Id}", dto);
});

app.Run();

record VehicleDto(
    int Id,
    string Brand,
    string Model,
    int Year,
    string PriceText,
    string MileageText,
    string Status,
    string Tagline,
    string SpecsSummary,
    int RemainingOptionSeconds
);

record CreateAppointmentRequest(
    string ClientName,
    string ClientEmail,
    DateTime PreferredSlotUtc
);

record AppointmentDto(
    int Id,
    int VehicleId,
    string ClientName,
    string ClientEmail,
    DateTime PreferredSlotUtc,
    string Status
);