---
type: Architecture
title: Architecture Overview
description: High-level architecture of nian.id — Next.js App Router, SSR/CSR split, locale routing, authentication, and storage.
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

- `/src/proxy.ts` — Middleware that redirects `/` → `/vi` and sets the `x-portfolio-locale` header.
- Locales: `vi` (default) and `en`. Defined in `/src/lib/locales.ts`.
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

## Key source map

| Path | Purpose |
|---|---|
| `/src/app/layout.tsx` | Root layout with Umami analytics, font, theme |
| `/src/proxy.ts` | Locale middleware |
| `/src/auth.ts` | NextAuth configuration & admin guard |
| `/src/server/env.ts` | Zod-validated environment variables |
| `/src/server/db/client.ts` | Drizzle + postgres.js client (singleton) |
| `/src/server/repositories/portfolio.ts` | Localized portfolio read queries |
| `/src/server/services/storage.ts` | S3 presigned URLs, bucket setup, inspection |
| `/src/server/services/contact-token.ts` | HMAC contact form token generation & verification |
| `/next.config.ts` | Security headers, standalone output |
