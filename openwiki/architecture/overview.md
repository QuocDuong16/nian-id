# Architecture Overview

## High-Level Architecture

nian.id is a **Next.js 16 App Router** application that serves a bilingual portfolio with an interactive 3D solar system. The architecture follows a server-first approach: all content reads happen on the server, the 3D scene is client-only via dynamic import, and admin mutations use Server Actions.

### Request Flow

```
Browser → Caddy (TLS) → Next.js (App Router)
                            │
                    ┌───────┴───────┐
                    │               │
              Public routes     Admin routes
              /[locale]/*       /admin/*
                    │               │
              Middleware (proxy.ts)
              - Locale detection   ├── /admin/login → GitHub OAuth
              - x-portfolio-locale │   /admin/(protected)/* → Server Components
              - / → /vi redirect   │       └── Server Actions (mutations)
                    │               │       └── requireAdmin() guard
              Server Components     │
              - DB reads (Drizzle)  │
              - Dynamic import       │
                of Babylon canvas   │
                    │               │
              Client Components      │
              - 3D Scene (Babylon)   │
              - Contact Panel        │
              - About Modal          │
```

### Source Map

```
src/
  proxy.ts              ← Next.js middleware (runs on every request)
  auth.ts               ← NextAuth config + requireAdmin()
  app/
    [locale]/           ← Public bilingual portfolio
      page.tsx          ← Home page (portfolio + 3D universe)
      work/[slug]/      ← Case study detail pages
    api/
      health/           ← Health check endpoint
      auth/[...nextauth]/ ← NextAuth API route
      contact/          ← Contact form submission
      admin/media/uploads/ ← Media upload management
    admin/
      login/            ← OAuth login page
      (protected)/      ← Admin pages (layout checks session)
        page.tsx        ← Dashboard
        profile/        ← Profile & About editor
        projects/       ← Project list, editor, creator
        capabilities/   ← Skills & technology editor
        socials/        ← Social links editor
        tracks/         ← Music tracks editor
        media/          ← Media library
        messages/       ← Contact inbox
      admin.css         ← Admin-specific styles
  features/
    portfolio/          ← Public portfolio components + types
    universe/           ← Babylon.js scene, ephemeris, audio, rotation
    contact/            ← Contact form UI
    admin/              ← Admin shell, forms, actions, filters, icons
  server/
    env.ts              ← Zod-validated env config (cached singleton)
    db/client.ts        ← Drizzle + postgres.js client
    repositories/       ← Server-only data access functions
    services/           ← Storage adapter, contact token service
```

## Routing

### Public Routes (`/[locale]/`)

The `[locale]` segment handles bilingual routing:

- **`/vi`** — Vietnamese (default)
- **`/en`** — English
- **`/`** — Redirects to `/vi` via middleware

The middleware (`src/proxy.ts`) sets an `x-portfolio-locale` header that Server Components read to fetch the correct locale content.

Key files:

- `/src/proxy.ts` — Middleware (locale detection, redirect)
- `/src/lib/locales.ts` — Locale constants

### Case Study Pages (`/[locale]/work/[slug]/`)

The project detail page at `/src/app/[locale]/work/[slug]/page.tsx` fetches a published project by slug and renders it with `react-markdown` and `remark-gfm`.

### Admin Routes (`/admin/`)

- `/admin/login` — GitHub OAuth login page
- `/admin/(protected)/*` — All protected pages share a layout that checks the session

The admin uses NextAuth **Server Actions** (not API routes) for data mutations. The `requireAdmin()` function in `/src/auth.ts` guards every action.

### API Routes

Only a few routes use the traditional API pattern:

- `/api/health` — DB health check
- `/api/auth/[...nextauth]` — NextAuth callbacks
- `/api/contact` — Contact form submission
- `/api/admin/media/uploads` — Media upload (presign + verify)

## Server vs Client Rendering

- **Portfolio page** — Server-rendered with `force-dynamic`. Metadata includes hreflang, canonical, JSON-LD Person schema.
- **3D Scene** — Babylon.js is dynamically imported with `ssr: false`. The canvas component (`BabylonCanvas`) mounts in a client effect.
- **Admin pages** — Server Components render the list state. Forms use `useActionState` with Server Actions.
- **Case studies** — Server-rendered Markdown via `react-markdown`.

## Data Flow

```
[PostgreSQL] ← Drizzle ORM → [Server Components]
                                   │
                             [Public API]
                             /api/contact (POST)
                             /api/admin/media (presign)
                             /api/health (GET)
                                   │
                             [Client Components]
                             3D Scene ← ephemeris samples (fetched server-side, serialized in payload)
                             Contact Panel ← contact token (created server-side)
```

Key detail: The portfolio payload is a single serializable object type (`PortfolioExperiencePayload`) that bundles all data for the public page — profile, about, projects, capabilities, social links, tracks, and ephemeris samples. This is the main data contract between server and client.

## Locale Handling

- 2 locales: `vi` (Vietnamese, default) and `en` (English)
- Content entities use a **translation table pattern**: a base table holds shared/locale-invariant columns, and a `*_translations` table holds locale-specific text with `(entity_id, locale)` as composite primary key
- The middleware detects locale from the URL path
- Server Components read the `x-portfolio-locale` header
- Public pages expose `hreflang` alternates and a locale switcher

## Key Design Decisions (from git history)

- **Next.js over Vite** — Chosen for server-rendered metadata, route API, OAuth, and server-side CMS without needing a separate backend
- **Bun** — Package manager, runtime for dev, build, test, and scripts
- **Drizzle over Prisma** — TypeScript schema, transparent SQL migrations, thin runtime; no generator/rengine needed for a small CMS
- **RustFS pinning** — Beta version pinned; app only uses S3 API so backend can be swapped
- **Static page for admin login** — The login page at `/admin/login` is a simple form with a Server Action; no JavaScript required for the initial render

## Important Abstractions

| Abstraction                  | Location                               | Purpose                                 |
| ---------------------------- | -------------------------------------- | --------------------------------------- |
| `env()`                      | `src/server/env.ts`                    | Validated, cached environment config    |
| `db`                         | `src/server/db/client.ts`              | Drizzle ORM instance with schema        |
| `requireAdmin()`             | `src/auth.ts`                          | Session guard for admin operations      |
| `runAdminAction()`           | `src/features/admin/action-state.ts`   | Wraps mutations with error handling     |
| `AdminActionState`           | `src/features/admin/action-state.ts`   | Form state type (success/error/message) |
| `PortfolioExperiencePayload` | `src/features/portfolio/types.ts`      | Server→client data contract             |
| Storage services             | `src/server/services/storage.ts`       | S3 adapter (presign, inspect, delete)   |
| Contact token                | `src/server/services/contact-token.ts` | Signed HMAC tokens for spam deterrence  |
