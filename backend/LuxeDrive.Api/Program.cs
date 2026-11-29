var builder = WebApplication.CreateBuilder(args);

// Allow the Next.js dev origin to query the API from the browser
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

// Temporary in-memory seed data until PostgreSQL persistence is wired up
var vehicles = new List<VehicleDto>
{
    new(1, "Porsche", "911 GT3 Touring", 2024, "18.750.000 TL", "2.400 km", "Vitrinde",
        "Manuel şanzıman, karbon seramik fren, tek sahip."),
    new(2, "Mercedes-AMG", "G 63 Manufaktur", 2025, "24.200.000 TL", "850 km", "Opsiyonlu",
        "Özel mat lak, nappa deri iç mekân, yetkili servis kayıtlı."),
    new(3, "Aston Martin", "Vantage V8", 2023, "15.900.000 TL", "6.100 km", "Vitrinde",
        "Ekspertiz raporu tam, koleksiyon kondisyonunda.")
};

app.MapGet("/api/vehicles", () => Results.Ok(vehicles));

app.Run();

record VehicleDto(
    int Id,
    string Brand,
    string Model,
    int Year,
    string PriceText,
    string MileageText,
    string Status,
    string Tagline
);