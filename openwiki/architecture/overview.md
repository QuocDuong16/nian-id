---
type: Architecture
title: Architecture Overview
description: High-level architecture of nian.id — Next.js App Router, SSR/CSR split, locale routing, authentication, storage, and structured logging.
---

# Architecture Overview

## Request flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant C as Caddy (prod)
    participant MW as Middleware
    participant N as Next.js
    participant P as PostgreSQL
    participant S as S3 Storage

    U->>C: TLS termination (prod only)
    C->>MW: HTTP reverse proxy
    MW->>N: Forward request
    N->>P: Query localized portfolio data
    P-->>N: Profile, projects, ephemeris
    N-->>U: Server-rendered HTML + JSON-LD

    Note over U,N: Babylon.js loaded client-side via dynamic import
    U->>N: Admin CRUD (Server Actions)
    N->>P: Update content
    N-->>U: Revalidate + redirect

    U->>S: Direct upload via presigned URL
    S-->>U: Upload complete
    U->>N: Verify upload (server checks bytes)
```

## SSR / CSR split

| Concern | Rendered by | Location |
|---|---|---|
| Layout, SEO metadata, JSON-LD | Server (Next.js) | `/src/app/[locale]/page.tsx` |
| Case study pages | Server (Next.js) | `/src/app/[locale]/work/[slug]/page.tsx` |
| Admin CMS pages | Server (React Server Components) | `/src/app/admin/(protected)/` |
| Babylon.js 3D scene | Client (`useEffect`, dynamic import) | `/src/features/universe/ui/babylon-canvas.tsx` |
| Audio controller | Client (Web Audio API) | `/src/features/universe/audio/audio-controller.ts` |
| Contact form interaction | Client | `/src/features/contact/contact-panel.tsx` |

## Locale routing

- `/src/proxy.ts` — Middleware that handles first-visit locale detection and sets the `x-portfolio-locale` header; it also sets `x-portfolio-admin: 1` on `/admin` paths so the root layout can skip the analytics recorder there.
- `/src/lib/detect-locale.ts` — On the first visit, the middleware and root page (`/src/app/page.tsx`) parse the browser's `Accept-Language` header to choose `vi` or `en` (international visitors default to `en`). The `LocaleSwitchLink` client component persists the visitor's manual choice in a `nian-locale` cookie (1-year expiry) plus a `localStorage` mirror, so subsequent visits skip auto-detection.
- Locales: `vi` and `en`. Defined in `/src/lib/locales.ts`.
- Pages use `force-dynamic` so content always reflects the live database.
- Case study pages at `/[locale]/work/[slug]` serve bilingual content with locale toggle.

## Authentication

```mermaid
sequenceDiagram
    participant U as Browser
    participant N as Next.js
    participant GH as GitHub
    participant D as Database

    U->>N: GET /admin/login
    N-->>U: Login page
    U->>GH: OAuth login
    GH-->>N: Callback with profile
    N->>D: Check numeric GitHub ID in ADMIN_GITHUB_IDS
    alt Allowed
        N-->>U: Session cookie, redirect to /admin
    else Denied
        N-->>U: Error page, no access
    end
