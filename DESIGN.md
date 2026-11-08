---
name: Nian Portfolio
description: An interactive night sky where every project is a named body in a live Solar System.
colors:
  bg: "#000000"
  surface: "#0e0e0f"
  surface-2: "#171719"
  ink: "#f4f4f2"
  muted: "#b4b4b4"
  faint: "#949494"
  line: "#232323"
  control: "#767676"
  control-edge: "#2a2a2a"
  paper: "#f1ece3"
  paper-field: "#e7e0d4"
  paper-ink: "#17140f"
  paper-muted: "#5c5347"
  paper-rule: "#d5ccbd"
  positive: "#3fc07a"
  negative: "#e5566f"
  warning: "#e5b85e"
  body-sun: "#f6b84c"
  body-earth: "#4e89bb"
  body-mars: "#ad5837"
  body-jupiter: "#b99571"
  body-saturn: "#c4aa6b"
typography:
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(2.6rem, 5vw, 4.4rem)"
    fontWeight: 400
    lineHeight: 0.98
    letterSpacing: "-0.03em"
  folio-title:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(2rem, 2.6vw, 2.75rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.025em"
  deck:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(1.15rem, 1.5vw, 1.45rem)"
    fontWeight: 300
    lineHeight: 1.35
  body:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.6
  ui:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
  meta:
    fontFamily: "Be Vietnam Pro, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.35
spacing:
  gutter: "clamp(20px, 2.6vw, 56px)"
  rail: "64px desktop / 56px mobile"
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
---

# Design System: Nian Portfolio — Open Sky (v3, vertical slice)

## Overview

**North Star: "Open Sky".** The universe _is_ the page. A full-bleed live Solar System fills the
viewport under a solid 64px rail; the hero copy is an editorial layer composed into the sky's empty
upper-left field; five project names form a typographic legend along the bottom edge. Selecting a
project flies the camera to that body — reframed inside the _usable_ rectangle left over after the
A1 paper folio docks to the right edge — and opens the project dossier as a bone-paper document
laid over the night sky.

The design replaces the previous "Night Atlas" split (hero band + ledger column + plate widget).
The scene is no longer a widget beside content; it is the stage the content floats on.

**Key characteristics**

- True black `#000` ground; the interface is a thin editorial layer, not panels.
- One second material: **A1 warm paper** `#f1ece3` — the dossier, and later the about/contact
  sheets, read as documents laid over the sky. A2 dark (`#1a1a1d`) exists as a reference variant,
  not the default.
- Display face: **Newsreader** (Latin + Vietnamese, optical size axis), weight 400, tracking
  −0.03em, leading 0.98 — set large (up to 4.4rem). Text face: **Be Vietnam Pro**, body 17px.
- Project body colours are data marks only (8px dots, the highlight mark, the progress line).
  No accent colour exists in the chrome.
- Motion: one camera flight per selection, 320–700ms (distance-adaptive), `easeInOutCubic`,
  transform/opacity only, `prefers-reduced-motion` cuts travel and keeps content.

## The two-material rule

The night sky and its chrome are **void**: black, thin, quiet. Anything the visitor _reads for
long_ — the project folio now, the about/contact sheets later — is **paper**: warm bone, dark ink,
1px rules only inside tables and the sticky action boundary. Never mix: no paper-coloured text on
void, no glass, no gradient, no shadow at rest (floating sheets keep one soft shadow).

## Layout

### Desktop (≥900px)

- `.atlas` is a fixed viewport grid: `64px` rail + stage.
- **Rail**: wordmark (Newsreader), three text links (Work/About/Contact), availability, locale.
  No border; the sky starts below it.
- **Stage**: the Babylon canvas full-bleed; the SSR **static plate** behind it (visible while
  loading and whenever WebGL cannot run); five sky labels (project titles only); the scene status
  (bottom-left); three 44px round controls (sound/time/settings) with popovers (bottom-right).
- **Hero overlay**: upper-left, `top clamp(40px, 9vh, 96px)`, width `min(720px, 56vw)`.
  h1 ≤2 lines at ≤22ch; deck (heroAccent) 24px; intro 17px/52ch; primary "Khám phá quỹ đạo"
  (enters exploration — never zooms or opens a project) + a text link to the first project.
- **Sky index**: a bottom legend, five 44px items (dot, title, role · year); the active item gets
  the body-colour underline. It is the keyboard path to project selection; hover/focus lights the
  body's sky label.
- **Folio**: docks right, `clamp(400px, 34vw, 480px)`, full height, paper, header pager
  (prev/next) + close, scrollable content, actions anchored at the foot. While it is open the
  hero, index and controls are `inert`.

### Camera contract

- The scene exposes `setSafeArea({left,top,right,bottom})`; the folio reserves its width.
- `focusBody` frames the body's **visual hierarchy bounds** (mesh, rings, corona, atmosphere —
  the max half-extent, cached) at a projected diameter of `clamp(0.30 × usableMin, 190, 260px)`
  centred in the usable rect. The screen offset is world-per-pixel-derived; signs verified on
  screen.
