namespace LuxeDrive.Api.Models;

public class Appointment
{
    public int Id { get; set; }
    public int VehicleId { get; set; }
    public Vehicle? Vehicle { get; set; }

    public string ClientName { get; set; } = string.Empty;
    public string ClientEmail { get; set; } = string.Empty;
    public DateTime PreferredSlotUtc { get; set; }
    public string Status { get; set; } = "Pending"; // Pending | Confirmed
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}