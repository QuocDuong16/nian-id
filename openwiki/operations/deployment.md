---
type: Operations
title: Deployment
description: Docker Compose-based deployment for dev and production — Caddy, RustFS, Umami, migrations, and ops profiles.
---

# Deployment

The project uses a multi-stage Docker build and Docker Compose for both development and production.

## Development

```bash
docker compose -f infra/compose.dev.yml up -d postgres storage
bun install --frozen-lockfile
bun run db:migrate
bun run db:seed
bun run ephemeris:sync
bun run dev
```

Services in `infra/compose.dev.yml`:

| Service | Image | Ports | Notes |
|---|---|---|---|
| `postgres` | postgres:18.4-alpine | 5432 | Healthcheck via pg_isready |
| `storage` | rustfs/rustfs:1.0.0-beta.2 | 9000 (S3), 9001 (console) | RustFS S3-compatible |
| `app` | Dockerfile target development | 3000 | Only with `--profile full` |

The dev compose mounts the repo as a volume with hot-reload.

## Production

`infra/compose.prod.yml` defines all production services:

```mermaid
flowchart TD
    C["Caddy (TLS, proxy)"]
    A["App (Next.js standalone)"]
    S["Storage (RustFS S3)"]
    P["PostgreSQL 18"]
    U["Umami Analytics"]
    M["Migrate (one-shot)"]
    E["Ephemeris sync (ops profile)"]

    C --> A
    C --> S
    C --> U
    A --> M
    A --> S
    A --> P
    E --> P
    U --> P
```

### Deployment steps

```bash
cp infra/.env.production.example infra/.env.production
# Fill in domains, OAuth IDs, secrets
docker compose -f infra/compose.prod.yml config --quiet
docker compose -f infra/compose.prod.yml up -d postgres storage
docker compose -f infra/compose.prod.yml run --rm migrate
docker compose -f infra/compose.prod.yml run --rm migrate bun src/db/seed.ts
docker compose -f infra/compose.prod.yml up -d --build app umami caddy
```

### Production services

| Service | Image / Target | Restart | Notes |
|---|---|---|---|
| `postgres` | postgres:18.4-alpine | unless-stopped | Init scripts in `infra/postgres/init/` |
| `storage` | rustfs/rustfs:1.0.0-beta.2 | unless-stopped | S3-compatible |
| `migrate` | Dockerfile target `operations` | no | Runs migrations, then exits |
| `app` | Dockerfile target `production` | unless-stopped | Standalone Next.js |
| `umami` | umami-software/umami:3.2.0 | unless-stopped | Privacy analytics |
| `ephemeris` | Dockerfile target `operations` | no | `--profile ops`, for cron |
| `caddy` | caddy:2.11.4-alpine | unless-stopped | Reverse proxy + TLS |

### Dockerfile stages

| Stage | Base | Purpose |
|---|---|---|
| `dependencies` | oven/bun:1.3.14-alpine | `bun install --frozen-lockfile` |
| `development` | node:24-alpine | Dev server with hot reload; node_modules copied from `dependencies` |
| `builder` | node:24-alpine | `node node_modules/next/dist/bin/next build` (standalone) |
| `operations` | oven/bun:1.3.14-alpine | Minimal runtime for migrate/ephemeris scripts |
| `production` | node:24-alpine | Standalone Next.js output (`node server.js`) |

Since the Bun → Node migration, the app runtime (`development`, `builder`, `production`) runs on Node 24; Bun is only used for `bun install` in `dependencies` and for the `operations`-stage maintenance scripts (migrate, seed, ephemeris sync).

### Caddy configuration

`infra/caddy/Caddyfile` proxies three domains:

| Domain | Backend |
|---|---|
| `{$APP_DOMAIN}` (e.g., nian.id) | app:3000 |
| `{$STORAGE_DOMAIN}` (e.g., media.nian.id) | storage:9000 |
| `{$ANALYTICS_DOMAIN}` (e.g., analytics.nian.id) | umami:3000 |

Uses `auto_https off` — TLS must be configured separately or through Caddy's automatic ACME when proper DNS is set.

### Environment separation

- `S3_ENDPOINT` = internal Docker network URL (`http://storage:9000`)
- `S3_BROWSER_ENDPOINT` = public HTTPS URL (`https://media.nian.id`)
- `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY` are the single credential source for both storage and app
- `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` only needed when using an external S3 provider

## Ephemeris cron

Production ephemeris sync runs as a one-shot ops container:

```bash
docker compose -f infra/compose.prod.yml --profile ops run --rm ephemeris
```

Schedule via host cron (e.g., daily at 06:00 UTC).

## Backup

See [Scripts](/openwiki/operations/scripts.md#backup).

## Makefile

Root `Makefile` provides convenience targets:

```bash
make format        # bun run format
make check         # lint + test + typecheck + format check + audit + build
make quality-check # check + rejects eslint-disable comments (mirrors the CI web job)
make docker-up     # cd infra && make docker-up
make docker-down   # cd infra && make docker-down
```

Infra `Makefile` (`infra/Makefile`):

```bash
make docker-up    # docker compose up -d --build
make docker-down  # docker compose down
make docker-logs  # tail logs
```
