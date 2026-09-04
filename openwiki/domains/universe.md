---
type: Domain
title: Universe / 3D Solar System
description: Babylon.js interactive 3D Solar System, JPL Horizons ephemeris pipeline, orbital mechanics, rotation, and audio playback.
---

# Universe

The Universe is the signature interactive feature of nian.id — a 3D Solar System rendered entirely client-side with Babylon.js, driven by real JPL Horizons ephemeris data.

## Architecture

```mermaid
flowchart TD
    JS["JPL Horizons API"] -->|bun run ephemeris:sync| DB[("PostgreSQL ephemeris_samples")]
    DB -->|API query| REPO["getPortfolio()"]
    REPO -->|PortfolioExperiencePayload| PAGE["Portfolio page (SSR)"]
    PAGE -->|samples prop| CANVAS["BabylonCanvas (client)"]
    CANVAS -->|dynamic import| UNIVERSE["createUniverse()"]
    UNIVERSE -->|fetch| INTERP["interpolateBodies()"]
    UNIVERSE --> APPROX["approximatePosition() fallback"]
    UNIVERSE --> SCENE["Babylon.js Scene"]
    SCENE --> ORBITS["Orbit lines & labels"]
    SCENE --> PARTICLES["Particle systems & trails"]
    CANVAS --> AUDIO["AudioController (Web Audio)"]
```

## Ephemeris pipeline

### Server-side sync (`/scripts/sync-ephemeris.ts`)

- Fetches hourly position/velocity vectors for 11 solar system bodies (Mercury→Pluto, Ceres, Moon) from JPL Horizons.
- 15-day window starting 24 hours ago.
- Stores samples in `ephemeris_samples` keyed by run.
- Records run metadata in `ephemeris_runs` with a SHA-256 checksum for idempotency.
- Cleans up runs older than 30 days.

Production runs via `docker compose --profile ops run --rm ephemeris`.

### Client-side interpolation (`/src/features/universe/ephemeris/interpolate.ts`)

- Groups samples by body, finds the two nearest samples bracketing current time.
- **Cubic Hermite interpolation** using position and velocity data for smooth motion between hourly samples.
- Sun is hardcoded to `[0, 0, 0]`.

### Fallback: orbital elements (`/src/features/universe/scene/orbital.ts`)

If ephemeris data is stale or unavailable, `approximatePosition()` computes positions from Keplerian orbital elements (J2000 epoch with rates). The UI displays `"approximate"` status.

- Solves Kepler's equation for eccentric anomaly (Newton's method, 12 iterations max).
- 3D rotation using inclination, argument of perihelion, and ascending node.
- Magnitude-to-color mapping for sun intensity.

## Scene architecture (`/src/features/universe/scene/create-universe.ts`)

Key subsystems:

| Subsystem | File | Details |
|---|---|---|
| Body definitions | `bodies.ts` | Radii, colors, orbital elements, rotation periods, bilingual names/descriptions |
| Orbital mechanics | `orbital.ts` | Kepler solver, presentation scale transforms, orbit guide paths |
| Rotation | `rotation.ts` | Axial rotation clock with realtime (1x), presentation (300x), and absolute (timeline) modes |
| Scene creation | `create-universe.ts` | Camera, lights, meshes, particles, interaction, modes, time machine |
| Audio | `audio-controller.ts` | Web Audio procedural synthesis + media playback |

### Visual features

- **ArcRotateCamera** with damping and collision
- **PBR materials** with fresnel parameters for atmospheric glow
- **Particle systems**: sun corona, asteroid belt (PointsCloudSystem, ~4000 particles)
- **GlowLayer** for emissive bodies (sun)
- **ShadowGenerator** from sun light
- **Labels** as DOM elements overlaid on 3D scene
- **Two modes**: `solar` (system view) and `galaxy` (top-down, wider view)
- **Intensity control**: adaptive `portraitDirectIntensity()` adjusts lighting based on virtual distance from sun

### Extras

| Feature | Description |
|---|---|
| Asteroid belt | ~4000 particles between Mars and Jupiter, deterministic seed |
| Earth clouds | Semi-transparent rotating overlay (0.96-day rotation) |
| Mode toggle | Solar view ↔ Galaxy view camera transition |
| Orbit toggle | Show/hide orbit guide lines |
| Label toggle | Show/hide body name labels |
| Rotation mode | Realtime (1x) ↔ Presentation (300x) |
| Timeline / Time machine | Scrub simulated time across the current year (shortcut: `T`); uses Kepler fallback when outside the ephemeris window; speeds from 1 min/sec to 1 week/sec |

## Audio (`/src/features/universe/audio/audio-controller.ts`)

- Procedural tracks: sine/triangle oscillators with detuning, low-pass filter, LFO modulation
- Media tracks: standard `<audio>` playback
- Playlist controlled from the portfolio UI
- Volume normalization and gain staging

## Body definitions (`/src/features/universe/scene/bodies.ts`)

All 13 celestial bodies defined with:
- Bilingual names and descriptions (VI/EN)
- Actual radius in km, rotation period in days, axial tilt
- Orbital elements (J2000) and rates for fallback Kepler solver
- Color for material rendering

## Content mapping

Projects can be mapped to celestial bodies via `project_planet_mappings`. When selected, the camera focuses on the corresponding planet. This creates the core metaphor: **projects as planets in a personal solar system**.
