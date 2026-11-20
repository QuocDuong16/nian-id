# Phase B — Design direction

## Two genuinely distinct directions

### Direction A — “Paper Ephemeris” (light atlas)

The portfolio becomes a printed observatory annual. A bone-paper ground, black ink, one cobalt signal, and a large
**framed dark plate** holding the live scene. Navigation is a table of contents; projects are rows in a catalogue with
year, role, and body; case studies are editorial reports with numbered sections (as real document structure, not
decoration); the admin is a light worksheet.

- IA: a document index at the left, a framed plate at the top of the home, a catalogue table below; case studies are
  long-form reports; admin is a light back office.
- Density: medium, readerly; 720–820px measures; generous margins.
- Type: a text serif for titles and a grotesk for UI; five sizes.
- Mobile: the plate is a poster at the top; the catalogue becomes a list; contact is a full-screen sheet.
- Trade-off: the scene becomes an illustration inside a document. It reads calmer and more legible, but weakens the
  product's central claim that the site itself is an explorable place, and contradicts the documented “dark and spatial”
  operating context.

### Direction B — “Night Atlas” (selected)

The site becomes a **night atlas**: a solid black margin (identity, hero, project ledger) beside a live sky plate. The
interface is the printed margin of an atlas, not a HUD over a background. There is no glass, no gradient, no shadow at
rest, no uppercase micro-label, and no second accent: the only hues are the bodies themselves and semantic status. The
primary control is inverted paper (white fill, black label). A serif carries names and headlines; the grotesk carries
navigation, data, and forms.

- IA: a full-width masthead and title band, then a two-column body — a 330–460px solid margin holding the project ledger,
  and the live plate. Selecting a project opens its dossier over the plate; on mobile it becomes a full-screen sheet. The
  page is a cover + index + plate, not a HUD.
- Density: sparse margin, dense plate; 15–17px body; 12–13px metadata; no tiny caps.
- Type: Lora for display (hero, dossier title, case-study h1/h2, quote, about heading); Be Vietnam Pro for everything
  else. Two faces, one job each.
- Composition: asymmetry inside the grid, equal outer margins; the plate is the only full-bleed object; sections do not
  repeat a card pattern; the hero is a cover band, not a floating panel.
- Mobile interactions: masthead → hero → plate + console → ledger → footer; the ledger is always reachable, the dossier is
  a full-height sheet, contact/about are full-height sheets, the console is a static bar under the plate (not an overlay).
- Trade-off: the universe is slightly smaller than full-bleed on desktop, in exchange for legibility, contrast, a clear
  reading path, and a first screen that works on a phone. The scene remains the first-screen proof and the main visual.

**Selection: Direction B.** It keeps the differentiator (a live, explorable sky) while removing the incumbent's
HUD/glass/chrome grammar. It serves the first-time visitor better than A while preserving the product's spatial identity.
Direction A remains a credible fallback if the owner wants a document-first portfolio.

## Design system (replaces the previous “Orbital Atelier”)

### Foundations

| Token                                             | Value                                             | Role                                          |
| ------------------------------------------------- | ------------------------------------------------- | --------------------------------------------- |
| `--bg`                                            | `#000000`                                         | Page ground; the scene sits on the same black |
| `--surface`                                       | `#0e0e0f`                                         | Flat sheets, dossier, console, admin cards    |
| `--surface-2`                                     | `#171719`                                         | Raised rows, inputs, hover                    |
| `--ink`                                           | `#f4f4f2`                                         | Primary text; also the inverted primary fill  |
| `--muted`                                         | `#b4b4b4`                                         | Secondary text (≥4.5:1 on black)              |
| `--faint`                                         | `#949494`                                         | Meta and placeholders (≥4.5:1 on black)       |
| `--line`                                          | `#232323`                                         | Structural rules, table rows                  |
| `--control`                                       | `#4a4a4a`                                         | Control outlines                              |
| `--positive` / bg                                 | `#3fc07a` / `#172a1d`                             | Availability and success only                 |
| `--negative` / bg                                 | `#e5566f` / `#2c1a20`                             | Errors and destructive actions only           |
| `--warning` / bg                                  | `#e5b85e` / `#2c2416`                             | Pending/draft states only                     |
| `--sun` `--earth` `--mars` `--jupiter` `--saturn` | `#f6b84c` `#4e89bb` `#ad5837` `#b99571` `#c4aa6b` | Project identity data marks only              |

