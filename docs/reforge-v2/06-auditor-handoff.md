# Phase G — Auditor handoff

## Repository and revision

| Item                     | Value                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository               | `/home/niand/Workspace/nian-id`                                                                                                                                                                                                                                                                                                                                |
| Authoritative remote     | `origin` — `ssh://git@git.niand.io.vn/coyote/nian-id.git` (secondary: `github`)                                                                                                                                                                                                                                                                                |
| Base branch              | `main`                                                                                                                                                                                                                                                                                                                                                         |
| Base HEAD                | `887cc845807f2c2f296a6c33da520b930c561355`                                                                                                                                                                                                                                                                                                                     |
| Feature branch           | `reforge-v2/night-atlas`                                                                                                                                                                                                                                                                                                                                       |
| Code commit under review | `a70308f0ca8e2be3869949ea9b82e8c0a9005487`, `da2613518ebb40ede7b29148a7ead2e08878ab78`, `dd5b01b89fbba657e55748164a59390708106e84`, and `f43c6005882ff7eb95c1e1e18d83576d39588c1b` (second-audit, idempotency and standalone-E2E fixes; parent `39b3c89e59c2c24564406e9c44f6da98b5456a5f`; original transformation `212d90226da89c535e587e39e6a206baf91e35ea`) |
| Handoff (docs) commit    | the branch HEAD that contains this file; see `git log -1 --format=%H`                                                                                                                                                                                                                                                                                          |
| Push / PR                | **None.** Nothing was pushed, merged, deployed, or force-pushed.                                                                                                                                                                                                                                                                                               |
| CI                       | **Not run for this commit.** No push was performed. Local build/lint/typecheck/unit/E2E results are below; CI remains to be verified for the exact final HEAD.                                                                                                                                                                                                 |

## Scope

Changed routes / workflows:

- `/{locale}` home: new Night Atlas layout (masthead, full-width title band, project ledger, live plate, flat console, dossier).
- `/{locale}/work/{slug}`: rebuilt case study (facts rail, section index, pull quote, previous/next, project contact CTA).
- About and contact sheets: new accessibility behaviour and true-black sheet design.
- 404: reframed to the new system.
- `/admin` and every protected admin screen: presentation/IA only (shell, dashboard, lists, forms, login).
- `/api/contact`: now accepts an optional idempotency key, stores it on the message with a unique index, deduplicates same-payload replays and rejects key reuse with a changed payload. The public contact client sends a key per distinct payload. `/api/admin/media/uploads`, auth, and observability are untouched; the only schema change is the additive nullable `contact_messages.idempotency_key` plus its unique index.

Changed modules (high level):

