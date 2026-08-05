---
type: Reference
title: Testing
description: Unit tests, E2E tests, and quality gates for nian.id — test locations, targets, and how to run them.
---

# Testing

## Running tests

```bash
bun run test        # Unit tests
bun run test:e2e    # Playwright E2E
bun run check       # format:check + lint + typecheck + test
make check          # check + audit + build
make quality-check  # check + audit + build + rejects eslint-disable comments
```

## Unit tests

All unit tests use Bun's built-in test runner and are colocated with their source files.

| Test file | What it tests |
|---|---|
| `/src/features/admin/action-state.test.ts` | `actionSuccess`, `actionFieldError`, `zodActionFailure`, `runAdminAction` — error handling and unique constraint detection |
| `/src/features/admin/filters.test.ts` | `queryValue`, `queryChoice`, `queryPage` — search params parsing |
| `/src/features/admin/navigation-model.test.ts` | Navigation tree construction and active route matching |
| `/src/features/universe/ephemeris/horizons.test.ts` | `parseHorizonsVectorCsv` — CSV parsing, error handling |
| `/src/features/universe/ephemeris/interpolate.test.ts` | `hermitePosition`, `interpolateBodies` — interpolation logic and edge cases |
| `/src/features/universe/scene/orbital.test.ts` | `approximatePosition`, `presentationPosition`, `physicalDistanceAu` |
| `/src/features/universe/scene/rotation.test.ts` | `createRotationClock`, `axialRotationAngle`, `setRotationClockMode` |

## E2E tests

`/e2e/portfolio.spec.ts` uses Playwright with two device profiles:

| Test | What it verifies |
|---|---|
| Portfolio renders database-backed bilingual content | Page loads, heading visible, loader gone, locale switch works (VI/EN) |
| Contact form opens | Dialog opens with "not a chatbot" text |
| Unauthenticated admin redirect to login | `/admin` → `/admin/login` with heading |

### Playwright configuration (`/playwright.config.ts`)

- Chromium desktop + Pixel 7 mobile
- Web server auto-start: `node node_modules/next/dist/bin/next dev --hostname 127.0.0.1`
- 60s test timeout, 15s expect timeout
- 2 retries in CI
- Traces on first retry

## Quality gates

`bun run check` runs sequentially:

1. `bun run format:check` — Prettier formatting check
2. `bun run lint` — ESLint
3. `bun run typecheck` — `tsc --noEmit` (strict mode, noUncheckedIndexedAccess, exactOptionalPropertyTypes)
4. `bun run test` — Unit tests

`make check` adds:

5. `bun audit --prod` — Production dependency audit
6. `bun run build` — Production build

`make quality-check` mirrors the CI `web` job (see [CI / Quality Pipeline](/openwiki/operations/ci.md)): everything `make check` runs plus a repository-wide grep that rejects any `eslint-disable` comment. The repo enforces a zero-suppression policy — the suppressions that previously existed in the work/media pages (`@next/next/no-img-element`) and in list filters / portfolio experience (`react-hooks/exhaustive-deps`) were removed in the quality-gate commit.

All of these gates run automatically on PRs and pushes to `main` in the Forgejo Actions [quality workflow](/openwiki/operations/ci.md), which also spins up an ephemeral Postgres + RustFS stack to run the E2E suite in CI.

## Adding tests

- Place unit tests next to source files as `*.test.ts` (colocated)
- Place E2E tests in `/e2e/` with `.spec.ts` extension
- Test file discovery is automatic for both runners
- For new admin Server Actions, test the `runAdminAction` wrapper behavior with valid/invalid inputs
- For universe tests, avoid WebGL dependency — test pure math functions
