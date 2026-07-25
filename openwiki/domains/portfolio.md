# Public Portfolio & 3D Universe

## Overview

The public-facing portfolio is a single-page experience at `/[locale]/` that combines:

1. **Bilingual hero/intro** — Profile data rendered from PostgreSQL
2. **Interactive 3D Solar System** — Babylon.js scene that serves as visual navigation
3. **Project case studies** — Mapped to celestial bodies, accessible at `/[locale]/work/[slug]/`
4. **About modal** — Lazy-loaded biography with stats
5. **Contact panel** — Chat-style contact form (see [Contact System](contact.md))
6. **Music player** — Background music (procedural or media tracks)

## Key Files

| File                                              | Purpose                                               |
| ------------------------------------------------- | ----------------------------------------------------- |
| `src/app/[locale]/page.tsx`                       | Portfolio page (server component)                     |
| `src/features/portfolio/portfolio-experience.tsx` | Main client component — orchestrates scene, UI, audio |
| `src/features/portfolio/about-modal.tsx`          | Lazy-loaded about dialog                              |
| `src/features/portfolio/types.ts`                 | `PortfolioExperiencePayload` and related types        |
| `src/app/[locale]/work/[slug]/page.tsx`           | Case study detail page                                |
| `src/server/repositories/portfolio.ts`            | Server-side data access                               |

## Data Contract

The server→client data contract is the `PortfolioExperiencePayload` type defined in `src/features/portfolio/types.ts`. It bundles:

- `locale`, `generatedAt`
- `profile` (with translations)
- `about` (with translations and stats)
- `projects` (published, with translations, tags, sections)
- `capabilities` (skills and technologies, with translations)
- `socialLinks`
- `tracks` (published)
- `ephemeris` (latest ephemeris samples per celestial body)

The repository function `getPortfolio()` in `src/server/repositories/portfolio.ts` assembles this payload with multiple DB queries joined in TypeScript.

## 3D Universe

See the [Universe page](universe.md) for full details. Key integration points in the portfolio:

- The `portfolio-experience.tsx` component creates a `UniverseController` via `createUniverse()` and manages state (selected body, UI toggles, camera mode)
- Projects mapped to planets (`project_planet_mappings`) let users click a planet to see the associated project
- The scene is a full `@babylonjs/core` scene (no GUI), dynamically imported to avoid SSR issues

### Weighted Body UI

When a user interacts with a celestial body in the 3D scene:

1. The `selectedBody` state updates
2. The associated `projectByBody` map finds the matching project
3. A popover appears with project summary and link to case study
4. The camera smoothly focuses on the selected body

## Case Study Pages

`/[locale]/work/[slug]/` renders a full project case study:

- Hero section with category, title, description, skill tags
- Facts section (role, year, focus, status)
- Highlight quote
- Dynamic sections rendered by kind: text, media, gallery, quote, metrics, link
- Locale switcher within the case study (VI/EN toggle)
- Back link to the portfolio

The case study uses `react-markdown` with `remark-gfm` for Markdown content in text sections. Raw HTML rendering is disabled.

Music continues playing seamlessly when navigating to case studies (client-side navigation preserves the audio context).

## SEO & Metadata

- Each page generates dynamic `generateMetadata` with hreflang alternates
- Canonical URLs, OpenGraph tags, JSON-LD Person/organization schema
- Sitemap at `/sitemap.xml` includes all locale variants
- Robots.txt is configured
- Security headers are set via Next.js config (`X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, etc.)

## Important Considerations for Changes

- **The portfolio payload is the critical data contract** — any change to what the server sends must be reflected in `PortfolioExperiencePayload` and all consuming components
- **`force-dynamic` is set** on both pages — no ISR caching, data is always fresh
- **Client-side data comes from the server payload** — the Babylon scene receives ephemeris samples as part of the payload, not from a separate fetch
- **Dynamic imports** — `AboutModal`, `ContactPanel`, and `BabylonCanvas` are all dynamically imported with `ssr: false`. Adding new client-heavy components should follow the same pattern.
