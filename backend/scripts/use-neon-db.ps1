# Switch Nest API back to Neon (submit / shared cloud DB).
#
# Usage (from backend/):
#   .\scripts\use-neon-db.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Test-Path ".env.neon")) {
  Write-Host "Missing .env.neon backup. Cannot restore Neon URLs." -ForegroundColor Red
  Write-Host "Put your Neon DATABASE_URL lines back into .env manually."
  exit 1
}

Copy-Item ".env.neon" ".env" -Force
Write-Host "Restored .env from .env.neon (Neon)" -ForegroundColor Green
Write-Host "Start API: npm run start:dev"
Write-Host "(Optional) stop local Docker: docker compose down"