- Presentation: `src/app/globals.css`, `src/app/admin/admin.css`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/app/[locale]/work/[slug]/page.tsx`.
- Public components: `src/features/portfolio/portfolio-experience.tsx`, `about-modal.tsx`, `document-chrome.tsx`, `use-dialog.ts`, `case-study-contact.tsx`, `src/features/contact/contact-panel.tsx`.
- Contact data: `src/app/api/contact/route.ts`, `src/db/schema/index.ts`, `src/db/migrations/0001_familiar_killraven.sql`.
- Scene: `src/features/universe/scene/create-universe.ts`, `src/features/universe/ui/babylon-canvas.tsx`.
- Data read (additive): `src/server/repositories/portfolio.ts` (`getPublishedProjectIndex`).
- Admin presentation: `src/features/admin/ui.tsx`, admin pages' header props, `src/app/admin/login/page.tsx`, admin CSS.
- Tests/config: `e2e/portfolio.spec.ts`, `playwright.config.ts`, `scripts/start-e2e-server.mjs`.
- Knowledge: `DESIGN.md`, `PRODUCT.md`, `docs/reforge-v2/*`, Serena memories.

## Business invariants

Read `04-business-invariants.md` for the full contracts. The critical ones:

1. Selected project and dossier always refer to the same `bodyKey`/project; an unmapped body shows no dossier and a notice.
2. Contact success is shown only after a 2xx; typed input survives failure; duplicate submit is disabled; the signed `formToken` is preserved; the project prefill is not reused across projects. A captured same-payload replay with the same idempotency key returns 201 without a second row; a changed payload with the same key returns 409.
3. Only published case studies resolve; Markdown uses `skipHtml`; previous/next comes from the published index; the contact sheet is prefilled with the project.
4. Locale, scene status (live vs approximate, presentation scale), and UTC timeline semantics are preserved.
5. The admin remains authorization-gated by `requireAdmin()`; all server actions and API contracts are unchanged.

## Actual diff summary

`git diff 887cc84..39b3c89 --stat` (43 files, +5270 / −3977; the audit-fix commit `39b3c89` itself is 22 files, +952 / −693):

- Two full stylesheet replacements (public and admin), the bulk of the line count.
- Public home and case study rebuilt; about/contact sheets rewritten.
- Scene camera framing and label placement adjusted for the new plate; WebGL preflight/watchdog added.
- Additive repository read for case-study neighbours.
- Admin markup limited to removing eyebrows, metric/quick-action structure, and presentation classes; no action/auth/schema changes.
- Tests: E2E suite expanded from 3 to 24 tests (48 project runs with two device profiles), including axe, 44px geometry, locale chrome, admin 404, 429 preservation and 320–1440 overflow; Playwright base URL is env-configurable and uses `localhost`.

Deliberate trade-offs:

- The universe is no longer full-bleed on desktop: it occupies the plate beside the ledger. This buys contrast, legibility, and a phone layout that exposes the work without a drawer.
- The scene camera now derives its framing from the plate aspect and prioritizes mapped project labels; outer non-project labels may be culled when they collide.
- The hero remains CMS-driven, so the two-line headline guideline is not enforceable for arbitrary production copy. The seeded demo copy renders in two lines on desktop and three at 390px.
- The dossier overlays the right side of the console while open; the audio transport remains on the left and the dossier is the active task.
- Mobile secondary console controls are a single horizontal scroll row to keep the scene visible; they are not hidden.

## Test inventory

Commands and results are in `05-verification.md`. Summary:

| Layer                                 | Status                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| TypeScript                            | RUN & PASSED                                                                                          |
| ESLint                                | RUN & PASSED                                                                                          |
| Unit tests                            | RUN & PASSED — 47/47, 725 assertions                                                                  |
| Production build                      | RUN & PASSED                                                                                          |
| E2E (Chromium + Pixel 7)              | RUN & PASSED — 48/48 against the standalone production artifact                                       |
| Real contact persistence              | RUN & PASSED — UI row verified; same-key replay 201 deduplicated; changed-payload replay 409; one row |
| Contact idempotency                   | RUN & PASSED — nullable unique key, same-payload replay 201, changed-payload 409, one row             |
| Contact migration                     | RUN & PASSED — `0001_familiar_killraven.sql` applied locally                                          |
| Contact failure preservation          | RUN & PASSED (HTTP 500 and 429 interception)                                                          |
| Nested mobile dossier + contact       | RUN & PASSED — one modal, Escape closes contact only, original ledger row restored                    |
| Locale chrome                         | RUN & PASSED — home VI↔EN and case study, `html[lang]` + skip link, reload                            |
| Skip link / canvas tab order          | RUN & PASSED — first Tab is the skip link; main is focusable                                          |
| 404 locale / admin `lang` / admin 404 | RUN & PASSED                                                                                          |
| Audio failure / double submit         | RUN & PASSED                                                                                          |
| Mobile shortcut guard                 | RUN & PASSED — `g`/`t`/`h` ignored while the dossier modal is open                                    |
| 44px control geometry                 | RUN & PASSED — eight control groups at 390 and 1440                                                   |
| Axe WCAG A/AA                         | RUN & PASSED — zero violations on seven rendered states                                               |
| Mobile form controls                  | RUN & PASSED — computed 16px at 390 (WebKit not run)                                                  |
| Reduced-motion scene freeze           | RUN & PASSED — identical plate screenshots 1.2s apart                                                 |
| WebGL fallback                        | RUN & PASSED after fix                                                                                |
| Responsive overflow 320–1440          | RUN & PASSED on home and case study                                                                   |
| Admin authenticated visual pages      | RUN & PASSED (9 desktop + 2 mobile; local test allowlist)                                             |
| Admin server actions                  | CODE-REVIEWED ONLY / NOT EXERCISED                                                                    |
| Admin media upload                    | BLOCKED — S3/RustFS for this app not running locally                                                  |
| Manual screen reader                  | NOT RUN                                                                                               |
| CI                                    | NOT RUN — workflow now builds and runs production E2E                                                 |
| Independent audit                     | First and second reviews NO-GO; fixes implemented; **re-audit pending**                               |

Mocked vs real: every E2E test uses the real backend except the deliberate HTTP-500/429 contact-error tests and the
double-submit request counter. The real contact test writes to a disposable local PostgreSQL database and verifies the row.
Axe runs against the real rendered pages, not fixtures.

## Visual artifacts

Untracked local artifacts (not committed, to avoid large binaries):

- Baseline: `.taste-skill/before/` — home 1440/768/390, case study 1440/390, admin login 1440.
- Final: `.taste-skill/final/` — home 1440/1280/1024/768/430/390/360/320; selected dossier 1440/390; about 1440; contact 1440/390; case study 1440/390; admin login 1440/390.
- Admin authenticated: `.taste-skill/final/admin-*.png`, `admin-project-editor-1440.png`, `admin-final-1440.png`.
- Context for every capture: public pages use the seeded real database, no mocked APIs, theme = Night Atlas dark; the scene payload is “approximate” because no JPL ephemeris run exists in the seed DB. Admin captures use a local process-only allowlist ID and a signed session; they are not production auth evidence.

## First audit findings — builder response

The first independent audit reviewed `fd1abfd` (code `212d902`) and issued **NO-GO**. All ten findings were reproduced or
accepted, fixed, and covered by tests or configuration changes:

| ID   | Severity | Status                             | Resolution                                                                                                                                                                                                                                                                                              |
| ---- | -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F-01 | P1       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Suspended dossier trap with `restoreFocus:false`, reference-counted scroll lock, top-only Escape, and an opener retained across the session. 390px E2E passes: one dialog, contact closes alone, dossier remains, focus returns to “Trao đổi”, then to the original ledger row when the dossier closes. |
| F-02 | P2       | FIXED                              | `bun run format`; `format:check` and `bun run check` pass.                                                                                                                                                                                                                                              |
| F-03 | P2       | FIXED                              | Canvas `tabIndex=-1` after `attachControl`; first Tab is the skip link.                                                                                                                                                                                                                                 |
| F-04 | P2       | FIXED-IN-CODE (CI not run)         | CI `.env` uses `APP_URL=http://localhost:3000`; the E2E step exports `E2E_DATABASE_URL` for the DIND Postgres. Local real-backend E2E with the same variables passes. A CI runner is still required to prove the green job.                                                                             |
| F-05 | P3       | FIXED                              | Nav outside a focusable `<main id="main-content" tabIndex={-1}>`; skip-link E2E passes; admin/login/404 mains focusable.                                                                                                                                                                                |
| F-06 | P3       | FIXED                              | Admin `lang="en"`; login copy translated to English; pathname-derived skip link is English on admin routes. E2E asserts both.                                                                                                                                                                           |
| F-07 | P3       | FIXED                              | Locale-aware 404 reads `x-portfolio-locale`; admin 404 reads `x-portfolio-admin`; public and admin copy/links match the context. E2E covers both.                                                                                                                                                       |
| F-08 | P3       | FIXED                              | Audio playback errors are caught; toast + reset state; AudioContext-throws E2E has no page error.                                                                                                                                                                                                       |
| F-09 | P3       | FIXED                              | Synchronous `inFlightRef` guard; two `requestSubmit()` calls produce one POST.                                                                                                                                                                                                                          |
| F-10 | P3       | FIXED                              | Console accessible name is “Điều khiển cảnh và nhạc” / “Scene and music controls”.                                                                                                                                                                                                                      |
| D1   | P2 risk  | FIXED                              | Ambient scene freezes under `prefers-reduced-motion`; identical plate screenshots 1.2s apart.                                                                                                                                                                                                           |
| D2   | P2 risk  | FIXED                              | Label sizes cached and remeasured after fonts load; no GPU/mobile FPS measurement yet.                                                                                                                                                                                                                  |

Not resolved in this environment: admin mutation/upload runtime proof, manual screen reader, Firefox/WebKit, real
GPU/mobile FPS, live ephemeris, production content. The 429 UI path is now covered by E2E; the real 429 limit was
exercised manually by the reviewer. These remain open risks in `07-release-readiness.md`.

## Second review findings — builder response

The second review of `29f234a` issued **NO-GO** with four P2 findings, three P3 findings, and four risks. All confirmed
findings are fixed and regression-tested; the full evidence is in `08-second-audit-response.md`.

| ID   | Severity | Status                             | Resolution / regression                                                                   |
| ---- | -------- | ---------------------------------- | ----------------------------------------------------------------------------------------- |
| R-01 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | `DocumentChrome` syncs `lang` and skip link on client navigation; home and case study E2E |
| R-02 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Shortcut guard while the mobile dossier is a modal; `g/t/h` E2E                           |
| R-03 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Opener retained across suspended sheets; ledger row restored after dossier close          |
| R-04 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Eight controls ≥44×44 at 390 and 1440; mobile meta row scrolls                            |
| R-05 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Admin skip link and admin 404 in English                                                  |
| R-06 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Axe WCAG A/AA zero violations on seven states                                             |
| R-07 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Missing suite assertions added; admin authenticated pages remain manual                   |
| H-01 | risk     | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Contact idempotency key, unique index, replay dedupe and 409 conflict; real E2E           |
| H-02 | risk     | FIXED                              | E2E rate-limit cleanup scoped to the test’s own `client_hash`                             |
| H-03 | risk     | FIXED-IN-CODE, PARTIAL EVIDENCE    | Contact/admin fields 16px on mobile; WebKit not run                                       |
| H-04 | risk     | FIXED-IN-CODE, CI NOT RUN          | CI runs `bun run build` and production E2E                                                |

## Known issues / unverified scenarios

- **Independent review is pending re-submission.** Both reviews issued NO-GO; R-01…R-07 and the first-audit findings are implemented and verified by the builder, but the auditor has not re-reviewed the new fix commits. The builder does not self-approve.
- CI has not run for `a70308f`/`da26135`/`dd5b01b` or the handoff HEAD. No push was performed. The workflow now builds and starts the production E2E server.
- Admin server actions were not exercised in a browser. The diff audit shows no changes to admin `actions.ts`, `auth.ts`, the upload API, or admin repositories, but this is not a functional admin test. The only schema change is the additive contact idempotency column/index.
- Media upload is not end-to-end tested locally because the app's S3/RustFS service is not running.
- Manual screen-reader verification was not possible; keyboard/focus/name/contrast checks are programmatic and axe WCAG A/AA passes.
- The local database is seeded demo content. Production content is not migrated. The seeded `heroTitle`/`heroAccent`, project summaries, highlights, stats, and quote remain demo copy.
- No real project imagery exists; case-study media only renders CMS-provided assets. The design does not depend on imagery.
- The ephemeris payload is approximate in the seed; the live JPL path was not exercised with a real sync.
- The 429 UI path is covered by browser E2E with an intercepted response; the server rate-limit logic is untouched. The reviewer exercised the real 429 limit manually.
- Contact idempotency is implemented in `dd5b01b`: the key is nullable for backward compatibility, a unique index enforces one row per key, and the E2E replay test proves 201 dedupe and 409 conflict. The migration `0001_familiar_killraven.sql` must be applied before the code is deployed.
- WebKit/iOS auto-zoom was mitigated with 16px mobile fields and asserted in Chromium; WebKit itself was not available.
- `.impeccable/design.json` may be stale relative to the new `DESIGN.md`; it was not regenerated.
- The admin mobile drawer was not opened in the screenshot pass; its existing focus-trap code was not modified, but it was not re-verified visually.

## Explicit questions for the Auditor

1. Does the contact flow actually preserve every typed field on failure, disable duplicate submit, and show success only after the server persists the row? Verify against a disposable database, including a 429 and a concurrent double-submit.
2. Can a stale dossier appear for an unmapped body, after a locale change, or after switching the view mode? Verify selection, dossier data, and case-study href agree.
3. Does the case-study page resolve only published projects, keep Markdown HTML disabled, and produce correct previous/next links from the published order?
4. Are all admin actions, upload routes, and authorization checks unchanged and still enforced? Review the diff and run at least one mutation per area in an environment with real OAuth/allowlist credentials.
5. Does the WebGL preflight/watchdog leave no zombie scene or controller after a timeout, and does the page remain fully usable with project content?
6. Does the visual system match `DESIGN.md` at 320/390/768/1024/1440, with reduced motion and high contrast? Are there hidden actions, clipped labels, or touch targets under 44px? The audited control groups now measure ≥44×44 at 390 and 1440; range inputs were not included in that assertion.
7. Is the production CMS content (hero copy, project copy, availability, stats) reviewed and updated for the new layout, or explicitly accepted as demo?
8. Is the final HANDOFF HEAD’s CI green, and does the build in CI use the same `localhost`/origin assumptions for contact E2E?
9. Does the locale switch update `html[lang]` and the skip link on home and case study without a reload, and does a reload preserve the state?
10. With the mobile dossier open, are `g/t/h/s/r/o/l` ignored, and does closing the dossier after opening/closing contact restore the original ledger row?
11. Does axe still report zero WCAG A/AA violations on home, dossier, contact, about, case study, 404 and admin login after the accessibility markup changes?
12. Does the CI integration job build, stage and run the standalone artifact with `E2E_PRODUCTION=1`, rather than falling back to `next dev` or an unsupported `next start`?
13. Does a captured contact request replayed with the same idempotency key return 201 without a second row or notification, and does the same key with a changed payload return 409? Confirm the migration is additive and existing `NULL` keys remain valid.

## How to review

Start from source and contracts, not the builder’s conclusions. Run `bun run db:migrate`, `bun run check`, `bun run build`, and the E2E suite against the production server with `E2E_BASE_URL` and `E2E_DATABASE_URL`. Compare `DESIGN.md` and `04-business-invariants.md` with the implementation. Report findings with ID, severity, evidence, root cause, fix commit, regression test, and status.
