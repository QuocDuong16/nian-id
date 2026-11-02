---
name: Nian Portfolio
description: A bilingual orbital atelier for products, systems, and creative technology.
colors:
  paper: "#040507"
  glass: "rgba(12, 14, 17, 0.72)"
  ink: "#f4f1e8"
  muted: "#9c9b98"
  quiet: "#6e706f"
  line: "rgba(255, 255, 255, 0.12)"
  accent: "#f0c56b"
  signal-green: "#8ddca5"
  danger-soft: "#e9a4a4"
  ink-inverse: "#15120b"
  body-sun: "#f6b84c"
  body-earth: "#4e89bb"
  body-mars: "#ad5837"
  body-jupiter: "#b99571"
  body-saturn: "#c4aa6b"
  admin-bg: "#0b0d11"
  admin-surface: "#12161d"
  admin-surface-subtle: "#0f1319"
  admin-surface-raised: "#181d26"
  admin-border: "#303744"
  admin-border-soft: "#242b35"
  admin-text: "#f3f1eb"
  admin-muted: "#aab0ba"
  admin-quiet: "#7f8794"
  admin-accent: "#e3bf78"
  admin-success: "#75c98e"
  admin-warning: "#e5b85e"
  admin-danger: "#eb8585"
typography:
  display:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "clamp(2.5rem, 4.7vw, 4.5rem)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "clamp(2.15rem, 4vw, 3.4rem)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.04em"
  title:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0em"
  field:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  button:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0em"
  nav:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0em"
  tag:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.025em"
  label:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.055em"
  micro:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "10px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.055em"
  control:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0em"
  metric:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "42px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.04em"
rounded:
  keyboard: "5px"
  segmented: "7px"
  field: "8px"
  control: "9px"
  action: "10px"
  row: "11px"
  media: "14px"
  bar: "16px"
  panel: "18px"
  modal: "22px"
  pill: "999px"
  admin-sm: "8px"
  admin-md: "12px"
  admin-lg: "16px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "18px"
  lg: "22px"
  xl: "30px"
  section: "56px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.button}"
    rounded: "{rounded.action}"
    padding: "0 17px"
    height: "42px"
  button-ghost:
    backgroundColor: "rgba(8, 9, 11, 0.54)"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.action}"
    padding: "0 17px"
    height: "42px"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.button}"
    padding: "8px 12px"
  mode-switch-active:
    backgroundColor: "rgba(255, 255, 255, 0.09)"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.segmented}"
    padding: "7px 10px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    size: "34px"
    height: "34px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    size: "32px"
    height: "32px"
  chip-active:
    backgroundColor: "rgba(240, 197, 107, 0.08)"
    textColor: "{colors.accent}"
    rounded: "{rounded.control}"
    size: "32px"
    height: "32px"
  glass-panel:
    backgroundColor: "{colors.glass}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "22px"
  project-tag:
    backgroundColor: "transparent"
    textColor: "#bbb8ae"
    typography: "{typography.tag}"
    rounded: "{rounded.pill}"
    padding: "6px 8px"
  contact-input:
    backgroundColor: "rgba(255, 255, 255, 0.035)"
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.field}"
    padding: "10px 11px"
  admin-button-primary:
    backgroundColor: "#dfb469"
    textColor: "{colors.ink-inverse}"
    typography: "{typography.control}"
    rounded: "{rounded.admin-sm}"
    padding: "0 15px"
    height: "42px"
  admin-button-secondary:
    backgroundColor: "{colors.admin-surface-raised}"
    textColor: "{colors.admin-text}"
    typography: "{typography.control}"
    rounded: "{rounded.admin-sm}"
    padding: "0 15px"
    height: "42px"
  admin-card:
    backgroundColor: "{colors.admin-surface}"
    textColor: "{colors.admin-text}"
    rounded: "{rounded.admin-lg}"
    padding: "24px"
  admin-status:
    backgroundColor: "#202630"
    textColor: "#bdc3cc"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "3px 9px"
    height: "26px"
---

# Design System: Nian Portfolio

## Overview

**Creative North Star: "The Orbital Atelier"**

The public site is a night workshop where each project is placed into orbit. Glass instruments float at the edges of a deep, near-black field; the center belongs to the scene, the planets, and the visitor's hand. It is quiet, technical, and human: warm parchment text, a single brass signal, and measured motion rather than sci-fi chrome. The interface should feel assembled by someone who cares about instruments, not generated by a dashboard theme.

