---
type: Domain
title: Portfolio Domain
description: Public bilingual portfolio pages — home and case studies, data fetching, rendering pipeline, and SEO.
---

# Portfolio

The public-facing bilingual portfolio is served at `/[locale]` and `/[locale]/work/[slug]`. Both pages are `force-dynamic` and render server-side.

## Pages

| Route | Component | Purpose |
|---|---|---|
| `/[locale]` | `PortfolioPage` (`/src/app/[locale]/page.tsx`) | Portfolio home: hero, 3D scene, project list, about, contact |
| `/[locale]/work/[slug]` | `CaseStudyPage` (`/src/app/[locale]/work/[slug]/page.tsx`) | Individual project deep-dive with Markdown sections |

## Data flow

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Next.js SSR
    participant DB as PostgreSQL
    participant S as S3 Storage

    B->>N: GET /vi or /en
    N->>DB: getPortfolio(locale)
    DB-->>N: Profile, projects, about, tracks, social, ephemeris
    N->>N: Generate JSON-LD structured data
    N->>N: Render React tree
    N-->>B: HTML + client scripts

    Note over B,N: Babylon.js + Audio client-side only

    B->>N: GET /vi/work/slug
    N->>DB: getPublishedProject(locale, slug)
    DB-->>N: Project with translated sections
    N-->>B: HTML with case study body (react-markdown + remark-gfm)
```

## Repository functions

Both pages rely on `/src/server/repositories/portfolio.ts`:

- **`getPortfolio(locale)`** — Fetches profile, projects (published + featured order), about (with stats), tracks, social links, and ephemeris samples. Cached with React `cache()`.
- **`getPublishedProject(locale, slug)`** — Fetches a single published project with its translated sections and capability tags.

## Public types

Defined in `/src/features/portfolio/types.ts`:

| Type | Description |
|---|---|
| `PortfolioExperiencePayload` | Complete payload for the portfolio page |
| `PublicProfile` | Profile display data (VI/EN) |
| `PublicAbout` | About section with stats |
| `PublicProject` | Project with sections, tags, planet mapping |
| `PublicTrack` | Audio track (procedural or media) |
| `PublicSocialLink` | Social link |
| `PublicEphemerisSample` | Ephemeris data point for the scene |

## Client experience

The portfolio page renders the `PortfolioExperience` component (`/src/features/portfolio/portfolio-experience.tsx`), which orchestrates:

- **Babylon Canvas** — 3D interactive Solar System (dynamic import)
- **Audio Controller** — Procedural/music playback (Web Audio API)
- **About Modal** — About content with stats
- **Contact Panel** — Honest contact form (see [Contact](/openwiki/domains/contact.md))
- **Locale Switch** — `LocaleSwitchLink` (`/src/features/portfolio/locale-switch-link.tsx`) persists the visitor's choice via cookie + localStorage so the server-side detection never overrides it
- **Case Study Progress** — `CaseStudyProgress` (`/src/features/portfolio/case-study-progress.tsx`) renders a thin scroll progress bar on case study pages
- **Time Machine** — Timeline scrubber in the portfolio UI controls the universe scene's simulated time (play/pause, speed 1 min/s–1 week/s); falls back to Keplerian positions outside the ephemeris sample window

## SEO

- **Sitemap**: `/src/app/sitemap.ts` — dynamically lists all locale + project URLs
- **Robots**: `/src/app/robots.ts` — disallows `/admin` and `/api/`
- **Open Graph**: `/src/app/opengraph-image.tsx` — dynamic OG image
- **JSON-LD**: `Person` schema embedded on portfolio home
- **Alternates**: Canonical + hreflang links for VI/EN on every page
- **Security headers**: Set in `/next.config.ts` (HSTS, XFO, COOP, Referrer-Policy, Permissions-Policy)
