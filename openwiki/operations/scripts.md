---
type: Operations
title: Scripts
description: Maintenance scripts for ephemeris sync and database backup — key operational automation.
---

# Scripts

## Ephemeris sync

`/scripts/sync-ephemeris.ts` — Fetches hourly JPL Horizons vector data for 11 solar system bodies and caches it in PostgreSQL.

```bash
bun run ephemeris:sync
```

### What it does

1. Creates an `ephemeris_runs` record (status: `running`)
2. Iterates over `horizonsTargets` (11 bodies + Moon)
3. Calls JPL Horizons API with a 15-day window (starting 24h ago, hourly steps)
4. Parses CSV response, extracts position/velocity vectors
5. Inserts samples in chunks of 500 within a transaction
6. Computes SHA-256 checksum of all response texts
7. Updates run status to `succeeded`
8. Cleans up runs older than 30 days

### Environment

| Variable | Default | Description |
|---|---|---|
| `JPL_HORIZONS_URL` | `https://ssd.jpl.nasa.gov/api/horizons.api` | JPL API endpoint |
| `EPHEMERIS_MAX_STALE_HOURS` | `48` | Max age before UI shows "approximate" |

### Production usage

```bash
docker compose -f infra/compose.prod.yml --profile ops run --rm ephemeris
```

Schedule daily via host cron.

### Key characteristics

- Browser never calls JPL directly — all data is server-side cached
- On failure, previous successful cache remains in place
- Scene uses cubic Hermite interpolation between hourly samples for smooth motion
- Fallback: Keplerian orbital elements for approximate positions when cache is stale

## Backup

`/scripts/backup.ts` — Creates a PostgreSQL custom dump and a compressed RustFS volume snapshot.

```bash
bun run backup [output-directory]  # default: ./backups/
```

### What it does

1. Creates a timestamped directory under `backups/`
2. `pg_dump --format=custom` for `nian_id` database
3. Stops storage service (RustFS) for consistent snapshot
4. `tar -czf` of the storage volume
5. Restarts storage service in `finally` block
6. Writes a manifest file with SHA-256 checksums for each artifact

The Umami database is no longer dumped — Umami was moved off this stack (see [Deployment — Analytics](/openwiki/operations/deployment.md#analytics)), so its backup is the responsibility of the external host.

### Restore procedure

| Artifact | Restore command | Notes |
|---|---|---|
| `portfolio.dump` | `pg_restore -U nian_id -d nian_id portfolio.dump` | Target DB must exist |
| `storage.tar.gz` | Extract to storage volume while compose is stopped | Verify checksums first |

Always verify checksums from the manifest before restoring.

Both scripts emit structured JSON logs through `/src/server/log.ts` (the ephemeris sync tags failures with its `run_id`), so `LOG_LEVEL` applies to them as well.