Components are tactile and confident within that restraint. A button lifts a couple of pixels, a brass gradient catches light on an admin action, a hairline border defines a panel without drawing attention to itself. Depth is literal glass over a real scene: translucent surfaces with magnified blur, an inset highlight, and a deep ambient shadow. The admin surface deliberately trades glass for tonal graphite layers and conventional CMS density so that long editing sessions stay legible.

The system is bilingual by construction. Vietnamese diacritics are part of the type test, not an afterthought, and every label must survive the uppercase tracking scale without becoming a texture.

**Key Characteristics:**

- Deep ink field, warm parchment text, one brass accent.
- Translucent glass panels over a live 3D scene, defined by blur and hairline borders.
- One sans family; hierarchy comes from weight, scale, and tracking.
- Rounded instrument geometry: 18px panels, 8–10px controls, pills and circles for celestial or status meaning.
- Tactile interactions: 1–2px lift, restrained glow, tabular numerals for time and data.
- A parallel gold-on-graphite admin system with tonal surfaces and conventional CMS patterns.

## Colors

The palette is **Warm Brass on Ink**: a single warm metallic accent over deep, slightly blue-black ink, with warm parchment text and muted graphite support tones. Project body colors form a separate identification layer; they are not UI accents.

### Primary

- **Warm Brass** (`{colors.accent}`): The navigational signal. Used for eyebrow labels, the emphasized fragment of the hero headline, active scene chips, the project highlight spine, timeline actions, case-study links and blockquotes, and admin emphasis. It should read as a lit instrument, not a painted surface.
- **Admin Brass** (`{colors.admin-accent}`): The admin counterpart, slightly deeper and more metallic. Used for the active sidebar rail, section eyebrows, metric icons, focus rings, and the primary action gradient.

### Secondary

- **Quiet Jade** (`{colors.signal-green}` and `{colors.admin-success}`): Availability and success only. The public status dot and admin success states. Its glow is small and local; it never becomes a second brand accent.

### Tertiary

- **Muted Coral** (`{colors.danger-soft}` and `{colors.admin-danger}`): Error copy and destructive admin actions. Never decorative.
- **Solar Amber** (`{colors.body-sun}`), **Earth Blue** (`{colors.body-earth}`), **Mars Clay** (`{colors.body-mars}`), **Jupiter Sand** (`{colors.body-jupiter}`), **Saturn Brass** (`{colors.body-saturn}`): Project identity colors. They appear in list dots, scene labels, and the atmospheric tint of a case-study page. They identify a mapped body; they do not signal status.

### Neutral

- **Deep Ink** (`{colors.paper}`): The public stage and page background. Slightly blue-black, never pure black.
- **Smoked Glass** (`{colors.glass}`): The translucent panel fill. It only works over the scene or another real depth source.
- **Pale Parchment** (`{colors.ink}`): Primary text and the fill of light buttons. Warm off-white, never pure white.
- **Ink Reverse** (`{colors.ink-inverse}`): Text on light fills and the dark text inside brass admin gradients.
- **Warm Graphite** (`{colors.muted}`): Secondary body copy, inactive navigation, and metadata.
- **Quiet Stone** (`{colors.quiet}`): Tertiary labels, captions, and disabled-adjacent copy.
- **Hairline Ash** (`{colors.line}`): 1px borders, dividers, the 1px gaps in stat grids, and the glass edge.
- **Admin Ink** (`{colors.admin-bg}`), **Admin Surface** (`{colors.admin-surface}`), **Admin Subtle** (`{colors.admin-surface-subtle}`), **Admin Raised** (`{colors.admin-surface-raised}`), **Admin Border** (`{colors.admin-border}` and `{colors.admin-border-soft}`), **Admin Parchment** (`{colors.admin-text}`), **Admin Graphite** (`{colors.admin-muted}`), **Admin Quiet** (`{colors.admin-quiet}`): The admin tonal ladder. Admin depth comes from these surfaces and their borders, not from glass.

### Named Rules

**The Warm Brass Rule.** Brass is a signal, not a surface. It marks orientation, active state, and one emphasis per view; never fill a large panel, card, or page section with it.

**The One Signal Rule.** Jade means availability or success; coral means error or destruction; body colors identify projects. Never reuse a status color as decoration or a body color as a status.

**The Deep Ink Rule.** Use warm parchment on deep ink. Do not introduce pure white text, pure black backgrounds, or saturated indigo gradients.

## Typography

**Display Font:** Be Vietnam Pro (with sans-serif fallback; loaded with Latin and Vietnamese subsets, weights 400–700)
**Body Font:** Be Vietnam Pro (same family)
**Label/Mono Font:** Be Vietnam Pro for labels; monospace only for inline code and code blocks

