# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three confirmed audiences, often arriving from a shared link:

- **Prospective clients and collaborators** deciding whether Nian is the right person to design and build a product with them. They need to judge capability, taste, working style, and how to start a conversation.
- **Recruiters and hiring managers** assessing Nian's profile, role, skills, and availability.
- **Design and developer peers** exploring the interaction concept, the creative engineering, and how the experience was built.

Most sessions happen on desktop or mobile browsers, without prior context about the site. The 3D scene is part of the first impression, but the project content must remain usable when WebGL is unavailable.

## Product Purpose

nian.id is Nian's bilingual personal portfolio: a place to present products, systems, and creative technology work through an explorable solar-system experience. Success means a visitor quickly understands who Nian is and what they do, opens at least one project or case study, and can start a conversation without friction.

## Positioning

Most portfolios are pages you scroll. nian.id is a place you explore: projects are attached to planets in a live solar system, positions come from real JPL Horizons orbital data, and ambient audio, motion, and a simulated time machine make the site itself a demonstration of the creative engineering it claims. Bilingual case studies and the self-hosted CMS support that claim, but they are supporting capabilities rather than the differentiator.

## Operating Context

- Public experience is web-only, dark and spatial, designed for desktop and mobile browsers.
- The 3D scene requires WebGL; when initialization fails, the site must still expose all project content and say explicitly that the scene is unavailable.
- Visitors can switch between Vietnamese and English at any point. Vietnamese is the default routing language; both locales are content surfaces, not a translation afterthought.
- Nian manages content through an admin CMS at `/admin`, authorized by GitHub OAuth plus a numeric GitHub ID allowlist.
- Media is uploaded through the app to S3-compatible storage; metadata and publication state live in PostgreSQL.
- Contact happens through the on-site form, with an optional Telegram notification to the operator. There is no public phone number.
- Deployment is self-hosted (Next.js, PostgreSQL, S3-compatible storage, Caddy). Prometheus metrics are private to the Docker network and return 404 at the public gateway.

## Capabilities and Constraints

Confirmed public capabilities:

- Bilingual home experience with project selection, orbit and galaxy views, project detail panels, and an about modal.
- Case study pages with Markdown sections, optional media, and project facts (role, year, focus, status).
- A project dossier that opens from the ledger or a planet, with direct case-study and prefilled-contact actions; on mobile it is a full-screen sheet.
- Case-study previous/next navigation within the published project order and a project-specific contact entry point.
- Accessible about/contact sheets with focus trapping, Escape close, restored focus, and explicit sending/sent/error states.
- Idempotent contact submissions: a retry of the same payload with the same key never creates a second message, while reusing a key with edited content is rejected.
- Procedural ambient audio player with track switching and volume control; the tracks are generated in the browser, not streamed files.
- Timeline scrubber that moves the scene through simulated dates within the current year.
- WebGL preflight and initialization watchdog: when the scene cannot start, an explicit fallback notice appears and all project content remains available.
- Locale switching and canonical/hreflang metadata for both languages.
- Contact form with validation, signed dwell token, same-origin check, honeypot, spam scoring, and rate limits.

Confirmed technical constraints:

- Orbital positions are cached from JPL Horizons; when the cache is stale or missing, the scene falls back to approximate Kepler positions and the UI must label them as approximate.
- Distances and body sizes use a presentation scale, not a to-scale model; copy must never imply scientific scale accuracy.
- Case-study Markdown never renders raw HTML.
- Uploads accept a narrow MIME allowlist and never SVG; image limit is 12 MB, audio limit 35 MB.
- Admin authorization is re-checked on every server action and admin API route.
- Raw contact IPs are not stored; only an HMAC hash is retained.

Undecided or pending:

- Project descriptions, highlights, stats, about copy, and the quote are demo drafts and must be replaced with real content before being treated as factual.
- No real portrait, project imagery, client logo, or case-study media exists in `public/` yet.
- No formal accessibility conformance target (for example WCAG level) has been confirmed.

## Brand Commitments

- Product name: **Nian** / **nian.id**.
- Display name: **Nian Nguyen**; professional title: **Creative technologist**.
- Contact address: **hello@nian.id**.
- Public identity is built around a quiet, precise, reflective voice, but the seeded copy that expresses it is explicitly demo; written voice must be confirmed before future work treats it as binding.
- No external brand system, logo, palette, or typography commitment is binding yet.

## Evidence on Hand

- Real project list and roles, from `src/db/seed.ts`: Nian Home, Vọng, Nian ID, Signal Room, Quiet Hours.
- The same seed file contains demo-grade copy: summaries, descriptions, highlights, status labels, about lead/body/quote, stats (`5+`, `∞`), and social links. Treat all of it as placeholder or unverified.
- No testimonials, client logos, measured outcomes, press mentions, awards, or published case-study media exist in the repository. Future work must not fabricate them.
- `nasa_solar_system_babylon.html` is retained as a visual-reference artifact for comparison; the production app does not serve or import it.
- Bilingual content infrastructure, admin CMS, media pipeline, ephemeris sync, and observability are implemented and runnable.

## Product Principles

1. **The experience is the proof.** Motion, sound, orbital data, and interaction should demonstrate the craft rather than decorate a conventional portfolio.
2. **Make the complex navigable.** A first-time visitor should reach a project and understand its role, focus, and outcome without having to learn the interface first.
3. **Be honest about the model.** Label approximate ephemeris, presentation scale, and simulated time instead of implying scientific precision.
4. **Bilingual by construction.** Vietnamese and English are equal content surfaces; no locale is a fallback for a missing translation.
5. **Calm over spectacle.** The space can be dramatic, but the path to comprehension and contact stays quiet and obvious.

## Accessibility & Inclusion

- Observed public-UI provisions: skip link, visible focus styling, aria labels and live regions, keyboard shortcuts (`H`, `G`, `S`, `L`, `T`), `prefers-reduced-motion` and `prefers-contrast` overrides. Shortcuts are ignored while a sheet or the mobile dossier modal is open.
- Public sheets trap focus, close on Escape, and restore the original opener even after a nested sheet is opened and closed; every control has an accessible name; audited controls measure at least 44×44px. Document `lang` and the skip link follow client-side locale changes, and admin chrome is English.
- WebGL failure must degrade to fully available project content with an explicit message, not a blank or blocked page.
- Vietnamese diacritics must render correctly; the font stack includes a Vietnamese subset.
- Project identity cannot rely on planet color alone; labels and text must carry the same meaning.
