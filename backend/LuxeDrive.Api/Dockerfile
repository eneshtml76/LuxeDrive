cd C:\Users\user\Desktop\LuxeDrive

Remove-Item -Path .\backend\LuxeDrive.Api\dockerfile -Force -ErrorAction SilentlyContinue

$lines = @(
  "FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build",
  "WORKDIR /src",
  "COPY . .",
  "RUN dotnet publish -c Release -o /app/publish",
  "",
  "FROM mcr.microsoft.com/dotnet/aspnet:10.0",
  "WORKDIR /app",
  "COPY --from=build /app/publish .",
  "ENTRYPOINT [""dotnet"", ""LuxeDrive.Api.dll""]"
)

[System.IO.File]::WriteAllLines("C:\Users\user\Desktop\LuxeDrive\backend\LuxeDrive.Api\Dockerfile", $lines)

git add backend/LuxeDrive.Api/Dockerfile
git status
git commit -m "chore: add Dockerfile for Render backend"
git push origin maingit add -f backend/LuxeDrive.Api/Dockerfile