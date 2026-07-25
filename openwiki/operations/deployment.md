# Deployment & Operations

## Architecture

Production runs on a **single VPS** using Docker Compose with 6 services:

```
Caddy (TLS) ──┬── app:3000 (Next.js standalone)
              ├── storage:9000 (RustFS S3)
              └── umami:3000 (Analytics)

PostgreSQL:5432 ──┬── app (main database)
                  └── umami (analytics database)
```

## Production Setup

### 1. Environment Configuration

```bash
cp infra/.env.production.example infra/.env.production
```

Fill in all values — none should contain `replace-*` placeholders.

Key environment variables:

| Variable                                           | Purpose                                    |
| -------------------------------------------------- | ------------------------------------------ |
| `APP_DOMAIN`, `STORAGE_DOMAIN`, `ANALYTICS_DOMAIN` | Caddy virtual hosts                        |
| `APP_URL`                                          | Public URL (e.g., `https://nian.id`)       |
| `AUTH_URL`                                         | Must match `APP_URL` for OAuth             |
| `DATABASE_URL`                                     | PostgreSQL connection string               |
| `AUTH_SECRET`                                      | NextAuth secret (min 32 chars)             |
| `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`            | GitHub OAuth credentials                   |
| `ADMIN_GITHUB_IDS`                                 | Comma-separated numeric GitHub user IDs    |
| `CONTACT_HASH_SECRET`                              | HMAC key for contact tokens (min 32 chars) |
| `UMAMI_DB_PASSWORD` / `UMAMI_APP_SECRET`           | Umami credentials                          |
| `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY`          | Storage credentials (shared with app)      |

### 2. Credential Strategy

The app uses **RustFS credentials** (`RUSTFS_ACCESS_KEY`/`RUSTFS_SECRET_KEY`) as the single source of truth for storage. The env schema in `src/server/env.ts` falls back to these when `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY` are not set.

Only set `S3_ACCESS_KEY_ID`/`S3_SECRET_ACCESS_KEY` when using an **external S3 provider** (AWS, Cloudflare R2, etc.).

### 3. Deploy

```bash
# Validate config
docker compose -f infra/compose.prod.yml config --quiet

# Start persistent services
docker compose -f infra/compose.prod.yml up -d postgres storage

# Run migrations
docker compose -f infra/compose.prod.yml run --rm migrate

# Seed database (first time only)
docker compose -f infra/compose.prod.yml run --rm migrate bun src/db/seed.ts

# Start all services
docker compose -f infra/compose.prod.yml up -d --build app umami caddy
```

### 4. Umami First-Time Setup

1. Visit `https://analytics.your-domain.com`
2. Create admin account
3. Create a website entry for your domain
4. Copy the website UUID to `UMAMI_WEBSITE_ID`

The app only injects the Umami tracker script when both `UMAMI_SCRIPT_URL` and `UMAMI_WEBSITE_ID` are set.

## Docker Compose Services

### compose.prod.yml

| Service     | Image                                       | Purpose                        |
| ----------- | ------------------------------------------- | ------------------------------ |
| `postgres`  | postgres:18.3-alpine                        | Main database                  |
| `storage`   | rustfs/rustfs:1.0.0-beta.2                  | S3-compatible object storage   |
| `migrate`   | Built from Dockerfile (`operations` target) | Run migrations, seed, one-shot |
| `app`       | Built from Dockerfile (`production` target) | Next.js standalone server      |
| `umami`     | ghcr.io/umami-software/umami:3.2.0          | Self-hosted analytics          |
| `ephemeris` | Built from Dockerfile (`operations` target) | Ephemeris sync (ops profile)   |
| `caddy`     | caddy:2.10.2-alpine                         | Reverse proxy with auto TLS    |

### Profiles

- **Default**: postgres, storage, migrate, app, umami, caddy
- **`ops`**: ephemeris (run with `--profile ops`)

### compose.dev.yml

For local development: postgres, storage, and an optional `app` service (useful when not using `bun run dev` directly).

## Dockerfile Stages

The `Dockerfile` uses multi-stage builds:

| Stage          | Base                   | Purpose                              |
| -------------- | ---------------------- | ------------------------------------ |
| `dependencies` | oven/bun:1.3.14-alpine | Install prod dependencies            |
| `development`  | oven/bun:1.3.14-alpine | Dev server with hot reload           |
| `builder`      | oven/bun:1.3.14-alpine | Build Next.js standalone output      |
| `operations`   | oven/bun:1.3.14-alpine | For migration/seed/ephemeris scripts |
| `production`   | oven/bun:1.3.14-alpine | Minimal runtime for Next.js server   |

## Caddy Configuration

The Caddyfile (`infra/caddy/Caddyfile`) proxies three domains:

- `APP_DOMAIN` → app:3000
- `STORAGE_DOMAIN` → storage:9000
- `ANALYTICS_DOMAIN` → umami:3000

Auto HTTPS is **disabled** (`auto_https off`) — the config uses plain HTTP because Caddy runs behind its own TLS termination within the Docker network. Trusted proxies are configured for correct IP forwarding.

## Backup

```bash
bun run backup
```

Runs the script at `scripts/backup.ts` which performs a `pg_dump` of the main database.

## Scheduled Tasks

### Ephemeris Sync

Run daily to keep orbital data fresh:

```bash
docker compose -f infra/compose.prod.yml --profile ops run --rm ephemeris
```

The script is idempotent — it creates a new `ephemeris_runs` record with status `running`, fetches data, and marks it `succeeded`/`failed`. The client uses the latest successful run's samples.

### Monitoring

- `/api/health` endpoint checks database connectivity (used by Docker healthchecks)
- All services have healthcheck configurations in compose.prod.yml
- Umami provides its own analytics dashboard

## Important Considerations for Changes

- **Storage URL separation** — `S3_ENDPOINT` is the internal URL (e.g., `http://storage:9000`), `S3_BROWSER_ENDPOINT` is the public HTTPS URL. This separation prevents presigned URLs from containing internal hostnames.
- **RustFS is beta** — Pinned at `1.0.0-beta.2`. Storage adapter only uses S3 API, so any S3-compatible backend can replace it.
- **Environment file loading** — `compose.prod.yml` uses `env_file` from a configurable `ENV_FILE` variable (defaults to `.env.production` relative to the infra directory).
- **App build requires build-time env** — The builder stage needs non-production DATABASE_URL and other env vars for the Next.js build step. These are set as build-time ARGs in the Dockerfile.
- **The `migrate` service must complete before `app` starts** — declared via `depends_on: migrate: condition: service_completed_successfully`
