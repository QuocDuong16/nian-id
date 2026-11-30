# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Three confirmed audiences, often arriving from a shared link:

- **Prospective clients and collaborators** deciding whether Nian is the right person to design and build a product with them. They need to judge capability, taste, working style, and how to start a conversation.
- **Recruiters and hiring managers** assessing Nian's profile, role, skills, and availability.
- **Design and developer peers** exploring the editorial architecture, procedural Web Audio, and full-stack CMS craft.

## Product Purpose

nian.id is Nian's bilingual personal portfolio: an editorial dossier and paper index presenting products, design systems, and creative technology work. Success means a visitor quickly understands who Nian is and what they do, explores projects via the index ledger and case-study essays, and can start a conversation without friction.

## Positioning

Instead of heavy WebGL scenes or generic SaaS-style cards, nian.id behaves like a calm, tactile print edition on the web: warm bone paper (`#f1ece3`), Newsreader & Be Vietnam Pro typography, instant pure-CSS `:has()` plate previews, procedural Web Audio synthesized directly in the browser, and deep bilingual case studies backed by a self-hosted PostgreSQL CMS.

## Operating Context

- Public experience is web-only, warm bone paper, designed for desktop and mobile browsers with zero GPU/WebGL dependencies.
- Visitors can switch between Vietnamese and English at any point (`VI` is the default routing language); both locales are equal content surfaces.
- Nian manages content through an editorial paper admin CMS at `/admin`, authorized by GitHub OAuth plus a numeric GitHub ID allowlist.
- Media is uploaded through the app to S3-compatible storage; metadata and publication state live in PostgreSQL.
- Contact happens through the on-site drawer form, with an optional Telegram notification to the operator.

## Capabilities and Constraints

Confirmed public capabilities:

- Bilingual index ledger with category filtering (`All`, `Product`, `Design`, `Creative code`) and pure-CSS `:has()` plate preview switching on desktop.
- Long-form case study essay pages with reading progress indicator, sticky facts rail, numbered TOC, Markdown sections, optional CMS media/cover plates, and previous/next pagination.
- Persistent masthead with procedural Web Audio ambient player (track selection, play/pause, volume) and locale switcher that preserves the active route.
- Accessible about modal and right-docked contact drawer with focus trapping, Escape close, restored focus, and explicit sending/sent/error states.
- Idempotent contact submissions with validation, signed form token, same-origin check, honeypot, spam scoring, and rate limits.
- Canonical and hreflang metadata for both languages.

Confirmed technical constraints:

- Case-study Markdown never renders raw HTML (`skipHtml`).
- Uploads accept a narrow MIME allowlist and never SVG; image limit is 12 MB, audio limit 35 MB.
- Admin authorization is re-checked on every server action and admin API route.
- Raw contact IPs are not stored; only an HMAC hash is retained.

## Design Principles

1. **Calm over spectacle.** No WebGL overhead or decorative animations; typography, spacing, and 1px rules carry the experience.
2. **Instant legibility.** Visitors understand who Nian is and can inspect every project immediately without learning a custom navigation UI.
3. **Bilingual by construction.** Vietnamese and English are equal content surfaces; no locale is a fallback for a missing translation.
4. **Honest craft.** Procedural audio, pure-CSS previews, and self-hosted publishing serve the work directly.

## Accessibility & Inclusion

- Skip link, visible focus styling, aria labels and live regions, `prefers-reduced-motion` and `prefers-contrast` overrides.
- Public sheets trap focus, close on Escape, and restore focus; every audited control measures at least `44×44px`.
- Document `lang` and the skip link follow client-side locale navigation; admin chrome stays English.
- Vietnamese diacritics render cleanly via the Vietnamese subsets of Newsreader and Be Vietnam Pro.
