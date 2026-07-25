# Data Model

The database is **PostgreSQL 18** accessed through **Drizzle ORM**. The schema is defined in a single file at `src/db/schema/index.ts`. Migrations are in `src/db/migrations/` (generated via `drizzle-kit generate`).

## Design Patterns

### Translation Pattern

All locale-specific content uses a **base + translations** pattern:

- Base table: `entity` — shared fields (id, timestamps, status flags, numeric data)
- Translation table: `entity_translations` — locale-specific text with `(entity_id, locale)` as composite primary key

This applies to: `profiles`, `about_pages`, `capabilities`, `projects`, `project_sections`, and `media_assets`.

### Enum Pattern

PostgreSQL enums are defined with Drizzle's `pgEnum` and exported as TypeScript types:

| Enum                   | Values                                                                                                                                |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `locale`               | `vi`, `en`                                                                                                                            |
| `publication_status`   | `draft`, `published`, `archived`                                                                                                      |
| `capability_kind`      | `skill`, `technology`                                                                                                                 |
| `project_section_kind` | `text`, `media`, `gallery`, `quote`, `metrics`, `link`                                                                                |
| `track_source`         | `procedural`, `media`                                                                                                                 |
| `media_status`         | `pending`, `ready`, `deleted`                                                                                                         |
| `contact_status`       | `new`, `read`, `replied`, `archived`, `spam`                                                                                          |
| `ephemeris_run_status` | `running`, `succeeded`, `failed`                                                                                                      |
| `celestial_body_key`   | `sun`, `mercury`, `venus`, `earth`, `moon`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`, `ceres`, `pluto`, `solar-system-marker` |

## Tables

### Profile & About

```
profiles
  id (uuid PK, defaultRandom)
  email, location, timezone
  avatar_asset_id → media_assets.id
  accepting_work (boolean)
  created_at, updated_at

profile_translations
  profile_id → profiles.id (PK)
  locale (PK)
  display_name, professional_title, availability_label
  hero_eyebrow, hero_title, hero_accent, hero_intro
  seo_title, seo_description

about_pages
  id (uuid PK)
  profile_id → profiles.id

about_translations
  about_page_id → about_pages.id (PK)
  locale (PK)
  eyebrow, heading, lead, body_markdown, quote

about_stats
  id (uuid PK)
  about_page_id → about_pages.id
  value, label_vi, label_en, sort_order
```

_Note: `about_stats` uses dual-language columns instead of a translation table because stats are simple labels._

### Capabilities (Skills & Technologies)

```
capabilities
  id (uuid PK)
  slug (unique)
  kind (skill | technology)
  sort_order, published
  created_at, updated_at

capability_translations
  capability_id → capabilities.id (PK)
  locale (PK)
  name, description
```

### Projects

```
projects
  id (uuid PK)
  slug (unique)
  status (draft | published | archived)
  year, sort_order, featured
  hero_asset_id → media_assets.id
  live_url, repository_url
  published_at
  created_at, updated_at

project_translations
  project_id → projects.id (PK)
  locale (PK)
  title, short_summary, category, description, highlight
  role, focus, status_label, orbit_label
  seo_title, seo_description

project_sections
  id (uuid PK)
  project_id → projects.id
  kind (text | media | gallery | quote | metrics | link)
  sort_order
  media_asset_id → media_assets.id
  settings (jsonb)
  created_at, updated_at

project_section_translations
  section_id → project_sections.id (PK)
  locale (PK)
  heading, body_markdown, caption

project_capabilities              (M2M join)
  project_id → projects.id (PK)
  capability_id → capabilities.id (PK)

project_planet_mappings            (1:1 project → body)
  project_id → projects.id (PK)
  body_key (celestial_body_key, unique)
  sort_order
```

### Social Links

```
social_links
  id (uuid PK)
  platform, label, url, icon_key
  sort_order, published
  created_at, updated_at