- The flight is an explicit tween (320–700ms distance-adaptive). **Targets never linger**: any
  `pointerdown`/`wheel` on the canvas cancels the flight; a new selection replaces it; reset
  returns to the composed system view. The reset composes the system right/down
  (≤130px, ≤72px) so the hero owns the upper-left field.

### Mobile (<900px)

A scroll document, sky-first visually (the plate ordered above the hero; the DOM keeps the hero
first for the tab order): sky `clamp(300px, 44svh, 400px)` → hero → index hint + rows (56px).
The folio is a **bottom sheet at 78svh** (`role=dialog`, focus trap, `useDialog`), expandable to
full-screen by button, sky strip visible above; nested contact suspends its trap exactly as the
previous dossier did.

## Fallback ladder

1. **JS off**: the SSR static plate renders orbit guides from the same presentation-scale math
   with five project links; dead client controls are hidden.
2. **WebGL unavailable / watchdog**: `sceneState=error` — the plate stays, the notice
   (`.scene-note.is-error`, `role=alert`) shows with "Thử lại" remounting the canvas.
3. **Context lost**: Babylon restores the GL context; the scene surfaces lost/restored to swap
   the plate in and out. The status never claims "live" while the plate is up.
4. **Ephemeris stale**: Kepler approximate positions, labelled "Chế độ gần đúng"; the plate is
   geometry-from-elements, positions-from-samples — never a claimed-accurate orbit path.

## A11y contract

- Focus order: skip link → rail → hero → scene controls → sky index → folio; the folio heading
  receives focus on open/switch; Escape returns focus to the invoking index item (deferred past
  commit because the index is inert until the folio unmounts).
- All interactive targets ≥44×44; visible 2px focus; the scene canvas is `tabIndex=-1` with
  `role=img`; the index is the keyboard object model for the sky.
- Sky text carries a 0.9 text-shadow and the status a flat scrim for contrast over stars.
- `prefers-reduced-motion`: camera cut, no entrance animations, ambient scene frozen.
- `prefers-contrast: more`: raises muted/faint and paper-rule tokens.

## Do's and Don'ts

### Do

- Keep the scene full-bleed; compose type into its void.
- Use the body colours only as data marks.
- Keep every control functional: sound/time/settings populators wire the existing audio, time
  machine, layer, rotation and view state.
- Verify camera framing with `data-sky-bounds` + screenshots at 1440/1280/390/320.

### Don't

- Don't reintroduce the hero band, the ledger column, the glass, gradients, glows, uppercase
  tracked labels, or icon-topped cards.
- Don't let the folio cover the framed body or the actions.
- Don't add a second floating layer over the folio.
- Don't report "live" positions from the static plate or imply scientific scale.
