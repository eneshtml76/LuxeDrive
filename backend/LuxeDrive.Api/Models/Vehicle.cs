namespace LuxeDrive.Api.Models;

public class Vehicle
{
    public int Id { get; set; }
    public string Brand { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public int Year { get; set; }
    public string PriceText { get; set; } = string.Empty;
    public string MileageText { get; set; } = string.Empty;
    public string Status { get; set; } = "Available"; // Available | Reserved | Sold
    public string Tagline { get; set; } = string.Empty;
    public string SpecsSummary { get; set; } = string.Empty;
    public DateTime? OptionExpiresAtUtc { get; set; }
}