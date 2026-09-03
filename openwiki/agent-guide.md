---
type: Reference
title: Agent Guide
description: Guidance for AI agents maintaining or extending the nian-id repository — conventions, change impact areas, and important patterns.
---

# Agent Guide

This page is for future AI agents and human maintainers who need to make changes to the nian-id repository.

## Repository overview

**nian.id** is a bilingual portfolio with a 3D interactive solar system. It uses:

- **Next.js 16 / React 19** (App Router, Server Actions, RSC)
- **Node 26** (app runtime — dev/build/start) with **Bun 1.4.0** (package manager + maintenance/test scripts)
- **PostgreSQL 18 + Drizzle ORM** (database)
- **Babylon.js 9.21** (3D scene, client-only dynamic import)
- **NextAuth v5** (GitHub OAuth)
- **Docker Compose** (infrastructure)
- **Playwright** (E2E)
- **OpenWiki** (auto-documentation)

## Before making changes

1. Read `/.env.example` and `/infra/.env.production.example` to understand the required env vars.
2. Check `/src/server/env.ts` for the authoritative Zod schema of all env vars.
3. Read the relevant wiki page(s) linked from `/openwiki/quickstart.md`.
4. Run `bun run check` (or `make quality-check` for the full gate, which also rejects `eslint-disable` comments) before committing.

## Code conventions

### TypeScript

