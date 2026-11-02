---
name: Nian Portfolio
description: A bilingual night atlas where projects orbit a live solar system.
colors:
  paper: "#000000"
  surface: "#0e0e0f"
  surface-raised: "#171719"
  ink: "#f4f4f2"
  muted: "#b4b4b4"
  faint: "#949494"
  line: "#232323"
  control: "#4a4a4a"
  positive: "#3fc07a"
  positive-bg: "#172a1d"
  negative: "#e5566f"
  negative-bg: "#2c1a20"
  warning: "#e5b85e"
  warning-bg: "#2c2416"
  body-sun: "#f6b84c"
  body-earth: "#4e89bb"
  body-mars: "#ad5837"
  body-jupiter: "#b99571"
  body-saturn: "#c4aa6b"
typography:
  display:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(2.3rem, 3.6vw, 3.6rem)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  page-title:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(2.6rem, 6vw, 4.4rem)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  section-title:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(1.6rem, 2.4vw, 2rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  body:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "0em"
  ui:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
  meta:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  admin-title:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.01em"
rounded:
  control: "6px"
  card: "10px"
  sheet: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  section: "56px"
components:
  primary-action:
    backgroundColor: "{colors.ink}"
    textColor: "#000000"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  text-action:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.ui}"
    padding: "0 6px"
    height: "44px"
  ledger-row:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "8px"
    height: "56px"
  ledger-row-active:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "8px"
    height: "56px"
  dossier:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "22px"
  console:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "10px 16px 12px"
  sheet:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "28px"
  field:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    borderColor: "{colors.control}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "44px"
  admin-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  admin-primary:
    backgroundColor: "{colors.ink}"
    textColor: "#000000"
    rounded: "{rounded.pill}"
    height: "36px"
  admin-status-success:
    backgroundColor: "{colors.positive-bg}"
    textColor: "{colors.positive}"
    rounded: "{rounded.pill}"
    height: "22px"
  admin-status-warning:
    backgroundColor: "{colors.warning-bg}"
    textColor: "{colors.warning}"
    rounded: "{rounded.pill}"
    height: "22px"
  admin-status-danger:
    backgroundColor: "{colors.negative-bg}"
    textColor: "{colors.negative}"
    rounded: "{rounded.pill}"
    height: "22px"
---

# Design System: Nian Portfolio — Night Atlas

## Overview

**North Star: “Night Atlas.”** The public site is a live sky beside a printed index. A full-width masthead and title
band sit above a split body: a 330–460px typographic margin holding the project ledger, and a live solar-system plate
with a flat console. Selecting a project opens its dossier over the plate (or as a full-screen sheet on a phone). The
design is quiet, editorial, and instrument-like: one serif for names and headlines, one grotesk for navigation and data,
and no chrome colour at all.

The system replaces the previous “Orbital Atelier” (glass panels, brass accent, gradients, uppercase micro-labels).
Those devices are retired. The universe is the only spectacle; the interface is deliberately plain so the planets and
the work carry the expression.

**Key characteristics**

- True black `#000` ground; surfaces are tone steps (`#0e0e0f`, `#171719`), never glass.
- No accent colour in the chrome. Project body colours are data marks only. Primary actions are inverted paper.
- Lora for display; Be Vietnam Pro for UI, body, and admin. Sentence case everywhere; no tracked uppercase labels.
- Flat surfaces; 1px rules only in tables, list rows, and controls. Shadow only on truly floating sheets.
- The public home is a split stage on desktop and a scroll document on mobile; the work list is never hidden in a menu.
- The admin is the same black system as a workbench: labelled sidebar on the page ground, typographic metrics, flat rows,
  conventional forms.

## Colors

**The One Hue Rule.** There is no brand accent. The only hues on a public screen are the project body colours (as a 6–9px
data mark or a 3px quote mark) and the semantic status colours. Everything else is ink, grey, or black.

**The True Black Rule.** The page ground is `#000`. Surfaces step up in lightness (`#0e0e0f`, `#171719`). Never use navy,
slate, or a gradient as a ground.

**The Status Only Rule.** Jade means availability or success, coral means error or destruction, amber means pending or
draft. Never use them as decoration.

