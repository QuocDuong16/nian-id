---
type: Quickstart
title: Nian ID — Quickstart
description: Entrypoint for the nian-id repository wiki — architecture, domains, operations, and testing guidance for a bilingual portfolio with a 3D interactive solar system.
---

# Nian ID Quickstart

**Nian ID** is a bilingual (VI/EN) portfolio website for creative technologist Nian Nguyen. It pairs a [Next.js 16](https://nextjs.org) + [React 19](https://react.dev) application with an interactive 3D Solar System rendered in [Babylon.js](https://www.babylonjs.com), a self-hosted admin CMS, and PostgreSQL persistence via [Drizzle ORM](https://orm.drizzle.team).

## Quick start

```bash
cp .env.example .env
docker compose -f infra/compose.dev.yml up -d postgres storage
bun install --frozen-lockfile
bun run db:migrate
bun run db:seed
bun run ephemeris:sync
bun run dev
```

Open [http://localhost:3000](http://localhost:3000). The admin CMS is at `/admin`; you need a GitHub OAuth app with callback `http://localhost:3000/api/auth/callback/github`.

## Quality gates

```bash
bun run check      # Prettier, ESLint, TypeScript strict, unit tests
bun run build      # Production build
bun run test:e2e   # Playwright (Chromium + Pixel 7)
make quality-check # CI mirror: lint, format, typecheck, tests, build, audit, rejects eslint-disable comments
```

The same gates run automatically on PRs and pushes to `main` via the [CI / Quality Pipeline](/openwiki/operations/ci.md).

## Architecture

- **Locale routing**: middleware (`/src/proxy.ts`) checks a `nian-locale` cookie for manual locale preference, falls back to `Accept-Language` header parsing (`/src/lib/detect-locale.ts`), and sets `x-portfolio-locale` header on non-API routes.
- **SSR pages**: portfolio home (`/[locale]`) and case study pages (`/[locale]/work/[slug]`) are `force-dynamic`.
- **Client-only 3D**: Babylon.js is dynamically imported inside `useEffect` — it never touches SSR.
- **Content**: Lives in PostgreSQL, read by localized repository queries in `/src/server/repositories/portfolio.ts`.
- **Authentication**: NextAuth v5 with GitHub OAuth; only numeric GitHub IDs in `ADMIN_GITHUB_IDS` are allowed (`/src/auth.ts`).
- **Storage**: S3-compatible object storage (RustFS) for media assets; client-uploaded via presigned URL, server-verified before marking `ready`.
- **Analytics**: Umami tracker (`script.js`) on every page; the recorder (`recorder.js`, replays/heatmaps) is skipped on `/admin` via the `x-portfolio-admin` middleware header.
- **Observability**: structured JSON logs with per-request `request_id` — access logs plus Prometheus RED metrics recorded by `/src/server/request-observability.ts` (loaded from `/src/instrumentation.ts` in the Node runtime), app logs via `/src/server/log.ts` (`LOG_LEVEL` controls verbosity). The `/metrics` scrape endpoint is private to the Docker network in production (see [Architecture Overview — Logging & observability](/openwiki/architecture/overview.md#logging--observability)).

See [Architecture Overview](/openwiki/architecture/overview.md) and [Data Model](/openwiki/architecture/data-model.md).

## Domains

| Domain | Description | Key Source |
|---|---|---|
| [Portfolio](/openwiki/domains/portfolio.md) | Public bilingual portfolio with case studies | `src/features/portfolio/`, `src/server/repositories/portfolio.ts` |
| [Universe / 3D](/openwiki/domains/universe.md) | Babylon.js interactive solar system, JPL Horizons ephemeris pipeline | `src/features/universe/` |
| [Admin CMS](/openwiki/domains/admin-cms.md) | GitHub OAuth admin panel, CRUD, media upload | `src/app/admin/`, `src/features/admin/`, `src/auth.ts` |
| [Contact System](/openwiki/domains/contact.md) | Honest contact form with anti-spam and rate limiting | `src/app/api/contact/`, `src/server/services/contact-token.ts` |

## Operations

| Area | Description | Key Source |
|---|---|---|
| [Deployment](/openwiki/operations/deployment.md) | Docker Compose dev/prod, Caddy reverse proxy, RustFS, private Prometheus `/metrics` scrape | `infra/`, `Dockerfile` |
| [CI / Quality](/openwiki/operations/ci.md) | Forgejo Actions quality pipeline — path-filtered jobs, quality gates, ephemeral-stack E2E, production observability smoke | `.forgejo/workflows/quality.yml` |
| [Scripts](/openwiki/operations/scripts.md) | Ephemeris sync, database backup | `scripts/` |

## Infrastructure

- **PostgreSQL 18** — main database
- **RustFS 1.0.0-beta.2** — S3-compatible storage
- **Caddy 2** — TLS termination, reverse proxy
- **Umami 3** — privacy-friendly analytics, hosted on a separate server; the app injects its tracker scripts (see [Deployment — Analytics](/openwiki/operations/deployment.md#analytics))

## Environment

All env vars are validated at boot by `/src/server/env.ts` via a Zod schema. Key groups:

| Group | Variables |
|---|---|
| Auth | `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `ADMIN_GITHUB_IDS` |
| Database | `DATABASE_URL` |
| Storage | `S3_ENDPOINT`, `S3_BROWSER_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL` |
| Contact | `CONTACT_HASH_SECRET` |
| Telegram (optional) | `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` — when both are set, new contact submissions send a fire-and-forget Telegram ping |
| Ephemeris | `JPL_HORIZONS_URL`, `EPHEMERIS_MAX_STALE_HOURS` |
| Analytics | `UMAMI_SCRIPT_URL`, `UMAMI_RECORDER_URL`, `UMAMI_WEBSITE_ID` |
| Logging | `LOG_LEVEL` (debug\|info\|warn\|error) |

## Testing

See [Testing](/openwiki/testing.md).

- **Unit tests**: `bun test src` — tests for admin actions, filters, ephemeris parsing, interpolation, orbital math, rotation, locale detection, and Telegram notifications
- **E2E tests**: `bun run test:e2e` — Playwright with Chromium + Pixel 7 profiles
- **Validation scripts**: `bun run check`, `make check` (also runs `bun audit --prod` + build), `make quality-check` (also rejects `eslint-disable` comments — see [CI / Quality Pipeline](/openwiki/operations/ci.md))

## Backlog

- **CI deploy step** — quality gates are automated (see [CI / Quality Pipeline](/openwiki/operations/ci.md)) but deployment is still manual Docker Compose on the host; no deploy workflow yet
- **Scheduled ephemeris cron** — production needs daily `ephemeris:sync`; configured as a Compose ops profile
- **Restore drill** — backup script exists but restore procedure is manual and untested in CI
- **RustFS production validation** — RustFS remains beta; upgrade path to stable S3-compatible backend needs testing
le S3-compatible backend needs testing