- Strict mode with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`
- Path alias `@/*` maps to `./src/*`
- No `any` — use `unknown` and narrow with Zod schemas
- No `eslint-disable` comments — enforced by CI and `make quality-check` (see [CI / Quality Pipeline](/openwiki/operations/ci.md)); fix the code instead
- Prefer `const` assertions and `as const` for literal types

### Modules

- Colocate tests as `*.test.ts` next to source files
- Keep database access in `/src/server/repositories/` (reads) and admin Server Actions (writes)
- Feature modules in `/src/features/` are self-contained (scene, audio, UI components)
- Shared UI atoms go in `/src/features/admin/ui.tsx` for admin or `/src/components/` for public

### Database

- Schema source of truth: `/src/db/schema/index.ts`
- Always add both locale translations when creating a new translatable table (VI + EN)
- Use `runAdminAction` wrapper for all admin mutations
- Always revalidate public paths after mutations via `refreshPublic()`

### Logging

- Use the structured logger from `/src/server/log.ts` (`log.debug/info/warn/error`) instead of `console.*` — this is the convention across routes, admin actions, and maintenance scripts (migrate, seed, ephemeris sync, backup).
- In route handlers, pass `request_id: requestIdFrom(headers)` so handler logs correlate with the per-request access log emitted by `/src/instrumentation.ts` (which assigns the `x-request-id` header).
- `LOG_LEVEL` (debug|info|warn|error) filters output and defaults to `info` in production, `debug` in dev.
- Admin mutations run through `runAdminAction(message, mutation, onFailure?)`; use the optional `onFailure` callback for server-side error logging.
- Observability internals live in `/src/server/request-observability.ts` (the `emit` hook that logs access entries, captures the committed status, and records RED metrics) and `/src/server/metrics/` (registry + route templating); see [Architecture Overview — Logging & observability](/openwiki/architecture/overview.md#logging--observability). The `/metrics` endpoint must stay private to the Docker network — Caddy answers it with 404 publicly (see [Deployment — Observability](/openwiki/operations/deployment.md#observability)).

## Change impact areas

### Adding a new content type

1. Add table(s) to `/src/db/schema/index.ts`
2. Run `bun run db:generate` → `bun run db:migrate`
3. Add Server Actions in `/src/app/admin/(protected)/actions.ts`
4. Create admin route page in `/src/app/admin/(protected)/`
5. Add navigation link in `/src/features/admin/admin-navigation.tsx`
6. Update `getPortfolio()` in `/src/server/repositories/portfolio.ts` if the content is public
7. Update portfolio types in `/src/features/portfolio/types.ts`
8. Update seed data in `/src/db/seed.ts`

### Modifying the universe scene

- All Babylon imports must use deep imports from `@babylonjs/core/` (not barrel imports)
- Scene code must never be imported on the server — keep it behind `@/features/universe/ui/babylon-canvas.tsx` which uses dynamic `import()`
- Pure math functions (orbital, interpolation, rotation) can be tested without WebGL
- Body data changes go in `/src/features/universe/scene/bodies.ts`

### Adding auth protection

- Wrap new Server Actions: `requireAdmin()` from `/src/auth.ts`
- Wrap new API routes: try/catch `requireAdmin()`, return 401 on failure
- Add numeric GitHub ID to `ADMIN_GITHUB_IDS` in production environments

### Media upload changes

- Modify allowed MIME types and size limits in `/src/app/api/admin/media/uploads/route.ts` (the `allowed` map)
- The upload flow is: POST (reserve) → PUT (browser to S3 via presigned URL) → PATCH (verify)
- Storage service functions in `/src/server/services/storage.ts`

### Ephemeris pipeline

- Horizons API target list: `/src/features/universe/ephemeris/horizons.ts` (horizonsTargets array)
- Sync script: `/scripts/sync-ephemeris.ts`
- Max stale hours: `EPHEMERIS_MAX_STALE_HOURS` env var
- Add new body keys to `bodyKeyEnum` in schema and to the `horizonsTargets` array
- Client interpolation: `/src/features/universe/ephemeris/interpolate.ts`

### Environment changes

1. Add new variable to `.env.example` and `infra/.env.production.example`
2. Add to the Zod schema in `/src/server/env.ts`
3. Use `env()` function to access it (lazy-parsed singleton)
4. Add placeholder to all env examples
5. Document in the quickstart

## Key files reference

| File | Why it matters |
|---|---|
| `/src/server/env.ts` | Single source of truth for all env vars |
| `/src/server/log.ts` | Structured JSON logger (levels, `LOG_LEVEL`, request-id helper) |
| `/src/instrumentation.ts` | Loads request observability (access logs, `x-request-id`, RED metrics) in the Node runtime |
| `/src/server/request-observability.ts` | Access-log `emit` hook + Prometheus RED metric recording; committed-status capture |
| `/src/db/schema/index.ts` | Complete PostgreSQL schema |
| `/src/auth.ts` | Auth config, requireAdmin guard, OAuth setup |
| `/src/proxy.ts` | Locale middleware (affects all non-API routes) |
| `/src/lib/detect-locale.ts` | Accept-Language parsing, manual locale cookie/localStorage persistence |
| `/src/server/services/notify-telegram.ts` | Fire-and-forget Telegram notification for contact form submissions |
| `/next.config.ts` | Security headers, standalone output mode |
| `/Dockerfile` | Multi-stage build for dev, production, operations |
| `/infra/compose.prod.yml` | Production service topology |
| `/src/server/repositories/portfolio.ts` | All public data read queries |
| `/src/features/universe/scene/create-universe.ts` | Main Babylon scene orchestrator |

## CI / Documentation

- `.forgejo/workflows/quality.yml` runs the quality pipeline on PRs and pushes to `main`: a path-filtered `changes` job enables `web` (lint, format, typecheck, unit tests, build, audit, rejects `eslint-disable` comments), `integration` (ephemeral Postgres/RustFS stack in DIND + Playwright E2E), and `observability-smoke` (production Compose stack + `infra/smoke-observability.sh` in network mode); a final `quality` gate fails the run unless all enabled jobs pass or are safely skipped. See [CI / Quality Pipeline](/openwiki/operations/ci.md)
- `.forgejo/workflows/openwiki-update.yml` runs daily (08:00 Asia/Ho_Chi_Minh) on Forgejo Actions to regenerate wiki docs, then opens/updates a PR (`openwiki/update` → `main`)
- The workflow runs `openwiki@0.2.3` against the OpenAI-compatible endpoint `https://opencode.ai/zen/go/v1` (model `mimo-v2.5`); it requires the `OPENWIKI_FORGEJO_TOKEN` and `OPENAI_COMPATIBLE_API_KEY` secrets
- `renovate.json` automates dependency updates (npm, Bun, Dockerfile, Compose, Forgejo Actions) with scheduled weekly batches, release-age delays, and OSV vulnerability alerts
- `openwiki/` is excluded from Prettier via `.prettierignore`, so generated docs do not fail `bun run check`
- Wiki pages are auto-generated — do not hand-edit unless explicitly asked
- `AGENTS.md` and `CLAUDE.md` contain OpenWiki metadata — do not edit manually
- `openwiki/INSTRUCTIONS.md` is the user-authored brief — do not edit during routine updates