```

Auth code lives in `/src/auth.ts`. Key details:

- **NextAuth v5** with GitHub provider (JWT session, 8-hour max age)
- **Allowlist**: `ADMIN_GITHUB_IDS` is a comma-separated list of numeric GitHub user IDs
- **Session checks**: Every Server Action and admin API route calls `requireAdmin()` before mutating data
- **Custom pages**: sign-in and error both route to `/admin/login`

## Storage architecture

- Two S3 endpoints: `S3_ENDPOINT` (internal, for server-side operations) and `S3_BROWSER_ENDPOINT` (public HTTPS, for presigned URLs given to the browser).
- `RUSTFS_ACCESS_KEY` / `RUSTFS_SECRET_KEY` are preferred over `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` when using the self-hosted RustFS stack.
- Media uploads follow a three-stage flow: **reserve** (DB insert + presigned URL) → **upload** (browser PUTs to presigned URL) → **verify** (server HEADs object + checks magic bytes).

See [Deployment](/openwiki/operations/deployment.md) and [Admin CMS](/openwiki/domains/admin-cms.md).

## Logging & observability

The app emits structured JSON logs — one JSON object per line on stdout.

- **Access logs** — `/src/instrumentation.ts` loads `/src/server/request-observability.ts` only in the Node.js runtime (the Edge build of instrumentation stays free of `node:` imports). It patches `http.Server.prototype.emit`: every request gets a `request_id` UUID assigned as the `x-request-id` request/response header, and on response `finish` it logs `method`, `path`, `status`, and `duration_ms`. The logged status is the **committed** status captured at the first header commit (`writeHead`/`flushHeaders`); later `response.statusCode` reassignments after headers were already sent never overwrite it (a `write()` that commits 200 followed by `statusCode = 500` logs 200), and a `writeHead` that throws commits nothing. Example: `{"level":"info","time":"...","message":"request completed","request_id":"<uuid>","method":"GET","path":"/vi","status":200,"duration_ms":42}`.
- **Prometheus RED metrics** — the same emit hook records RED metrics into a dedicated prom-client registry (`/src/server/metrics/registry.ts`): `http_requests_total` (counter), `http_request_duration_seconds` (histogram, buckets 5ms–30s), and `http_requests_in_flight` (gauge), labeled `method`, `route`, `status`. The `route` label is a bounded registered template (e.g. `/admin/projects/{id}`) resolved by `/src/server/metrics/routes.ts`; unknown paths collapse to `unmatched` and non-standard methods to `OTHER`. The scrape endpoint `/metrics` and `/_next/*` static assets are excluded from tracking. The registry lives on `globalThis` (`__nian_id_metrics__`) because Next.js bundles instrumentation and route handlers separately, so `/src/app/metrics/route.ts` (Node runtime, `force-dynamic`) reads the same instance the hook writes. Spec: `obs.niand.io.vn/docs/application-integration.md`.
- **App logs** — `/src/server/log.ts` exports `log.debug/info/warn/error`. It respects `LOG_LEVEL` (defaults to `info` in production, `debug` in dev), serializes `Error` objects to `{name, message, stack}`, and writes `{level, time, message, ...fields}`. Route handlers (health, contact, media uploads), admin actions, and maintenance scripts (migrate, seed, ephemeris sync, backup) use it instead of `console.*`, passing `request_id: requestIdFrom(headers)` so handler logs correlate with the access log.
- **Where logs land** — in Docker Compose via `docker compose logs`; in the ops profile, ephemeris failures are tagged with their `run_id`. The external observability stack consumes the compose `observability.*` labels (see [Deployment — Observability](/openwiki/operations/deployment.md#observability)).

## Key source map

| Path | Purpose |
|---|---|
| `/src/app/layout.tsx` | Root layout with Umami tracker/recorder injection, font, theme |
| `/src/proxy.ts` | Locale middleware; Accept-Language detection + cookie override; sets `x-portfolio-admin` on `/admin` |
| `/src/lib/detect-locale.ts` | `localeFromAcceptLanguage()`, `rememberManualLocale()` — detection and persistence |
| `/src/app/page.tsx` | Root `/` page; reads cookie/Accept-Language and redirects to `/{locale}` |
| `/src/instrumentation.ts` | Loads request observability (Node runtime only) |
| `/src/server/request-observability.ts` | `emit` hook: access logs, `x-request-id`, committed-status capture, RED metric recording |
| `/src/server/metrics/registry.ts` | Prom-client RED registry, shared via `globalThis` |
| `/src/server/metrics/routes.ts` | Bounded `route`/`method` label resolution for RED metrics |
| `/src/app/metrics/route.ts` | `GET /metrics` scrape endpoint (Node runtime, force-dynamic) |
| `/src/server/log.ts` | Structured JSON logger (levels + `LOG_LEVEL`) |
| `/src/auth.ts` | NextAuth configuration & admin guard |
| `/src/server/env.ts` | Zod-validated environment variables |
| `/src/server/db/client.ts` | Drizzle + postgres.js client (singleton) |
| `/src/server/repositories/portfolio.ts` | Localized portfolio read queries |
| `/src/server/services/storage.ts` | S3 presigned URLs, bucket setup, inspection |
| `/src/server/services/contact-token.ts` | HMAC contact form token generation & verification |
| `/src/server/services/notify-telegram.ts` | Fire-and-forget Telegram notification for contact submissions |
| `/next.config.ts` | Security headers, standalone output |
