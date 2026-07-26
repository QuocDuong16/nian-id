---
type: Data Model
title: Database Schema & Data Model
description: PostgreSQL schema managed by Drizzle ORM — all tables, enums, relationships, and key migration details for nian.id.
---

# Data Model

PostgreSQL 18 schema managed entirely through [Drizzle ORM](https://orm.drizzle.team). The schema source of truth is `/src/db/schema/index.ts`. Migrations live in `/src/db/migrations/` and are generated with `drizzle-kit`.

## Entity-Relationship Diagram

```mermaid
erDiagram
    profiles ||--o{ profile_translations : "has translations"
    profiles ||--o{ about_pages : "has about page"
    about_pages ||--o{ about_translations : "has translations"
    about_pages ||--o{ about_stats : "has stats"
    capabilities ||--o{ capability_translations : "has translations"
    capabilities }o--o{ projects : "assigned via project_capabilities"
    projects ||--o{ project_translations : "has translations"
    projects ||--o{ project_sections : "has sections"
    projects ||--o{ project_planet_mappings : "maps to planet"
    projects ||--o{ contact_messages : "receives inquiries"
    project_sections ||--o{ project_section_translations : "has translations"
    media_assets ||--o{ media_asset_translations : "has translations"
    media_assets ||--o{ profiles : "avatar"
    media_assets ||--o{ project_sections : "section media"
    media_assets ||--o{ tracks : "audio source"
    tracks ||--o{ project_sections : "playlist"
    ephemeris_runs ||--o{ ephemeris_samples : "contains samples"
    contact_messages ||--|| contact_rate_limits : "rate-limited by client hash"
```

## Tables

### Core content

| Table | Purpose | Key fields |
|---|---|---|
| `profiles` | Single profile row (one row) | `email`, `location`, `timezone`, `accepting_work`, `avatar_asset_id` |
| `profile_translations` | Localized profile content (VI, EN) | `display_name`, `professional_title`, `hero_*`, `seo_*` |
| `about_pages` | About page (one row per profile) | `profile_id` (FK) |
| `about_translations` | Localized about content | `eyebrow`, `heading`, `lead`, `body_markdown`, `quote` |
| `about_stats` | Key-value stats for about section | `value`, `label_vi`, `label_en`, `sort_order` |

### Projects

| Table | Purpose | Key fields |
|---|---|---|
| `projects` | Project/case study | `slug`, `status` (draft/published/archived), `year`, `featured`, `sort_order` |
| `project_translations` | Localized project content | `title`, `short_summary`, `category`, `description`, `highlight`, `role`, `focus`, `status_label`, `orbit_label`, `seo_*` |
| `project_sections` | Ordered sections within a project | `kind` (text/media/gallery/quote/metrics/link), `sort_order`, `media_asset_id`, `settings` (JSONB) |
| `project_section_translations` | Localized section content | `heading`, `body_markdown`, `caption` |
| `project_planet_mappings` | Maps each project to a celestial body | `body_key` (unique) |
| `project_capabilities` | N:M join between projects and capabilities | `project_id`, `capability_id` |

### Skills & technologies

| Table | Purpose |
|---|---|
| `capabilities` | Skills/technologies with kind (skill, technology), slug, sort_order, published flag |
| `capability_translations` | Localized capability name and description |

### Media

| Table | Purpose | Key fields |
|---|---|---|
| `media_assets` | Uploaded file metadata | `object_key`, `bucket`, `mime_type`, `byte_size`, `checksum_sha256`, `width`, `height`, `duration_seconds`, `status` (pending/ready/deleted), `public_url` |
| `media_asset_translations` | Localized alt text and caption | `alt_text`, `caption` |

### Contact

| Table | Purpose |
|---|---|
| `contact_messages` | Submitted messages with locale, name, email, spam_score, client_hash, status (new/read/replied/archived/spam) |
| `contact_rate_limits` | Bucketed rate limiting by client hash, window, and count |

### Universe / Ephemeris

| Table | Purpose |
|---|---|
| `ephemeris_runs` | Sync job runs with status (running/succeeded/failed), window, checksum |
| `ephemeris_samples` | Per-body position/velocity samples (hourly, 15-day window) |
| `tracks` | Audio tracks — procedural (JSONB recipe) or media (S3 URL) |

### Social

| Table | Purpose |
|---|---|
| `social_links` | Published social links with platform, url, icon_key, sort_order |

## Enums

| Enum | Values |
|---|---|
| `locale` | `vi`, `en` |
| `publication_status` | `draft`, `published`, `archived` |
| `capability_kind` | `skill`, `technology` |
| `project_section_kind` | `text`, `media`, `gallery`, `quote`, `metrics`, `link` |
| `track_source` | `procedural`, `media` |
| `media_status` | `pending`, `ready`, `deleted` |
| `contact_status` | `new`, `read`, `replied`, `archived`, `spam` |
| `ephemeris_run_status` | `running`, `succeeded`, `failed` |
| `celestial_body_key` | `sun`, `mercury`, `venus`, `earth`, `moon`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`, `ceres`, `pluto`, `solar-system-marker` |

## Seed data

`/src/db/seed.ts` populates demo content using fixed UUIDs:

- Profile, translations (VI + EN)
- About page, translations, stats
- 6 skills/technologies
- 6 demo projects mapped to planets (sun, earth, mars, jupiter, saturn, venus)
- 6 procedural audio tracks
- Social links

The seed is idempotent (`onConflictDoNothing` / `onConflictDoUpdate`).

## Migration workflow

```bash
bun run db:generate   # drizzle-kit generate (compare schema → migration)
bun run db:migrate    # Execute pending migrations
```

## Public query pattern

Reads use localized repository functions in `/src/server/repositories/portfolio.ts`:

- `getPortfolio(locale)` — returns all public data for the portfolio experience
- `getPublishedProject(locale, slug)` — returns a single published case study
- All queries join translation tables by locale, filter by published status, and return typed DTOs from `/src/features/portfolio/types.ts`
