# Agent Guide

This page provides guidance for AI agents working with this codebase. It captures patterns, conventions, and areas of caution that may not be obvious from reading individual files.

## Where to Start

| Task                            | Starting Point                                                                                       |
| ------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Understand the data model       | `src/db/schema/index.ts` — all tables, enums, and types in one file                                  |
| Add a new DB migration          | Run `bun run db:generate` after changing the schema file                                             |
| Add a new admin page            | Follow the pattern in `src/app/admin/(protected)/projects/page.tsx`                                  |
| Add a new Server Action         | Add to `src/app/admin/(protected)/actions.ts` using `runAdminAction()`                               |
| Change the portfolio payload    | Update `PortfolioExperiencePayload` in `src/features/portfolio/types.ts` and the repository function |
| Add a new celestial body        | Update `bodies.ts`, `horizons.ts` targets, and the `celestial_body_key` enum                         |
| Change how the 3D scene renders | Work through the `UniverseController` interface in `create-universe.ts`                              |
| Add a new environment variable  | Add to the Zod schema in `src/server/env.ts`                                                         |
| Add a new API route             | Create a `route.ts` in the appropriate `src/app/api/` directory                                      |

## Important Conventions

### Imports

- Use `@/` path alias (e.g., `@/db/schema`, `@/server/env`)
- Babylon.js must use deep imports from `@babylonjs/core/` (tree-shakeable) — never import from `@babylonjs/core` directly
- Dynamic imports with `ssr: false` for any client-only library (Babylon.js, audio-heavy modules)

### Server vs Client

- Server Components are the default. Only add `"use client"` when you need browser APIs, event handlers, or React hooks.
- Data fetching happens in Server Components, then passes serializable payloads to client components.
- Server Actions are `"use server"` functions in the actions file or defined inline with `"use server"` inside Server Components.

### Locale Handling

- Always use the `isLocale()` guard before processing locale data
- The middleware sets `x-portfolio-locale` header — prefer this over parsing URL params in components
- Translation tables use `(entity_id, locale)` as composite key
- Revalidate both `/vi` and `/en` after CMS mutations

### Error Handling

- Admin actions: always use `runAdminAction()` wrapper
- Database errors: catch unique constraint violations and map to user-friendly messages
- Client errors: use Zod validation with field-level error reporting
- `requireAdmin()` must be called at the top of every protected Server Action

### Type Safety

- The schema file exports inferred types: `typeof projects.$inferSelect`, etc.
- Enums are defined as `pgEnum` and their values exported as TypeScript union types
- The env schema uses Zod preprocess transforms (e.g., `blankToUndefined`, credential fallback)

## Patterns to Follow

### Adding a New Entity

1. Add table definition to `src/db/schema/index.ts`
2. Run `bun run db:generate` to create migration
3. Add CRUD Server Actions to the admin actions file
4. Create admin list/edit pages following existing patterns
5. If public-facing, add to the repository layer portfolio query
6. Add translations table if content is locale-specific

### Adding a New Admin Section

1. Add navigation entry in `src/features/admin/navigation-model.ts`
2. Create the page in `src/app/admin/(protected)/<section>/page.tsx`
3. The protected layout handles auth automatically
4. Use the existing `PageHeader`, `ListFilters`, `AdminLinkButton`, `EmptyState` components
5. Add Server Actions to the shared actions file (or a separate one if the section is complex)

### Adding Environment Variables

1. Add to the Zod schema in `src/server/env.ts`
2. Add to `.env.example` and `infra/.env.production.example`
3. Add to the env table in this wiki's deployment page

## Key Files Reference

### Critical Abstractions

| File                                             | Why It Matters                                                                  |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| `src/server/env.ts`                              | All env vars validated here — if you add a new one, this is where it goes       |
| `src/auth.ts`                                    | `requireAdmin()` is the security gate for all admin operations                  |
| `src/features/admin/action-state.ts`             | `runAdminAction()` is the standard mutation wrapper — consistent error handling |
| `src/features/portfolio/types.ts`                | `PortfolioExperiencePayload` is the server→client data contract                 |
| `src/features/universe/scene/create-universe.ts` | `UniverseController` is the public API for the 3D scene                         |

### Schema Files

| File                     | Purpose                                        |
| ------------------------ | ---------------------------------------------- |
| `src/db/schema/index.ts` | All tables, enums, and TypeScript type exports |
| `drizzle.config.ts`      | Drizzle Kit configuration for migrations       |

### Infrastructure Files

| File                            | Purpose                         |
| ------------------------------- | ------------------------------- |
| `Dockerfile`                    | Multi-stage build (5 stages)    |
| `infra/compose.prod.yml`        | Production service definitions  |
| `infra/compose.dev.yml`         | Development service definitions |
| `infra/caddy/Caddyfile`         | Reverse proxy configuration     |
| `infra/.env.production.example` | Production env template         |

## Common Pitfalls

1. **Missing `requireAdmin()`** — Every Server Action must call `requireAdmin()`. Forgetting this is a security issue.
2. **Missing revalidation** — After CMS mutations, call `revalidatePath()` for BOTH `/vi` and `/en`, plus `/sitemap.xml`.
3. **SSR-importing Babylon.js** — Always use dynamic import with `ssr: false`. Adding a static import will break the build.
4. **Hardcoded locale strings** — Use the translation system. Never hardcode display text for both languages.
5. **Skipping Zod schema updates** — When adding env vars, update the env schema. The app will crash at startup with a clear error if validation fails.
6. **Incorrect ephemeris parsing** — The JPL Horizons CSV format uses `$$SOE`/`$$EOE` markers. If the API format changes, update the parser.
7. **Presigned URL content-length** — The `content-length` is intentionally not in the presigned URL signature because reverse proxies may alter transfer encoding. Size verification happens via HEAD after upload.
