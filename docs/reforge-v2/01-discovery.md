# Phase A — Repository and product discovery

## Repository facts

| Item                                  | Value                                                                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository                            | `/home/niand/Workspace/nian-id`                                                                                                                                                                                                                           |
| Authoritative remote                  | `origin` — `ssh://git@git.niand.io.vn/coyote/nian-id.git` (secondary mirror: `github`)                                                                                                                                                                    |
| Base branch                           | `main`                                                                                                                                                                                                                                                    |
| Base HEAD                             | `887cc845807f2c2f296a6c33da520b930c561355`                                                                                                                                                                                                                |
| Feature branch                        | `reforge-v2/night-atlas`                                                                                                                                                                                                                                  |
| Stack                                 | Next.js 16.4.3 (App Router), React 19.3, TypeScript 7 native, Bun 1.4.4, PostgreSQL 18 + Drizzle 0.45, NextAuth v5 + GitHub OAuth, S3-compatible RustFS, Babylon.js 9.33                                                                                  |
| Test runners                          | `bun test src` (unit), Playwright 1.64 (Chromium + Pixel 7)                                                                                                                                                                                               |
| Local environment used for this audit | Dedicated Postgres 18.6 container on `127.0.0.1:55432` (the project's compose `5432` port is occupied by an unrelated app), migrated and seeded; Next dev server on `127.0.0.1:3100`; real database, no API mocking; WebGL available in headless Chromium |

## Product truth

Nian ID is a bilingual (vi/en) personal portfolio. Its differentiator is that projects live on planets in a
live solar system whose positions come from JPL Horizons data, with a presentation scale and a simulated
time machine. The product must let a first-time visitor understand who Nian is, open a project, and start a
conversation. The admin CMS is the owner's working surface. Seeded project/about copy is demo content, not
verified claims (`PRODUCT.md`).

## Users and roles

| Actor                             | Goal                                             | Entry point                                 | Data read/write                                                                                | Business invariants                                                                                                        |
| --------------------------------- | ------------------------------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Prospective client / collaborator | Judge capability and taste; start a conversation | Shared link → `/` or `/{locale}`            | Read profile, projects, about, ephemeris; write contact message                                | Contact must never report success unless persisted; project content must remain readable when WebGL fails                  |
| Recruiter / hiring manager        | Understand role, skills, availability            | `/` / `/{locale}`                           | Read profile, projects                                                                         | Availability and identity must be legible without learning the interface                                                   |
| Design / developer peer           | Explore interaction and case studies             | `/` / `/{locale}` → `/{locale}/work/{slug}` | Read all public content                                                                        | Case-study Markdown must never render raw HTML; approximate ephemeris and presentation scale must be labelled              |
| Admin (GitHub allowlist)          | Publish bilingual content, media, tracks         | `/admin/login` → `/admin`                   | Write projects, sections, capabilities, profile, socials, tracks, media; mutate message status | Every action/API re-checks `requireAdmin()`; upload protocol is reserve → upload → verify → ready; deletions are confirmed |

There is no tenancy or family boundary in this repository.

## Route inventory

| Route                                                    | Surface         | Rendering                    | Current behaviour                                                                                                                                               |
| -------------------------------------------------------- | --------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                                      | Locale resolver | server redirect              | Manual locale cookie → `Accept-Language` → `vi` fallback (`src/proxy.ts`)                                                                                       |
| `/{locale}`                                              | Public home     | dynamic, client orchestrator | Fixed full-viewport Babylon scene; glass topbar, left project sidebar, hero, right info panel, bottom music console, timeline sheet, about modal, contact sheet |
| `/{locale}/work/{slug}`                                  | Case study      | dynamic, server-rendered     | Dark reading column, fact grid, highlight quote, Markdown sections, reading progress                                                                            |
| `/admin/login`                                           | Admin auth      | server                       | GitHub OAuth; allowlist failure and unconfigured OAuth states                                                                                                   |
| `/admin`                                                 | Dashboard       | server, protected            | Counts of projects/drafts/new messages/ready media; quick actions; publishing flow                                                                              |
| `/admin/projects`                                        | Project list    | server, protected            | Search + status filter, list rows, preview/edit, empty states                                                                                                   |
| `/admin/projects/new`                                    | Create project  | server, protected            | In-page nav + core/locale/SEO sections + sticky save                                                                                                            |
| `/admin/projects/[id]`                                   | Edit project    | server, protected            | Same sections + capabilities + case-study sections + danger zone                                                                                                |
| `/admin/media`                                           | Media library   | server, protected            | Presigned uploader, filters, grid, copy URL, delete                                                                                                             |
| `/admin/messages`                                        | Contact inbox   | server, protected            | Filter, search, pagination, reply by mail, status mutation                                                                                                      |
| `/admin/profile`, `/profile` translations                | Profile editor  | server, protected            | Bilingual profile + about content                                                                                                                               |
| `/admin/socials`, `/admin/tracks`, `/admin/capabilities` | Content editors | server, protected            | CRUD for social links, procedural/media tracks, capability taxonomy                                                                                             |
| `/api/contact`                                           | Contact write   | route handler                | Origin check, Zod validation, signed dwell token, short+daily rate limits, spam score, idempotent DB insert, deferred Telegram                                  |
| `/api/admin/media/uploads`                               | Upload protocol | route handler                | Admin check, presign/verify/ready state machine                                                                                                                 |
| `/api/health`, `/metrics`                                | Ops             | route handler                | Health and Prometheus metrics (private network in production)                                                                                                   |
| `/sitemap.xml`, `/robots.txt`, `/opengraph-image`        | SEO             | generated                    | Locale alternates and social image                                                                                                                              |

## Workflow inventory

`Actor | Goal | Entry | Current flow | Friction | Data | Invariants | Proposed | Acceptance criteria | Risk`

1. **Visitor → understand the offer → select a project.**
   Entry `/vi`. Flow: scene loads behind a full-screen loader → hero + sidebar → click project or planet → glass info panel →
   case study. Friction: mobile hides the project list in a drawer; hero text sits on the sun; the fixed stage leaves no
   reading path on short viewports; 10–12px uppercase labels carry most of the metadata. Data: profile, projects,
   ephemeris. Invariants: selected project must match the displayed dossier; unmapped body must not show a stale dossier;
   scene status must be labelled live/approximate. Proposed: split stage with a solid left margin (identity, hero,
   ledger) and a live plate; mobile becomes a scrollable page so the work is visible without a menu. Acceptance: at
   1440/1024/768/390 the h1, primary action, and at least one project row are visible; selecting a row shows its dossier;
   no horizontal overflow. Risk: high (first impression + main navigation).
2. **Visitor → read a case study.**
   Entry `/{locale}/work/{slug}`. Flow: back link, title, tags, 4 facts, highlight, Markdown sections. Friction: no
   project-specific contact, no previous/next project, no section index; the dark page is visually disconnected from the
   home. Data: one published project with sections. Invariants: only published projects resolve; Markdown never renders
   HTML; media alt/caption preserved. Proposed: editorial dossier with a sticky fact column, section index, pull quote,
   prev/next, contact CTA prefilled with the project. Acceptance: all facts and sections render; contact opens from the
   page; keyboard order is linear. Risk: medium.
3. **Visitor → send a message.**
   Entry contact button. Flow: sheet with name/email/message/honeypot → POST → success/error. Friction: no focus trap or
   Escape close; background remains interactive; success/error is not announced. Data: contact message + rate limit.
   Invariants: never show success on non-2xx; do not clear input on error; disable duplicate submit; preserve project
   prefill; same-origin + signed token. Proposed: accessible dialog sheet with focus trap, restore focus, `aria-live`
   states, duplicate-submit guard. Acceptance: Escape closes and restores focus; Tab stays inside; error keeps input;
   success only after HTTP 2xx. Risk: high (mutating endpoint).
4. **Admin → publish content.**
   Entry `/admin`. Flow: dashboard → project editor sections → sticky save → public revalidation. Friction: dark gradient
   cards, icon tiles, uppercase eyebrows; density is good otherwise. Data: all content. Invariants: all server actions and
   auth unchanged; media state machine unchanged; destructive confirmation unchanged. Proposed: same true-black flat system
   as the public site, but a working shell: labelled sidebar on the page ground, no gradients/glass/icon tiles, typographic
   metrics, tables and forms per app rules. Acceptance: all existing actions still render and submit; no auth changes.
   Risk: medium (owner workflow, no public data loss).
5. **Admin → triage messages / media.**
   Flow: filters/pagination; status changes; delete with typed confirmation. Friction: status pills and meta are small but
   serviceable; unread is a tinted card. Proposed: flat rows, unread marked by a dot, status pills, clearer meta hierarchy.
   Acceptance: filters/counts/pagination agree; status actions still work. Risk: medium.

## Baseline evidence

- Captured at HEAD `887cc84`, real seeded DB, `vi` and `en`, viewports 1440×900, 768×900, 390×844, plus case study and
  admin login: `.taste-skill/before/*.png`.
- Measured: no horizontal overflow (`scrollWidth === clientWidth`); one `h1` per page; canvas present and loader gone at all
  viewports; page height fixed to viewport on home (900/844), case study scrolls (1156/1479).
- Visual findings from the screenshots: heavy glass over the scene; brass accent used as chrome, active nav, eyebrow and
  headline fragment; 10–12px uppercase tracked labels; gradients and glows; mobile hero overlaps the sun; project access
  is behind a drawer; case study is a conventional dark article; admin login is a generic dark card.

## Risks and unknowns

- The 3D scene is the product's proof and must not be replaced by a static image.
- Production content is not in this repository; seed copy is demo. Any copy change is sample content pending owner
  confirmation.
- No formal accessibility target is confirmed; this work targets WCAG 2.2 AA for contrast, focus, names, and keyboard
  operability.
- CI for the exact final HEAD must be verified separately; local runs do not prove CI.
