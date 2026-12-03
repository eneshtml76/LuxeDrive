cd C:\Users\user\Desktop\LuxeDrive

$lines = @(
  "FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build",
  "WORKDIR /src",
  "COPY . .",
  "RUN dotnet publish LuxeDrive.Api.csproj -c Release -o /app/publish",
  "",
  "FROM mcr.microsoft.com/dotnet/aspnet:10.0",
  "WORKDIR /app",
  "COPY --from=build /app/publish .",
  "ENTRYPOINT [""dotnet"", ""LuxeDrive.Api.dll""]"
)

[System.IO.File]::WriteAllLines("C:\Users\user\Desktop\LuxeDrive\backend\LuxeDrive.Api\Dockerfile", $lines)
Get-Content C:\Users\user\Desktop\LuxeDrive\backend\LuxeDrive.Api\Dockerfile

git add backend/LuxeDrive.Api/Dockerfile
git commit -m "fix: clean Dockerfile instructions for Render build"
git push origin main    