| Token                                             | Value                                             | Role                                       |
| ------------------------------------------------- | ------------------------------------------------- | ------------------------------------------ |
| `--bg`                                            | `#000000`                                         | Page ground and the scene field            |
| `--surface`                                       | `#0e0e0f`                                         | Dossier, console, sheets, admin cards      |
| `--surface-2`                                     | `#171719`                                         | Inputs, raised rows, hover                 |
| `--ink`                                           | `#f4f4f2`                                         | Primary text and the inverted primary fill |
| `--muted`                                         | `#b4b4b4`                                         | Secondary text and body copy on dark       |
| `--faint`                                         | `#949494`                                         | Metadata, placeholders, captions           |
| `--line`                                          | `#232323`                                         | Structural rules and row dividers          |
| `--control`                                       | `#4a4a4a`                                         | Control outlines                           |
| `--positive` / `--positive-bg`                    | `#3fc07a` / `#172a1d`                             | Availability, success                      |
| `--negative` / `--negative-bg`                    | `#e5566f` / `#2c1a20`                             | Errors, destructive actions                |
| `--warning` / `--warning-bg`                      | `#e5b85e` / `#2c2416`                             | Pending, draft                             |
| `--sun` `--earth` `--mars` `--jupiter` `--saturn` | `#f6b84c` `#4e89bb` `#ad5837` `#b99571` `#c4aa6b` | Project identity data marks                |

All text tiers meet 4.5:1 on their surface. `--faint` is the lightest text allowed on black.

## Typography

**Display face:** Lora (Latin + Vietnamese, 400/500/600). Used for the public hero, dossier titles, case-study h1/h2,
pull quotes, and the about heading. It has one job: names and statements.

**Text face:** Be Vietnam Pro (Latin + Vietnamese, 400/500/600/700). Used for navigation, body, metadata, forms, console,
and all admin UI.

### Hierarchy

- **Display** — Lora 500, `clamp(2.3rem, 3.6vw, 3.6rem)`, 1.04, −0.02em. Max 22ch; the CMS accent line is a block line.
- **Page title** — Lora 500, `clamp(2.6rem, 6vw, 4.4rem)`, 1.02. Case-study title.
- **Section title** — Lora 500, `clamp(1.6rem, 2.4vw, 2rem)`, 1.2.
- **Quote** — Lora 400, `clamp(1.3rem, 2vw, 1.7rem)`, 1.4.
- **Body** — Be Vietnam Pro 400, 15–17px, 1.6–1.75. Reading measure 60–75ch.
- **UI/labels** — Be Vietnam Pro 500, 12–13px, sentence case, no tracking.
- **Admin title** — Be Vietnam Pro 600, 24px. Admin never uses Lora except the brand wordmark.
- **Figures** — tabular numerals everywhere a number can change.

**The Sentence Case Rule.** No uppercase micro-labels, no letter-spaced captions. The one exception is the admin brand
wordmark (`NIAN / CMS`) and the `kbd` caps.

## Layout

### Public home

- Desktop: fixed stage, `grid-template-rows: auto auto 1fr`; masthead 64–72px; a full-width title band (hero) of about 280–300px; then a body split `grid-template-columns: minmax(330px, 29vw) 1fr`.
- The margin holds only the project ledger and the footer; it scrolls independently when short. The hero (title, intro, primary action) is the cover band above both columns.
- Ledger rows are 56px; the plate holds the scene, status line (top-left), view switch (top-right), and a two-row console at its foot.
- The dossier is a 380px flat panel pinned to the plate's right edge and allowed to reach the bottom edge; it scrolls. It covers the right side of the console while open; the audio transport remains on the left.
- Mobile (`≤899px`): masthead wraps; the hero band stays above; body becomes rows — a 38svh plate with console, then a scrollable margin with the ledger and footer. The dossier becomes a full-screen sheet. Contact/about are full-screen sheets.

### Case study

- Max 1240px; hero max 900px; article grid `220px minmax(0, 760px)` with a sticky fact/index rail.
- 2px progress line in the project body colour at the top.
- Below 900px: single column, facts as a 2×2 grid with the last odd item spanning both columns.
- Footer: contact panel + previous/next links.

### Admin

- 232px labelled sidebar on the same black ground, 1px right rule; main max 1360px with 20–52px gutters.
- Collapses below 980px to a 52px sticky bar + full-height sidebar sheet.
- Form grids 2/3 columns; 1 column below 720px. Cards 20px padding (16px on mobile).

**The Equal Margin Rule.** The two outer margins match; asymmetry lives inside the grid. The margin and the plate share
the full viewport edge.

**The No Empty Frame Rule.** No panel is stretched to a neighbour's height with a blank band. Rows share bottom edges;
short cards keep their own height.

## Elevation and Depth

Depth is tone, not blur. `#000` → `#0e0e0f` → `#171719`. No `backdrop-filter`, no glass, no glows.

- Dossier, timeline sheet, and admin sticky save bar: a soft black shadow because they genuinely float over content.
- Dialogs: a stronger shadow over a 74% black backdrop.
- Everything else: no shadow at rest. A hover is a tone step, not a lift.

**The One Floating Layer Rule.** At most one floating surface over the scene at a time is expected (dossier or timeline).
Do not stack glass panels; there is no glass.