```

_Not translated — shared across locales._

### Music Tracks

```
tracks
  id (uuid PK)
  slug (unique)
  title, artist
  source_type (procedural | media)
  duration_seconds, hue
  recipe (jsonb — ProceduralTrackRecipe)
  media_asset_id → media_assets.id
  sort_order, published
  created_at, updated_at
```

The `recipe` JSONB column stores oscillator configuration for procedurally generated audio:

```typescript
type ProceduralTrackRecipe = {
  frequencies: number[];
  oscillatorTypes: ("sine" | "triangle")[];
  detuneCents: number[];
  lowpassHz: number;
  lfoHz: number;
  lfoDepth: number;
};
```

### Media Assets

```
media_assets
  id (uuid PK)
  object_key (unique), bucket
  original_name, mime_type, byte_size
  checksum_sha256
  width, height, duration_seconds
  status (pending | ready | deleted)
  public_url
  created_at, updated_at

media_asset_translations
  media_asset_id → media_assets.id (PK)
  locale (PK)
  alt_text, caption
```

### Contact

```
contact_messages
  id (uuid PK)
  locale, name, email, message
  project_id → projects.id
  status (new | read | replied | archived | spam)
  spam_score, client_hash (HMAC)
  source_path
  read_at, replied_at, archived_at
  created_at

contact_rate_limits
  client_hash (PK)
  window_minutes (PK)
  window_start (PK)
  count, expires_at
```

### Ephemeris (JPL Horizons Data)

```
ephemeris_runs
  id (uuid PK)
  provider, status (running | succeeded | failed)
  window_start, window_end
  query_metadata (jsonb)
  response_checksum, error
  started_at, finished_at

ephemeris_samples
  run_id → ephemeris_runs.id (PK)
  body_key (PK)
  epoch_utc (PK)
  julian_day_tdb
  x_au, y_au, z_au
  vx_au_per_day, vy_au_per_day, vz_au_per_day
```

Each sample is a position/velocity vector for a celestial body at a specific epoch, fetched from JPL Horizons API and parsed from CSV response.

## Mermaid ERD (Simplified)

```mermaid
erDiagram
    profiles ||--o{ profile_translations : translates
    profiles ||--|| about_pages : has
    about_pages ||--o{ about_translations : translates
    about_pages ||--o{ about_stats : has
    capabilities ||--o{ capability_translations : translates
    projects ||--o{ project_translations : translates
    projects ||--o{ project_sections : contains
    project_sections ||--o{ project_section_translations : translates
    projects ||--o{ project_capabilities : tagged
    capabilities ||--o{ project_capabilities : tagged
    projects ||--|| project_planet_mappings : maps
    media_assets ||--o{ media_asset_translations : translates
    projects }o--|| media_assets : hero
    project_sections }o--|| media_assets : media
    tracks }o--|| media_assets : audio
    projects ||--o{ contact_messages : references
    ephemeris_runs ||--o{ ephemeris_samples : contains
```

## Key Design Decisions

- **UUID primary keys** with `defaultRandom()` — safe for distributed inserts, no sequential IDs exposed
- **`onDelete: "cascade"`** for translation and child tables — deleting a project removes all its translations, sections, and planet mapping
- **`onDelete: "set null"`** for media references — deleting an asset doesn't cascade-delete the parent entity
- **Composite primary keys** for translation and join tables — natural keys that prevent duplicates
- **JSONB for flexible data** — `project_sections.settings` stores section-specific configuration, `tracks.recipe` stores procedural audio parameters
- **HMAC hashing for client data** — IP addresses are never stored raw; only HMAC-SHA256 hashes are kept (`client_hash`)
- **Check sha256 optional** — `media_assets.checksum_sha256` is nullable; it can be computed server-side but isn't required on upload

## Schema Source

The authoritative schema is defined in `/src/db/schema/index.ts` (Drizzle ORM schema DSL). Migrations are at `/src/db/migrations/`. The configuration for Drizzle Kit is in `/drizzle.config.ts`.
