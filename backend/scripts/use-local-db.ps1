# Switch Nest API to local Docker Postgres (offline testing).
# Prerequisites: Docker Desktop running; `docker compose up -d` in backend/
#
# Usage (from backend/):
#   .\scripts\use-local-db.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Docker is not installed. Install Docker Desktop, then re-run." -ForegroundColor Red
  Write-Host "https://docs.docker.com/desktop/setup/install/windows-install/"
  exit 1
}

if (-not (Test-Path ".env")) {
  Write-Host "Missing .env - copy .env.example first." -ForegroundColor Red
  exit 1
}

# Backup Neon/.env once
if (-not (Test-Path ".env.neon")) {
  Copy-Item ".env" ".env.neon"
  Write-Host "Saved current .env -> .env.neon (Neon backup)"
} else {
  Write-Host ".env.neon already exists - leaving Neon backup as-is"
}

# Host port 5433 (compose maps 5433->5432) so native Windows Postgres on 5432 is not used
$localUrl = "postgresql://postgres:postgres@127.0.0.1:5433/captain_truck?schema=public"

$envPath = Join-Path $root ".env"
$lines = Get-Content $envPath
$out = foreach ($line in $lines) {
  if ($line -match '^\s*DATABASE_URL=') {
    "DATABASE_URL=$localUrl"
  } elseif ($line -match '^\s*DATABASE_URL_DIRECT=') {
    "DATABASE_URL_DIRECT=$localUrl"
  } else {
    $line
  }
}
# Write UTF8 without BOM (BOM breaks some env parsers)
$utf8NoBom = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllLines($envPath, $out, $utf8NoBom)
Write-Host "Updated .env -> local Docker Postgres on 127.0.0.1:5433"

Write-Host "Starting docker compose..."
docker compose up -d
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Waiting for Postgres health..."
Start-Sleep -Seconds 3

# Do not let a leftover shell DATABASE_URL override .env
Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
Remove-Item Env:DATABASE_URL_DIRECT -ErrorAction SilentlyContinue

Write-Host "Running migrations + seed..."
npx prisma migrate deploy
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
# Prefer ts-node seed on Windows (tsx/esbuild spawn can fail)
npx ts-node --transpile-only prisma/seed.ts
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Local DB ready. Start API: npm run start:dev" -ForegroundColor Green
Write-Host "Browse data:     npx prisma studio"
Write-Host "Back to Neon:    .\scripts\use-neon-db.ps1"
