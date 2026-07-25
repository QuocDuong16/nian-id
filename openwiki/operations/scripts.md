# Scripts & Maintenance

## Overview

Two maintenance scripts provide data synchronization and backup capabilities.

## Ephemeris Sync (`scripts/sync-ephemeris.ts`)

Fetches real-time solar system position data from **NASA JPL Horizons API** and stores it in PostgreSQL.

### What It Does

1. Creates a 15-day window (past 24h → next 14 days)
2. Creates an `ephemeris_runs` record with status `running`
3. For each celestial body (Mercury through Pluto, plus Ceres and Moon):
   - Calls JPL Horizons API with specific target/center parameters
   - Parses the CSV response
   - Extracts hourly position (AU) and velocity (AU/day) vectors
4. Inserts all samples into `ephemeris_samples`
5. Marks run as `succeeded` or `failed`

### Schedule

Run daily in production:

```bash
# Via Docker
docker compose -f infra/compose.prod.yml --profile ops run --rm ephemeris

# Directly (local dev)
bun run ephemeris:sync
```

### Error Handling

- If any body fails, the entire run is marked `failed` but partial data may exist
- The client scene uses the latest `succeeded` run's data
- If no recent data exists, the scene falls back to Keplerian orbital elements (UI shows "approximate" indicator)

### Fallback Threshold

Controlled by `EPHEMERIS_MAX_STALE_HOURS` env var (default: 48 hours). If the latest successful run is older than this threshold, the client uses orbital fallback.

## Backup Script (`scripts/backup.ts`)

Performs a `pg_dump` of the main database.

### Usage

```bash
bun run backup
```

Requires `DATABASE_URL` to be configured in the environment.

## Makefiles

### Root Makefile (`/Makefile`)

High-level commands for local development:

```makefile
check:       # Runs lint, test, typecheck, format check, audit, build
docker-up:   # cd infra && make docker-up
docker-down: # cd infra && make docker-down
```

### Infra Makefile (`/infra/Makefile`)

Docker management:

```makefile
docker-up:   # docker compose -f compose.prod.yml up -d --build
docker-down: # docker compose -f compose.prod.yml down
docker-logs: # docker compose -f compose.prod.yml logs -f
```

## Package Scripts

All defined in `package.json`:

| Script           | Command                                  | Purpose            |
| ---------------- | ---------------------------------------- | ------------------ |
| `dev`            | `bun --bun next dev`                     | Development server |
| `build`          | `bun --bun next build`                   | Production build   |
| `start`          | `bun --bun next start`                   | Production server  |
| `lint`           | `eslint .`                               | Lint all files     |
| `format`         | `prettier --write .`                     | Format all files   |
| `format:check`   | `prettier --check .`                     | Check formatting   |
| `typecheck`      | `tsc --noEmit`                           | TypeScript check   |
| `check`          | `format:check + lint + typecheck + test` | Full quality check |
| `test`           | `bun test src`                           | Unit tests         |
| `db:generate`    | `drizzle-kit generate`                   | Generate migration |
| `db:migrate`     | `bun src/db/migrate.ts`                  | Apply migrations   |
| `db:seed`        | `bun src/db/seed.ts`                     | Seed demo data     |
| `ephemeris:sync` | `bun scripts/sync-ephemeris.ts`          | Sync ephemeris     |
| `backup`         | `bun scripts/backup.ts`                  | Database backup    |
| `test:e2e`       | `playwright test`                        | E2E tests          |