## Shapes

- Controls and fields: 6px.
- Cards, dossier, console sheets: 10px.
- About sheet: 12px.
- Primary/secondary buttons and status pills: fully round (`999px`).
- Media and case-study images: 4px.
- Circles mean celestial bodies, status dots, and transport controls only.

**The Three Radius Rule.** 6px, 10px, 999px. Do not invent a fourth card radius.

## Components

### Buttons

- **Primary:** inverted paper (white fill, black label), 44px tall on public, 36px on admin, fully round. One per view.
- **Text action:** no fill, muted label, 44px hit area; underline on hover. Used for secondary paths and console tools.
- **Icon button:** 44px round, muted icon, surface-2 on hover. Used for close and transport.
- **Focus:** 2px ink outline, 2px offset. Keyboard focus is never removed.
- **Reduced motion:** CSS transitions collapse; the 3D scene freezes ambient orbital positions, rotations, rings, clouds, and galaxy drift while camera drag and a user-started timeline remain available.

### Project ledger

- Whole row is a button, 56–58px, 10px body dot, project name 15px/500, role · year 12px faint.
- Active: surface fill, white name, visible arrow. Hover: surface-2. No numbering.

### Dossier

- Flat `--surface`, 10px radius, 22px padding. Body-colour 9px dot + category 12px; Lora title 30px; 14px description;
  tags as `·`-joined text; highlight quote with a 3px body-colour mark; facts as a 2×2 definition grid with 1px rules;
  orbit line; primary case-study link + text contact action.

### Console

- Surface background, two rows. Row 1: transport, track title/artist/progress/volume. Row 2: timeline, rotation,
  layers, reset, fullscreen.
- Layer toggles are text buttons with `aria-pressed`; active = ink.
- All controls ≥34px tall, 44px where they are the main target; labels for icon-only controls.

### Sheets (about/contact)

- Contact: 440px right drawer on desktop, full-screen on mobile. About: 880px centered sheet, full-screen on mobile.
- Solid surface, no glass. Focus is trapped; Escape closes; focus returns to the opener; body scroll is locked.
- Contact states: sending (disabled + `aria-busy`), sent (server-confirmed only), error (input preserved, `role="alert"`).
- **Nested sheets:** when contact opens from the mobile dossier, the dossier suspends its trap and keeps its content; only the top sheet handles Escape and focus trapping, the scroll lock is reference-counted, focus returns to the dossier’s contact action when contact closes, and the dossier restores the ledger row that opened it when it closes. The original opener is retained for the whole session, not re-captured on resume.

### Case study

- Lora title, 12px category with body dot, lead 19–20px, tags as text.
- Sticky rail: 5 facts with rules and a section index.
- Body: Lora pull quote with a data mark, Lora section titles, 16px prose, images 4px radius, captions 12px faint.
- Progress line 2px in the project body colour.
- Footer: contact CTA and previous/next.

### Admin

- **Metrics:** one divided strip, 3 columns; label 12.5px, value 30px/500 tabular, hint 12px. No icon tiles.
- **Quick actions:** flat rows with a 16px leading icon, title 14px, description 12.5px, trailing arrow.
- **Lists:** 64px rows, 1px rules, identity left, metadata right, actions trailing; stack on mobile.
- **Tables/forms:** 40px fields, 6px radius, label above, description and error tied with `aria-describedby`.
- **Status:** 22px pills in pale tints; one status mark per row.
- **Save bar:** sticky, surface, one inverted primary, status dot (amber pending, jade saved).
- **Login:** centered flat card, brand mark, 24px title, GitHub action.

## Do's and Don'ts

### Do

- Keep the scene as the proof and the page as its printed margin.
- Use the body colour only as a small data mark; never as a fill or a text colour.
- Keep body and metadata at 4.5:1 or better; `#949494` is the floor.
- Use sentence case; let scale, weight, and space carry hierarchy.
- Make the work reachable without opening a menu on mobile.
- Keep the dossier, console, and sheets keyboard-operable and focus-trapped.
- Preserve the reduced-motion and high-contrast overrides.
- Keep the admin the same black system, but denser: tables, rules, forms, one primary.

### Don't

- Don't reintroduce glass, backdrop blur, gradients, glows, or shadows at rest.
- Don't use brass, violet, indigo, or any accent as chrome.
- Don't use uppercase tracked labels, eyebrow labels, index numbering, or decorative hairlines.
- Don't put an icon in a tinted square, a sparkline on a KPI, or a gradient on a button.
- Don't make the scene a framed decoration or let the interface cover the centre of the plate.
- Don't hide the project list behind a drawer on mobile.
- Don't report a contact message as sent before the server accepts it.
- Don't use the scene or the timeline to imply scientific scale accuracy.
