cd C:\Users\user\Desktop\LuxeDrive

@'
# LuxeDrive

Full-stack luxury vehicle showcase, 15-minute option hold system, and VIP appointment booking application built with **ASP.NET Core Web API (EF Core + SQLite)** and **Next.js (App Router)**.

## Tech Stack & Architecture
- **Backend:** C#, ASP.NET Core Minimal API, Entity Framework Core, SQLite (`backend/LuxeDrive.Api`)
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS (`frontend`)
- **Default Local Ports:** API on `http://localhost:5299`, Frontend on `http://localhost:3000`

## Core Features
- **Vehicle Showcase & Filtering:** Browse vehicles, filter by availability, and inspect technical specifications.
- **15-Minute Option Hold:** Temporarily locks an available vehicle for 15 minutes with live countdown and server-side expiry normalization.
- **VIP Appointments:** Books future slots with conflict protection (`409 Conflict`) and past-slot validation (`400 Bad Request`).
- **QA Sandbox (`/test`):** Endpoint verification screen for testing `201`, `400`, `409`, and option hold flows.

## Environment Variables
- **Frontend:** `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:5299` locally and `https://luxedrive-api.onrender.com` in production)
- **Backend:** `ALLOWED_ORIGINS` (comma-separated origins, defaults to `http://localhost:3000`), optional `PORT`

## Local Setup
1. Start the API:
   ```bash
   cd backend/LuxeDrive.Api
   dotnet run