**Character:** One humanist sans family carries the whole product. The voice is quiet, technical, and human: tight display tracking for headlines, generous line height for reading, and small uppercase labels that behave like instrument markings. Hierarchy comes from weight and scale, never from a second face.

### Hierarchy

- **Display** (600, `clamp(2.5rem, 4.7vw, 4.5rem)`, 0.98, -0.04em): The public hero headline only. The accent fragment may take brass; the rest stays parchment.
- **Headline** (600, `clamp(2.15rem, 4vw, 3.4rem)`, 1.04, -0.04em): Case-study titles and large page statements.
- **Title** (600, `clamp(1.75rem, 3vw, 2.25rem)`, 1.15, -0.04em): Project panels, modal headings, and admin page titles. Admin page titles use `clamp(2rem, 3vw, 2.5rem)`.
- **Body** (400, 1rem, 1.7): Long-form case-study copy. Panel descriptions use 0.875rem at 1.6; admin body copy uses 0.875rem at 1.55–1.65.
- **Label** (700, 0.75rem, 1.2, 0.055em, uppercase): Navigation, eyebrows, stat labels, tags, and field labels. Do not uppercase sentences or paragraphs.
- **Control / Button** (600, 12–13px, 1, 0): Public buttons and nav items at 12px; admin buttons at 13px.
- **Field** (400, 0.875rem, 1.5): Public and admin form values.
- **Tag** (500, 11px, 1.2, 0.025em, uppercase): Project and capability pills.
- **Micro** (700, 10px, 1.2, 0.055em, uppercase): Scene captions, telemetry, music time, and the smallest instrument markings.
- **Metric** (600, 42px, 1, -0.04em, tabular): Admin metric values. Public stats, dates, durations, and orbit numbers also use tabular numerals.

### Named Rules

**The Single Family Rule.** One sans family, Be Vietnam Pro. If hierarchy is unclear, change weight, size, or tracking; do not add a display serif or a second sans.

**The Small Label Rule.** Uppercase labels stay between 10px and 12px with 0.055em tracking. Bigger uppercase type turns the interface into a poster and breaks the instrument voice.

**The Tabular Number Rule.** Stats, dates, durations, orbit indices, and admin metrics use tabular numerals. Proportional digits make live data jump.

## Layout

The public experience is a fixed, full-viewport stage. The scene fills the frame; the interface occupies the edges and leaves the center open. The topbar sits 18px from each edge at 62px tall. The project sidebar is 292px wide on the left, 18px from the edge, between 98px from the top and 104px from the bottom. The hero sits at `left: clamp(345px, 26vw, 470px)` with a width of `min(490px, 34vw)`, vertically centered. The info panel is 360px wide on the right, with the same vertical bounds. The bottom control bar spans the remaining width 18px from the edges and is at least 68px tall, laid out as three columns: now-playing, transport, and scene tools. Telemetry sits above the controls on the right.

The stage adapts by shrinking instrument width, not by reflowing into a conventional page. At 1900px the sidebar grows to 320px and the hero widens. At 1280px the sidebar is 272px. At 1150px the brand subtitle and volume control disappear. At 1000px the sidebar is 240px and music progress hides. At 820px the mode switch and scene tools hide, the info panel moves to 10px insets, and the scene caption disappears. At 720px the sidebar becomes a full-height drawer over the scene, the hero centers and stacks, scene labels hide, and all edge elements respect safe-area insets. At 480px the case-study column narrows and its fact grid collapses to one column.

Case studies leave the fixed stage for a reading column: content is capped at 820px, with a sticky 2px progress bar and a sticky top navigation. Section rhythm is 56px, the fact grid is four columns divided by 1px hairlines, and the lead blockquote gets 60px of vertical separation. The admin surface is a separate layout: a fixed 248px sidebar, a main column capped at 1480px with `padding: 44px clamp(24px, 4vw, 64px) 112px`, and a sticky in-page nav. At 959px the admin sidebar becomes a drawer and a mobile bar appears; at 680px forms, metrics, and quick cards collapse to one column.

Spacing follows the instrument: 18px gutters, 22px panel padding, 30px internal separation, 56px section breaks, and 1px hairline gaps used as dividers. There is no global 8px spacing scale in the implementation; use these observed values and keep new work on the same rhythm.

### Named Rules

**The Stage Rule.** On public pages, keep the center of the viewport open. Panels belong to the edges; do not let a new section swallow the scene.

