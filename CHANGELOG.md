## [v0.3.0] - 2026-11-29
### Added
- **SQLite & Entity Framework Core Persistence:** Added `Models/Vehicle.cs` and `Data/AppDbContext.cs` with `luxedrive.db` initialization and seed inventory so 15-minute option locks persist across server restarts.
- **English Showroom & Dossier UI:** Localized the storefront, status badges (`Available`, `Reserved`), and vehicle 
specifications panel into English.

## [v0.2.0] - 2026-11-29
### Added
- **Vehicle Detail Panel:** Added interactive selection to inspect vehicle specifications, pricing, and live status.
- **15-Minute Option Lock:** Added `POST /api/vehicles/{id}/option` in the .NET backend with automatic expiration and a live countdown timer in the Next.js UI.
# Changelog

All notable changes to the **LuxeDrive** platform will be documented in this file.

## [v0.1.0] - 2026-11-29
### Added
- **Frontend Showcase (`Next.js` + `TypeScript` + `Tailwind CSS`):** Initial dark/amber luxury showcase grid with live status filtering (`Tümü`, `Vitrinde`, `Opsiyonlu`).
- **Backend Web API (`ASP.NET Core`):** Minimal API endpoint (`GET /api/vehicles`) with CORS policy configured for local frontend integration.
- **Full-Stack Integration:** Connected the Next.js showcase UI directly to the C# API feed.