No accent color is used as chrome. Brass is removed. Project body colors appear only as a 6–8px dot or a 3px data mark
beside the project they identify.

### Type

| Role                    | Face           | Size / weight                        | Notes                                    |
| ----------------------- | -------------- | ------------------------------------ | ---------------------------------------- |
| Display / hero          | Lora           | `clamp(2.4rem, 4.2vw, 4rem)` / 500   | leading 1.02, tracking −0.02em, max 22ch |
| Page title (case study) | Lora           | `clamp(2.6rem, 5vw, 4.4rem)` / 500   | leading 1.0                              |
| Section title           | Lora           | `clamp(1.6rem, 2.4vw, 2rem)` / 500   | leading 1.15                             |
| Quote                   | Lora           | `clamp(1.35rem, 2vw, 1.75rem)` / 400 | leading 1.35                             |
| UI / body               | Be Vietnam Pro | 15–17px / 400                        | leading 1.6                              |
| Metadata / labels       | Be Vietnam Pro | 12–13px / 400–500                    | sentence case, never uppercase-tracked   |
| Figures                 | Be Vietnam Pro | tabular                              | dates, counts, durations                 |

### Shape and depth

Flat surfaces only. Cards and sheets use a 10px radius; controls 6px; primary actions and status pills are fully round.
Depth is a tone step (`#000` → `#0e0e0f` → `#171719`), never a shadow except for dialogs and the admin sticky save bar,
which genuinely float. 1px rules are allowed for tables, list rows, and controls (app-screen relaxation), never as
decorative dividers. No backdrop blur, no glass, no gradients, no glows.

### Components

- **Masthead:** orbit mark (SVG circle + ellipse + dot) + “Nian” in Lora; no slogan in the masthead.
- **Ledger row:** body dot, project name (16px/500), role · year (12px/`--faint`), active row = white name + 2px white
  marker; hover = `--surface-2`; whole row is a 48px button.
- **Primary action:** inverted paper pill, 38–44px tall, black label; **secondary:** text with underline on hover; one
  primary per view.
- **Dossier:** flat `--surface` panel, 8px radius, 24px padding; body-color 3px mark; category (12px muted), title
  (Lora 30px), description (15px), tags as inline text separated by `·`, highlight quote (Lora 20px) with a 3px mark,
  facts as a two-column definition list with rules, actions at the foot.
- **Console:** flat bar on `--surface`; play/pause 44px, track title, time; timeline button; layer toggles as text buttons
  with `aria-pressed`; scene status sentence.
- **Sheet (about/contact):** full-height on mobile, 420–880px on desktop; solid `--surface`; focus trap; Escape closes.
- **Case study:** masthead → title block → facts rail (sticky desktop) → reading column (max 720px) → prev/next → contact.
- **Admin:** ground `#000`; 232px labelled sidebar on the same ground, active row by brightness; 24px page title; metrics as
  one divided strip; list rows with rules; forms 40px tall; one inverted primary per screen; status pills in pale tints.

## The idea sentence

> On this page, **the live solar system becomes the atlas plate**, and the interface becomes its printed cover and index:
> projects are entries in a ledger, and selecting one opens its dossier without hiding the rest of the work.

The one live thing is the scene itself: orbital positions, the time machine, and the ledger-to-body selection. It uses real
ephemeris data, works with pointer and keyboard, and the project content remains available without WebGL.

## Content and assets

- Real assets available: the procedurally rendered solar system (WebGL), the procedural audio tracks, and the seeded
  project/profile data. There are no photographs, logos, portraits, or case-study media in `public/`.
- No images are fabricated. Case-study media slots render only when the CMS has a ready asset; when absent, the section is
  typographic. The design does not depend on imagery to be complete.
- Copy changes in `src/db/seed.ts` are **sample content pending owner confirmation**; the production database is not
  migrated by this branch.

## House rules applied

No gradients, glass, glows, shadows at rest, uppercase tracked labels, index numbering as decoration, icon-topped cards,
pill badges above headings, decorative hairlines, or styled accent words in headlines. Tables and form fields keep their
1px rules. Motion is feedback only: hover, press, focus, sheet open, dossier reveal; no entrance animations on working
screens; `prefers-reduced-motion` removes travel and keeps content.