**The Content Column Rule.** Case studies stay at or below 820px. Admin content stays at or below 1480px beside its 248px rail. Do not stretch reading measure to fill a wide monitor.

**The Hairline Grid Rule.** Use 1px gaps and hairline borders to divide facts and stats. Do not box every cell with its own border; the grid reads as one instrument face.

## Elevation & Depth

Depth is **glass over depth**. Public panels use a translucent smoked fill, `backdrop-filter: blur(22px) saturate(115%)`, a 1px hairline border, an inset top highlight (`inset 0 1px 0 rgba(255, 255, 255, 0.055)`), and an ambient shadow (`0 24px 70px rgba(0, 0, 0, 0.26)`). The effect only works when there is a scene, image, or atmospheric gradient behind it; glass over flat ink is mud.

Lighter depth treatments step down by role: scene labels use `blur(8px)`, the rotation pill `blur(12px)`, the case-study navigation `blur(16px) saturate(120%)`, the admin save bar `blur(18px)`, and the admin sidebar `blur(20px)`. The admin surface is otherwise tonal: Admin Surface over Admin Ink, separated by Admin Border and a 1px inset highlight. Admin shadows are reserved for overlays, the sticky save bar, dialogs, and hover on metric cards.

### Shadow Vocabulary

- **Glass ambient** (`0 24px 70px rgba(0, 0, 0, 0.26)` plus the inset highlight): Public glass panels at rest.
- **Light-fill hover** (`0 12px 32px rgba(244, 241, 232, 0.16)`): Primary public buttons on hover.
- **Admin save bar** (`0 18px 45px rgba(0, 0, 0, 0.26)`): The sticky editing bar above the page.
- **Admin dialog** (`0 24px 80px rgba(0, 0, 0, 0.48)`): Confirmation and destructive dialogs.
- **Admin metric hover** (`0 16px 40px rgba(0, 0, 0, 0.24)`): Metric cards responding to pointer.

### Named Rules

**The Glass Over Depth Rule.** Translucency must have something real behind it. Never apply the glass recipe to a panel sitting on flat page background.

**The One Layer Rule.** Do not stack glass panels inside glass panels. At most two translucent layers may overlap, and the inner one must be a small control, not another card.

**The Stateful Shadow Rule.** Admin surfaces rest on tone and border. Shadows appear for overlays, sticky bars, dialogs, and hover; they are not the default card decoration.

## Shapes

The form language is rounded and instrument-like. Panels use an 18px radius, modals 22px, top and bottom bars 16px, media and fact blocks 14px, list rows 11px, action buttons 10px, icon buttons and chips 9px, fields and selects 8px, segmented controls 7px, and keyboard caps 5px. Pills and circles use 999px. There are no sharp corners in the interface.

Borders are hairlines. Public borders use the line token; admin borders use the border and border-soft tokens. Emphasis comes from a 2px brass spine on project highlights and blockquotes, or a 3px brass rail on the active admin navigation item, not from thicker borders everywhere. Celestial forms are circles: planets, avatars, play buttons, status dots, flow-step counters, and icon medallions. Controls remain rounded rectangles; do not turn every button into a pill.

### Named Rules

**The Rounded Instrument Rule.** Default panels to 18px, controls to 8–10px, and pills to 999px. If a new radius is needed, choose the nearest existing step instead of inventing a new scale.

**The Celestial Circle Rule.** Circles mean a body, avatar, play action, or status dot. Do not use circles for ordinary navigation or text buttons.

**The Hairline Border Rule.** Borders are 1px; accent spines are 2px; the admin active rail is 3px. Thick decorative borders are out of system.

## Components

### Buttons

- **Shape:** Rounded rectangles, 42px minimum height, 10px radius for public actions and 8px for admin actions. Horizontal padding is 15–17px.
- **Primary:** Public primary uses the parchment fill with ink-reverse text. Admin primary uses a warm brass gradient (`linear-gradient(135deg, #f2d492, #dfb469)`) with ink-reverse text.
- **Hover / Focus:** Public buttons lift 2px and may gain a soft parchment glow; admin buttons lift 1px and the primary gains a brass shadow. Focus is a 2px brass outline with a 3px offset, or a brass border plus 3px tinted ring on admin fields.
- **Secondary / Ghost:** Public ghost uses a translucent near-black fill with a hairline border and parchment text. Admin secondary uses Admin Raised with an Admin Border; admin ghost is transparent and fills with Admin Raised on hover. Destructive admin actions use the coral tint and border.

### Chips and Tags

