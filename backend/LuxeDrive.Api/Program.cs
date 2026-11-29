using System.Collections.Concurrent;

var builder = WebApplication.CreateBuilder(args);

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

// Temporary in-memory store until PostgreSQL persistence is introduced
var vehicles = new ConcurrentDictionary<int, VehicleRecord>(
    new[]
    {
        new KeyValuePair<int, VehicleRecord>(1, new VehicleRecord(
            1, "Porsche", "911 GT3 Touring", 2024, "18.750.000 TL", "2.400 km",
            "Vitrinde", "Manuel şanzıman, karbon seramik fren, tek sahip.", null)),
        new KeyValuePair<int, VehicleRecord>(2, new VehicleRecord(
            2, "Mercedes-AMG", "G 63 Manufaktur", 2025, "24.200.000 TL", "850 km",
            "Vitrinde", "Özel mat lak, nappa deri iç mekân, yetkili servis kayıtlı.", null)),
        new KeyValuePair<int, VehicleRecord>(3, new VehicleRecord(
            3, "Aston Martin", "Vantage V8", 2023, "15.900.000 TL", "6.100 km",
            "Vitrinde", "Ekspertiz raporu tam, koleksiyon kondisyonunda.", null))
    });

// Recompute expired 15-minute option locks on read so state stays consistent
List<VehicleDto> GetNormalizedVehicles()
{
    var now = DateTimeOffset.UtcNow;

    return vehicles.Values
        .OrderBy(v => v.Id)
        .Select(v =>
        {
            if (v.Status == "Opsiyonlu" && v.OptionExpiresAtUtc.HasValue && v.OptionExpiresAtUtc.Value <= now)
            {
                var released = v with { Status = "Vitrinde", OptionExpiresAtUtc = null };
                vehicles[v.Id] = released;
                return ToDto(released, now);
            }

            return ToDto(v, now);
        })
        .ToList();
}

static VehicleDto ToDto(VehicleRecord record, DateTimeOffset now)
{
    var remainingSeconds = record.Status == "Opsiyonlu" && record.OptionExpiresAtUtc.HasValue
        ? Math.Max(0, (int)(record.OptionExpiresAtUtc.Value - now).TotalSeconds)
        : 0;

    return new VehicleDto(
        record.Id,
        record.Brand,
        record.Model,
        record.Year,
        record.PriceText,
        record.MileageText,
        record.Status,
        record.Tagline,
        remainingSeconds
    );
}

app.MapGet("/api/vehicles", () => Results.Ok(GetNormalizedVehicles()));

app.MapPost("/api/vehicles/{id:int}/option", (int id) =>
{
    var now = DateTimeOffset.UtcNow;
    GetNormalizedVehicles();

    if (!vehicles.TryGetValue(id, out var current))
    {
        return Results.NotFound(new { message = "Vehicle not found." });
    }

    if (current.Status == "Opsiyonlu")
    {
        return Results.Conflict(new { message = "Vehicle is already under an active 15-minute option lock." });
    }

    if (current.Status == "Satıldı")
    {
        return Results.BadRequest(new { message = "Sold vehicles cannot be optioned." });
    }

    var locked = current with
    {
        Status = "Opsiyonlu",
        OptionExpiresAtUtc = now.AddMinutes(15)
    };

    vehicles[id] = locked;
    return Results.Ok(ToDto(locked, now));
});

app.Run();

record VehicleRecord(
    int Id,
    string Brand,
    string Model,
    int Year,
    string PriceText,
    string MileageText,
    string Status,
    string Tagline,
    DateTimeOffset? OptionExpiresAtUtc
);

record VehicleDto(
    int Id,
    string Brand,
    string Model,
    int Year,
    string PriceText,
    string MileageText,
    string Status,
    string Tagline,
    int RemainingOptionSeconds
);