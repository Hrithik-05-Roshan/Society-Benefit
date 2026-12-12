# Mobile App & Android APK Guide (CivicBridge)

CivicBridge ships as an **installable Progressive Web App (PWA)** backed by a live Web App Manifest (`/manifest.webmanifest`) and a safe app-shell service worker (`/sw.js`).

## Option 1 — One-Click Mobile Install (No APK File Needed)

On **Android Chrome / Edge**:

1. Open `https://society-benefit.vercel.app/app`.
2. Tap **Install Mobile App** in the sidebar/menu (or Chrome menu `⋮` → **Install app** / **Add to Home screen**).
3. CivicBridge launches full-screen (`display: standalone`) with its own app icon, theme bar, and app shortcuts (**New Triage Intake** and **Safety Rules**).

## Option 2 — Build a Downloadable Android `.apk` (Trusted Web Activity)

To generate a signed Android `.apk` package for sideloading or Google Play Store distribution, run the included helper script:

```powershell
.\scripts\build-apk.ps1
```

Or pass a custom deployment URL:

```powershell
.\scripts\build-apk.ps1 -ManifestUrl "https://your-domain.example/manifest.webmanifest"
```

### Prerequisites for APK Compilation

- **Node.js 22+** (runs `@bubblewrap/cli` via `npx`)
- **JDK 17+** (Bubblewrap prompts to install if missing)
- **Android SDK Build-Tools** (Bubblewrap prompts to install if missing)

The script generates `android-twa/app-release-signed.apk`.

## Security Notes

- The service worker (`public/sw.js`) caches **only** static app-shell assets (`/`, `/app`, `/favicon.svg`, `/icons/*`).
- All `/api/*` endpoints (including `/api/triage`) are **never cached** so sensitive user inputs remain ephemeral (`Cache-Control: no-store`).