- **Style:** Scene chips are 32px square with a 9px radius, transparent fill, and hairline border. Active chips take the brass tint and brass icon color. Project tags are pills with 6px × 8px padding, 11px uppercase text, and a hairline border.
- **State:** Chips toggle scene layers and use `aria-pressed`; tags are informational and never look interactive.

### Cards and Containers

- **Corner Style:** Public glass panels use 18px; the about modal uses 22px; admin cards use 16px, shrinking to 12px on small screens.
- **Background:** Public glass uses the smoked translucent fill; admin cards use Admin Surface with a subtle top-light gradient (`linear-gradient(180deg, rgba(255,255,255,0.012), transparent)`).
- **Shadow Strategy:** See Elevation & Depth. Public glass carries ambient shadow at rest; admin cards rest on borders and tonal contrast.
- **Border:** 1px hairline. Admin uses border-soft for card edges and border for interactive controls.
- **Internal Padding:** 22px for public panels, 24px for admin cards, 18px on small admin screens.

### Inputs and Fields

- **Style:** Public contact fields use an 8px radius, a 3.5% white fill, a hairline border, and 10px × 11px padding. Admin fields use an 8px radius, a near-black field fill, a stronger Admin Border, 44px minimum height, and 10px × 12px padding.
- **Focus:** Public fields shift the border to brass at 60% opacity. Admin fields use a solid brass border plus a 3px brass-tinted ring. Public focus-visible uses a 2px brass outline with 3px offset.
- **Error / Disabled:** Public errors use muted coral copy. Admin errors use a coral border, a coral ring, and inline error text; disabled fields drop to 70% opacity and a not-allowed cursor.

### Navigation

- **Public topbar:** A 62px glass bar with the brand at left, a text navigation cluster, a segmented Orbit/Galaxy switch, a locale link, and icon buttons. Nav items are 12px/600 muted; hover and active go to parchment. Icon buttons are 34px square with a 9px radius and a transparent border that appears on hover.
- **Mobile:** Below 720px the sidebar becomes a drawer with a close button; the topbar keeps the brand mark, primary nav, and locale link. Below 820px the segmented mode switch is hidden.
- **Admin sidebar:** A fixed 248px graphite rail. Items are 44px tall with an 8px radius; the active item gets a brass-tinted gradient, a brass border, and a 3px brass rail at the left edge. Below 959px it becomes an overlay drawer with a backdrop.

### Signature Components

**Orbital scene labels.** Small 26px-high pill labels with `blur(8px)`, hairline border, 11px/700 uppercase text, and a 0.055em tracking. They identify bodies without competing with the planets.

**Timeline scrubber.** A glass panel with a brass title, a large tabular date, a range input using the brass accent, and a speed select. It is an instrument, not a media player: the date is the dominant element, and the play button is a circular parchment control that turns brass while running.

**Project info panel.** A 360px glass panel with a brass kicker, a title, description, pill tags, a brass-spined highlight block, a 2 × 2 stat grid divided by hairlines, and a two-column action row. It appears with a 260ms slide-in from the right and disappears when the selection clears.

**Admin save bar.** A sticky bottom bar with a status dot (brass pending, jade saved, warning unsaved), a short status sentence, and a primary save action. It sits above content with a soft shadow and blur so the editing state is always visible.

## Do's and Don'ts

### Do:

- **Do** keep the center of the public stage open and place panels at the edges.
- **Do** use glass only over the scene or another real depth source, with the 22px blur recipe and a hairline border.
- **Do** reserve brass for orientation, active state, and one emphasis per view.
- **Do** keep uppercase labels at 10–12px with 0.055em tracking.
- **Do** use tabular numerals for stats, dates, durations, orbit indices, and metrics.
- **Do** make interactive surfaces lift 1–2px with 140–160ms transitions and settle back.
- **Do** derive case-study atmosphere from the mapped body color rather than a generic gradient.
- **Do** preserve the reduced-motion and high-contrast overrides; they are part of the system, not an optional polish.

### Don't:

- **Don't** use neon cyan or magenta glows, scan lines, dense HUD markings, or sci-fi dashboard decoration.
- **Don't** apply glassmorphism to every surface; no glass on glass and no blur without depth.
- **Don't** introduce a second typeface, a display serif, or a decorative mono as a brand voice.
- **Don't** use pure white text on pure black, saturated indigo gradients, or generic dark-SaaS card stacks.
- **Don't** use sharp corners or thick decorative borders.
- **Don't** use jade or coral as decoration, or rely on planet color alone to identify a project.
- **Don't** uppercase body copy or push labels above 12px.
