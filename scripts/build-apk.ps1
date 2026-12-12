# One-command Android APK builder (Trusted Web Activity / Bubblewrap)
# Usage: .\scripts\build-apk.ps1 [-ManifestUrl "https://society-benefit.vercel.app/manifest.webmanifest"] [-OutDir "android-twa"]

param(
  [string]$ManifestUrl = "https://society-benefit.vercel.app/manifest.webmanifest",
  [string]$OutDir = "android-twa"
)

$ErrorActionPreference = "Stop"

Write-Host "CivicBridge Android APK Builder (TWA via Bubblewrap)" -ForegroundColor Cyan
Write-Host "Manifest: $ManifestUrl" -ForegroundColor Gray
Write-Host "Output directory: $OutDir" -ForegroundColor Gray

if (-not (Test-Path $OutDir)) {
  New-Item -ItemType Directory -Path $OutDir | Out-Null
}

Push-Location $OutDir
try {
  if (-not (Test-Path "twa-manifest.json")) {
    Write-Host "Initializing TWA project from live Web App Manifest..." -ForegroundColor Yellow
    npx --yes @bubblewrap/cli init --manifest $ManifestUrl
    if ($LASTEXITCODE -ne 0) {
      throw "Bubblewrap init failed with exit code $LASTEXITCODE"
    }
  }

  Write-Host "Building signed Android APK..." -ForegroundColor Yellow
  npx --yes @bubblewrap/cli build
  if ($LASTEXITCODE -ne 0) {
    throw "Bubblewrap build failed with exit code $LASTEXITCODE"
  }

  Write-Host "Done! Look for app-release-signed.apk inside $OutDir." -ForegroundColor Green
}
finally {
  Pop-Location
}
