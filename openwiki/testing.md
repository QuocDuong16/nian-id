# Testing Guide

## Test Suites

The project has two test systems:

1. **Unit tests** — Bun test runner (`bun test src`)
2. **E2E tests** — Playwright (`playwright test`)

## Unit Tests

### Running

```bash
bun run test            # All unit tests
bun test src/features/admin/action-state.test.ts  # Single test file
```

### Test Files

```
src/features/admin/
  action-state.test.ts      ← Admin action state helpers
  filters.test.ts           ← URL search param filter logic
  navigation-model.test.ts  ← Navigation active state detection

src/features/universe/
  ephemeris/
    horizons.test.ts        ← JPL Horizons CSV parser
    interpolate.test.ts     ← Cubic Hermite interpolation
  scene/
    orbital.test.ts         ← Keplerian orbital mechanics
    rotation.test.ts        ← Axial rotation calculations
```

### Test Coverage Areas

- **Admin logic** — Testing the error handling wrappers, filter parsing, and navigation model
- **Universe math** — Testing orbital calculations, CSV parsing, interpolation, and rotation — code that has real edge cases and is hard to visually verify
- **No React component tests** — DOM/component tests are not currently part of the suite (portrait renders are verified via E2E)

## E2E Tests

### Running

```bash
bun run test:e2e               # Full E2E suite
npx playwright test --ui       # UI mode for debugging
```

### Test File

`e2e/portfolio.spec.ts` — Three tests:

1. **Bilingual portfolio renders** — Navigates to `/vi`, checks heading visibility, loader absence, "Dự án" button, switches to EN, verifies "Work" button
2. **Contact form opens** — Navigates to `/en`, clicks Contact button, checks dialog contains "not a chatbot"
3. **Admin login redirect** — Navigates to `/admin` as anonymous, verifies redirect to `/admin/login`, checks heading "Portfolio CMS"

### Prerequisites

- The app must be running (`bun run dev` or Docker Compose)
- PostgreSQL must be migrated and seeded
- A `.env` file with basic configuration

### Playwright Config

`/playwright.config.ts`:

- Chromium desktop (Pixel 7 mobile profile available)
- `baseURL: "http://localhost:3000"`
- Test files in `e2e/` directory
- 30-second timeout per test

## Quality Gates

```bash
bun run check
```

This runs:

1. `prettier --check .` — Formatting
2. `eslint .` — Linting
3. `tsc --noEmit` — TypeScript strict type checking
4. `bun test src` — Unit tests

Additionally:

```bash
bun run build          # Production build (verifies no build errors)
bun run test:e2e       # E2E tests
docker compose config  # Verify Compose files are valid
```

## CI Workflow

The root Makefile defines a `check` target that runs quality gates. The infra Makefile runs Docker-level validations. There is no GitHub Actions workflow file currently in the repository.

## Important Considerations for Changes

- **When adding database logic** — Add a unit test for any non-trivial query or transformation in the repository layer
- **When modifying the ephemeris pipeline** — The interpolation and orbital tests must be updated if the math changes
- **When changing admin forms** — Update `action-state.test.ts` if the error handling contract changes
- **E2E tests are coarse** — They verify major flows work but don't cover every UI state. Add new E2E tests for critical user paths.
- **All tests use `bun test`** — Jest/Vitest configs are not present. New test files should follow the `*.test.ts` naming convention.
- **Mocking** — Tests don't currently use a test database. Orbital/ephemeris tests use pure functions with hardcoded inputs. If adding tests that need DB access, consider using the existing `postgres` connection or adding a test container.
