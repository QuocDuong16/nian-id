# nian.id — OpenWiki Quickstart

**nian.id** is a bilingual (Vietnamese/English) portfolio website with an interactive 3D solar system visualization, a full-featured CMS admin panel, a secure contact system, and PostgreSQL-based content management. It is built by Nian as a spatial portfolio of digital products, systems, and experiences.

## Stack

| Layer                         | Technology                                                                   |
| ----------------------------- | ---------------------------------------------------------------------------- |
| **Framework**                 | Next.js 16 + React 19 (`output: "standalone"`)                               |
| **Runtime / Package Manager** | Bun 1.3.14                                                                   |
| **Database**                  | PostgreSQL 18 + Drizzle ORM 0.45                                             |
| **3D Engine**                 | Babylon.js 9.18 (client-only, dynamic import)                                |
| **Auth**                      | NextAuth 5 with GitHub OAuth + numeric GitHub ID allowlist                   |
| **Storage**                   | S3-compatible (RustFS 1.0.0-beta.2 in production, any S3 provider supported) |
| **Validation**                | Zod 4                                                                        |
| **Analytics**                 | Umami 3 (self-hosted)                                                        |
| **Reverse Proxy**             | Caddy 2.10 (auto TLS, separate domains for app/media/analytics)              |
| **Infrastructure**            | Docker Compose (dev + prod profiles)                                         |
| **Testing**                   | Playwright (E2E), Bun test runner (unit)                                     |
| **CI/Quality**                | Prettier, ESLint, TypeScript strict, `bun run check`                         |

## Repository Structure

```
/
  src/
    app/                     Next.js App Router routes
      [locale]/              Bilingual portfolio pages (vi/en)
      admin/                 CMS (login + protected routes)
      api/                   API routes (health, contact, media uploads, auth)
    auth.ts                  NextAuth configuration + requireAdmin() helper
    components/              Shared UI components (e.g. Icon)
    db/
      schema/index.ts        Drizzle source of truth (all tables, enums, relations)
      migrations/            Versioned SQL migrations (Drizzle Kit)
      migrate.ts             Migration runner
      seed.ts                Demo content seeder
    features/
      admin/                 CMS shell, form components, action state, filters, icons
      contact/               Contact panel UI (client component)
      portfolio/             Public portfolio experience + types
      universe/              Babylon scene, ephemeris parser, audio controller, orbital math
    lib/
      locales.ts             Locale constants (vi, en)
    server/
      db/client.ts           Drizzle + postgres.js client (global singleton)
      env.ts                 Zod-validated environment config
      repositories/          Portfolio data access (DB reads)
      services/              Storage adapter (S3), contact token service
    proxy.ts                 Next.js middleware (locale detection, redirects)
    types/                   next-auth.d.ts (type augmentation)
  scripts/
    sync-ephemeris.ts        Fetch JPL Horizons data and store in DB
    backup.ts                Database backup script
  infra/
    compose.dev.yml          Dev Docker Compose (postgres, storage, optional app)
    compose.prod.yml         Production Docker Compose (all services)
    caddy/Caddyfile          Reverse proxy config
    postgres/init/           DB init scripts (Umami user setup)
    Makefile                 Docker management commands
    .env.production.example  Production env template
  e2e/
    portfolio.spec.ts        Playwright acceptance tests
  Dockerfile                 Multi-stage build (development, builder, operations, production)
```

## Quick Start (Local Development)

### Prerequisites

- **Bun 1.3.14+** — install via `curl -fsSL https://bun.sh/install | bash`
- **Docker Compose** — for PostgreSQL and S3 storage

### Setup

```bash
# 1. Clone and enter the repo
git clone <repo-url> nian-id && cd nian-id

# 2. Create environment file
cp .env.example .env

# 3. Start infrastructure
docker compose -f infra/compose.dev.yml up -d postgres storage

# 4. Install dependencies
bun install --frozen-lockfile

# 5. Run database migrations
bun run db:migrate

# 6. Seed demo content (bilingual Vietnamese/English demo data)
bun run db:seed

# 7. Sync ephemeris data from JPL Horizons (optional but recommended)
bun run ephemeris:sync

# 8. Start dev server
bun run dev
```

Open **http://localhost:3000** — you'll be redirected to `/vi`.

### Admin Panel Setup

1. Create a GitHub OAuth App at https://github.com/settings/developers
   - Homepage URL: `http://localhost:3000`
   - Callback URL: `http://localhost:3000/api/auth/callback/github`
2. Set these in `.env`:
   ```
   AUTH_GITHUB_ID=<your-oauth-app-id>
   AUTH_GITHUB_SECRET=<your-oauth-app-secret>
   ADMIN_GITHUB_IDS=<comma-separated-numeric-github-user-ids>
   ```
3. Visit `http://localhost:3000/admin` and sign in with GitHub.

## Key Concepts

- **Bilingual by design** — Every content entity has translations in `vi` and `en`. Locale is detected via middleware and set as an `x-portfolio-locale` header.
- **3D Universe as navigation** — The Babylon.js scene renders an interactive solar system. Projects are mapped to celestial bodies. Orbital positions use real JPL Horizons ephemeris data.
- **Admin is a Server Action app** — All CMS mutations are Next.js Server Actions wrapped with `requireAdmin()` session check.
- **S3 storage abstraction** — The storage adapter (`src/server/services/storage.ts`) uses AWS SDK v3 S3. Production uses RustFS; external S3 providers work with the same interface.
- **Ephemeris pipeline** — Server-side script calls JPL Horizons API every 15 days, stores hourly position/velocity vectors. Client interpolates using cubic Hermite for smooth real-time rendering.
- **Contact anti-spam** — Signed dwell tokens, same-origin check, honeypot field, rate limiting (5/15min, 20/day), HMAC-hashed client identity.

## Documentation Sections

- [Architecture Overview](architecture/overview.md) — Routing, SSR vs client, data flow, locale handling, project structure
- [Data Model](architecture/data-model.md) — All PostgreSQL tables, enums, relationships, and the Drizzle schema
- [Public Portfolio & Universe](domains/portfolio.md) — Portfolio pages, case studies, 3D scene, ephemeris, audio
- [Admin CMS](domains/admin-cms.md) — Auth, Server Actions, form components, media uploader, navigation
- [Contact System](domains/contact.md) — Contact form, spam protection, rate limiting, token verification
- [Deployment & Operations](operations/deployment.md) — Docker Compose, production setup, environment variables, Caddy, backups
- [Scripts & Maintenance](operations/scripts.md) — Ephemeris sync, backup, and scheduled tasks
- [Testing Guide](testing.md) — Unit tests, E2E tests, quality gates
- [Agent Guide](agent-guide.md) — Guidance for AI agents working with this codebase
