# 3D Universe (Babylon.js Solar System)

## Overview

The 3D universe is the centerpiece of the portfolio experience. It renders an interactive solar system where:

- Celestial bodies orbit using **real JPL Horizons ephemeris data** when available
- A **Keplerian orbital-element fallback** is used when ephemeris is stale/missing
- Projects are **mapped to planets** (`project_planet_mappings`), turning the scene into visual navigation
- Background music plays via **Web Audio API** (procedural oscillator or media tracks)
- The scene is fully client-side, dynamically imported to avoid SSR issues

## Source Structure

```
src/features/universe/
  scene/
    create-universe.ts    ← Scene lifecycle, setup, controller, render loop
    bodies.ts             ← Celestial body definitions (color, radius, orbit data)
    orbital.ts            ← Keplerian orbital mechanics + presentation scale
    orbital.test.ts       ← Tests for orbital calculations
    rotation.ts           ← Axial rotation clock (real-time vs sped-up modes)
    rotation.test.ts      ← Tests for rotation
  ephemeris/
    horizons.ts           ← JPL Horizons API client + CSV parser
    horizons.test.ts      ← Tests for Horizons parser
    interpolate.ts        ← Cubic Hermite interpolation for smooth positions
    interpolate.test.ts   ← Tests for interpolation
  audio/
    audio-controller.ts   ← Web Audio API manager (procedural + media playback)
  ui/
    babylon-canvas.tsx    ← React component that mounts the Babylon canvas
```

## Ephemeris Pipeline

### Server Side (`scripts/sync-ephemeris.ts`)

A maintenance script that:

1. Creates an `ephemeris_runs` record with status `running`
2. Calls JPL Horizons API for each target body (Mercury through Pluto, plus Ceres and Moon)
3. Parses the CSV response (looking for `$$SOE`/`$$EOE` markers)
4. Inserts hourly position/velocity vectors into `ephemeris_samples`
5. Marks the run as `succeeded` or `failed`

The window is: **past 24 hours → next 14 days** (15-day window total, hourly resolution).

### Client Side (`interpolate.ts`)

The scene receives ephemeris samples as part of the portfolio payload. On each frame:

1. Find the two bracketing samples for the current time
2. Apply **cubic Hermite interpolation** using position and velocity vectors
3. Return smooth position for every body

### Fallback (`orbital.ts`)

When ephemeris data is stale or unavailable:

1. Use stored **Keplerian orbital elements** (semi-major axis, eccentricity, inclination, etc.)
2. Solve Kepler's equation via Newton-Raphson iteration
3. Compute position from orbital elements
4. Apply presentation scaling

The UI displays an "approximate" indicator when using orbital fallback.

### Presentation Scale

The scene does **not** use absolute astronomical scales. Distances and sizes are transformed to a **presentation scale** that looks good visually while preserving:

- True angular positions (from ephemeris or Keplerian elements)
- True orbital inclinations
- True axial rotation periods

## Scene Architecture

### Scene Setup (`create-universe.ts`)

The `createUniverse()` function:

1. Creates a Babylon.js `Engine` and `Scene` with dark background
2. Sets up cameras (`ArcRotateCamera`), lights (hemispheric + point for sun), shadows
3. Creates all celestial bodies as 3D meshes with PBR materials
4. Sets up orbit lines, labels, glow effects, asteroid belt (particle system)
5. Starts the render loop
6. Returns a `UniverseController` for external control

### Celestial Bodies (`bodies.ts`)

Each body has:

- Visual properties (color, radius, albedo, emissive)
- Orbital elements + rates (Keplerian fallback)
- Atmosphere profiles (for Earth, Venus, Neptune)

### Rotation System (`rotation.ts`)

Celestial bodies rotate on their axis with configurable modes:

- **`realtime`** — 1× real-time axial rotation (very slow, nearly imperceptible)
- **`sped-up`** — Accelerated rotation for visual effect

The rotation clock is referenced to a fixed epoch and computes axial rotation angle from rotation period data.

### Audio Controller (`audio-controller.ts`)

Manages audio playback via Web Audio API:

- **Procedural tracks**: Uses `OscillatorNode`s configured by `ProceduralTrackRecipe` (frequency array, oscillator types, detune, lowpass filter, LFO modulation)
- **Media tracks**: Uses standard `HTMLAudioElement` for uploaded audio files
- Features: play, pause, seek, volume control, crossfade between tracks

### Babylon Canvas React Component (`babylon-canvas.tsx`)

A thin React wrapper:

- Creates a `<canvas>` element
- Initializes the Babylon engine on mount
- Destroys it on unmount
- Passes the engine to `createUniverse()`

## Testing

Unit tests cover the core math that could have edge cases:

- **`orbital.test.ts`** — Kepler solver, position calculations
- **`rotation.test.ts`** — Axial rotation angle computations
- **`horizons.test.ts`** — CSV parsing with real JPL response format
- **`interpolate.test.ts`** — Hermite interpolation correctness

## Important Considerations for Changes

- **Babylon.js is imported from `@babylonjs/core` with tree-shakeable imports** — always import from deep paths (e.g., `@babylonjs/core/Maths/math.vector`) to keep bundle size small
- **The scene runs in a render loop** — avoid allocations in hot paths; prefer pre-computed values and typed arrays
- **The `UniverseController` interface is the public API** — the React component only interacts through this interface; any new controls should extend it
- **Dynamic import is mandatory** — Babylon.js must never be imported in a server component
- **Ephemeris samples are part of the page payload** — if the payload structure changes, update the interpolation code
- **WebGL context loss** — The scene handles context loss gracefully; test on devices with limited GPU memory
