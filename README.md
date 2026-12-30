# Digital Mystery Trail — Outdoor Mixed-Reality Narrative PWA

Zero-install, outdoor-first Progressive Web App (PWA) enabling multi-player squads to explore physical environments, breach 15-meter monument geofences (with automatic 12-meter urban-canyon GPS drift fallback), decrypt 4-digit cryptograms via a Dual AR/2D Verification Engine, and collaborate on a shared Suspect Elimination Board.

## Core Architecture

- **Framework & PWA Delivery:** React 18 + TypeScript + Vite + Tailwind CSS + `vite-plugin-pwa` (Workbox service worker precaching & map tile caching for offline dead zones).
- **Reactive State & Multi-Device Sync:** Zustand (`src/store/useGameStore.ts`) persisted locally and synchronized across devices/tabs via `BroadcastChannel` + `localStorage` event fallback + optional WebSocket relay (`VITE_WS_SYNC_URL`) in `src/services/squadSync.ts`.
- **Geospatial & GPS Drift Engine:** Leaflet.js high-contrast dark radar (`src/components/TacticalMapView.tsx`) powered by continuous `navigator.geolocation.watchPosition` (`src/hooks/useGpsTracker.ts`) and inverse-variance GPS smoothing (`src/utils/geo.ts`):
  - **15m Nominal Geofence:** Triggers visual, audio, and haptic lock-on when arriving at the active monument.
  - **Automatic 12m GPS Drift Fallback:** Automatically engages whenever horizontal accuracy or multipath jump exceeds 12m, expanding the effective capture halo to 27m (`15m + 12m`) and exposing a Visual Check-In fallback so squads are never soft-locked in urban canyons.
  - **Anchor Trail to Live GPS:** Re-projects all 4 trail waypoints around your current outdoor coordinates with 1 tap.
- **Dual Clue Verification Engine (`src/components/ClueVerifierView.tsx`):**
  - **Option A — WebXR / Camera Overlay (`src/components/ArCompassOverlay.tsx`):** HTML5 rear camera feed (`getUserMedia`) + Three.js WebGL 3D compass reticle and floating monument lock-on beacon reacting to `DeviceOrientationEvent` (with touch-drag azimuth panning & optical fallback).
  - **Option B — Non-AR 2D Fallback (`src/components/TactileRotorDial.tsx`):** Sunlight-optimized, ultra-high-contrast interactive SVG rotary calibration dial with draggable 0–9 detents, synthesized mechanical detent ticks, haptic pulses, keyboard support, and 48px+ gloves-friendly controls.
- **Dual Complete Narrative Trails (`src/data/trails.ts`):**
  - **Historical:** *The 1918 Meridian Cipher* (4 waypoints, 4 clues across Physical/Document/Audio/Cipher, 6 suspects).
  - **Fictional:** *Operation Glass Meridian* (2034 Civic Mesh Blackout Conspiracy).

## Sunlight-Optimized Design System

- Background Slate: `#0F161D` (elevated surfaces `#16202A`, crisp borders `#2D4255`)
- Primary Accent: `#2DD4BF` (Neon Cyan)
- High-contrast typography (`Space Grotesk` + `JetBrains Mono`) and `48px+` touch targets throughout.

## Quick Start

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run deductive logic, geospatial, and sync unit tests
npm run build    # Type-check & generate offline-ready PWA production bundle
```

### Testing Indoors or Multi-Device Sync
1. Click **Log In** on the landing page (instant field entry—no credentials required) and deploy a squad from the **Squad Calibration** screen.
2. In the **Radar** tab, keep **DEMO SIM** enabled to click anywhere on the map, step closer (`Walk +15m`), trigger the 15m geofence (`Enter 15m Zone`), or test the automatic 12m drift buffer (`Test 12m Drift`).
3. Click the **Session Code** button in the top HUD and select **Open 2nd Squad Tab** to verify real-time `BroadcastChannel` synchronization of clues, suspect eliminations, field notes, and tactical flares side-by-side.
