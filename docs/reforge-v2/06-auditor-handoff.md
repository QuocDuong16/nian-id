# Phase G — Auditor handoff

## Repository and revision

| Item | Value |
| --- | --- |
| Repository | `/home/niand/Workspace/nian-id` |
| Authoritative remote | `origin` — `ssh://git@git.niand.io.vn/coyote/nian-id.git` (secondary: `github`) |
| Base branch | `main` |
| Base HEAD | `887cc845807f2c2f296a6c33da520b930c561355` |
| Feature branch | `reforge-v2/night-atlas` |
| Code commit under review | `212d90226da89c535e587e39e6a206baf91e35ea` |
| Handoff (docs) commit | the branch HEAD that contains this file; see `git log -1 --format=%H` |
| Push / PR | **None.** Nothing was pushed, merged, deployed, or force-pushed. |
| CI | **Not run for this commit.** No push was performed. Local build/lint/typecheck/unit/E2E results are below; CI remains to be verified for the exact final HEAD. |

## Scope

Changed routes / workflows:

- `/{locale}` home: new Night Atlas layout (masthead, full-width title band, project ledger, live plate, flat console, dossier).
- `/{locale}/work/{slug}`: rebuilt case study (facts rail, section index, pull quote, previous/next, project contact CTA).
- About and contact sheets: new accessibility behaviour and true-black sheet design.
- 404: reframed to the new system.
- `/admin` and every protected admin screen: presentation/IA only (shell, dashboard, lists, forms, login).
- `/api/contact`, `/api/admin/media/uploads`, auth, schema, migrations, observability: **untouched**.

Changed modules (high level):

- Presentation: `src/app/globals.css`, `src/app/admin/admin.css`, `src/app/layout.tsx`, `src/app/not-found.tsx`, `src/app/[locale]/work/[slug]/page.tsx`.
- Public components: `src/features/portfolio/portfolio-experience.tsx`, `about-modal.tsx`, `use-dialog.ts`, `case-study-contact.tsx`, `src/features/contact/contact-panel.tsx`.
- Scene: `src/features/universe/scene/create-universe.ts`, `src/features/universe/ui/babylon-canvas.tsx`.
- Data read (additive): `src/server/repositories/portfolio.ts` (`getPublishedProjectIndex`).
- Admin presentation: `src/features/admin/ui.tsx`, admin pages' header props, `src/app/admin/login/page.tsx`, admin CSS.
- Tests/config: `e2e/portfolio.spec.ts`, `playwright.config.ts`.
- Knowledge: `DESIGN.md`, `PRODUCT.md`, `docs/reforge-v2/*`, Serena memories.

## Business invariants

Read `04-business-invariants.md` for the full contracts. The critical ones:

1. Selected project and dossier always refer to the same `bodyKey`/project; an unmapped body shows no dossier and a notice.
2. Contact success is shown only after a 2xx; typed input survives failure; duplicate submit is disabled; the signed `formToken` is preserved; the project prefill is not reused across projects.
3. Only published case studies resolve; Markdown uses `skipHtml`; previous/next comes from the published index; the contact sheet is prefilled with the project.
4. Locale, scene status (live vs approximate, presentation scale), and UTC timeline semantics are preserved.
5. The admin remains authorization-gated by `requireAdmin()`; all server actions and API contracts are unchanged.

## Actual diff summary

`git diff 887cc84..212d902 --stat` (37 files, +4768 / −3932):

- Two full stylesheet replacements (public and admin), the bulk of the line count.
- Public home and case study rebuilt; about/contact sheets rewritten.
- Scene camera framing and label placement adjusted for the new plate; WebGL preflight/watchdog added.
- Additive repository read for case-study neighbours.
- Admin markup limited to removing eyebrows, metric/quick-action structure, and presentation classes; no action/auth/schema changes.
- Tests: E2E suite expanded from 3 to 10 tests (22 project runs with two device profiles); Playwright base URL is env-configurable and uses `localhost`.

Deliberate trade-offs:

- The universe is no longer full-bleed on desktop: it occupies the plate beside the ledger. This buys contrast, legibility, and a phone layout that exposes the work without a drawer.
- The scene camera now derives its framing from the plate aspect and prioritizes mapped project labels; outer non-project labels may be culled when they collide.
- The hero remains CMS-driven, so the two-line headline guideline is not enforceable for arbitrary production copy. The seeded demo copy renders in two lines on desktop and three at 390px.
- The dossier overlays the right side of the console while open; the audio transport remains on the left and the dossier is the active task.
- Mobile secondary console controls are a single horizontal scroll row to keep the scene visible; they are not hidden.

## Test inventory

Commands and results are in `05-verification.md`. Summary:

| Layer | Status |
| --- | --- |
| TypeScript | RUN & PASSED |
| ESLint | RUN & PASSED |
| Unit tests | RUN & PASSED — 47/47, 725 assertions |
| Production build | RUN & PASSED |
| E2E (Chromium + Pixel 7) | RUN & PASSED — 22/22 against the production build |
| Real contact persistence | RUN & PASSED — 2 submissions, DB rows verified and cleaned |
| Contact failure preservation | RUN & PASSED (HTTP 500 interception) |
| WebGL fallback | RUN & PASSED after fix |
| Responsive overflow 320–1440 | RUN & PASSED |
| Admin authenticated visual pages | RUN & PASSED (9 desktop + 2 mobile; local test allowlist) |
| Admin server actions | CODE-REVIEWED ONLY / NOT EXERCISED |
| Admin media upload | BLOCKED — S3/RustFS for this app not running locally |
| Manual screen reader | NOT RUN |
| CI | NOT RUN |
| Independent audit | PENDING — this handoff |

Mocked vs real: every E2E test uses the real backend except the deliberate HTTP-500 contact-error test. The real contact test writes to a disposable local PostgreSQL database and verifies the row.

## Visual artifacts

Untracked local artifacts (not committed, to avoid large binaries):

- Baseline: `.taste-skill/before/` — home 1440/768/390, case study 1440/390, admin login 1440.
- Final: `.taste-skill/final/` — home 1440/1280/1024/768/430/390/360/320; selected dossier 1440/390; about 1440; contact 1440/390; case study 1440/390; admin login 1440/390.
- Admin authenticated: `.taste-skill/final/admin-*.png`, `admin-project-editor-1440.png`, `admin-final-1440.png`.
- Context for every capture: public pages use the seeded real database, no mocked APIs, theme = Night Atlas dark; the scene payload is “approximate” because no JPL ephemeris run exists in the seed DB. Admin captures use a local process-only allowlist ID and a signed session; they are not production auth evidence.

## Known issues / unverified scenarios

- **Independent review is pending.** The builder does not self-approve.
- CI has not run for `212d902` or the handoff HEAD. No push was performed.
- Admin server actions were not exercised in a browser. The diff audit shows no changes to `actions.ts`, `auth.ts`, the upload API, schema, or repositories, but this is not a functional admin test.
- Media upload is not end-to-end tested locally because the app's S3/RustFS service is not running.
- Manual screen-reader verification was not possible; keyboard/focus/name/contrast checks were programmatic.
- The local database is seeded demo content. Production content is not migrated. The seeded `heroTitle`/`heroAccent`, project summaries, highlights, stats, and quote remain demo copy.
- No real project imagery exists; case-study media only renders CMS-provided assets. The design does not depend on imagery.
- The ephemeris payload is approximate in the seed; the live JPL path was not exercised with a real sync.
- The rate-limit 429 path is not covered by browser E2E; only the 500 error path is. The server rate-limit logic is untouched.
- `.impeccable/design.json` may be stale relative to the new `DESIGN.md`; it was not regenerated.
- The admin mobile drawer was not opened in the screenshot pass; its existing focus-trap code was not modified, but it was not re-verified visually.

## Explicit questions for the Auditor

1. Does the contact flow actually preserve every typed field on failure, disable duplicate submit, and show success only after the server persists the row? Verify against a disposable database, including a 429 and a concurrent double-submit.
2. Can a stale dossier appear for an unmapped body, after a locale change, or after switching the view mode? Verify selection, dossier data, and case-study href agree.
3. Does the case-study page resolve only published projects, keep Markdown HTML disabled, and produce correct previous/next links from the published order?
4. Are all admin actions, upload routes, and authorization checks unchanged and still enforced? Review the diff and run at least one mutation per area in an environment with real OAuth/allowlist credentials.
5. Does the WebGL preflight/watchdog leave no zombie scene or controller after a timeout, and does the page remain fully usable with project content?
6. Does the visual system match `DESIGN.md` at 320/390/768/1024/1440, with reduced motion and high contrast? Are there hidden actions, clipped labels, or touch targets under 44px on primary controls?
7. Is the production CMS content (hero copy, project copy, availability, stats) reviewed and updated for the new layout, or explicitly accepted as demo?
8. Is the final HANDOFF HEAD’s CI green, and does the build in CI use the same `localhost`/origin assumptions for contact E2E?

## How to review

Start from source and contracts, not the builder’s conclusions. Run `bun run check`, `bun run build`, and the E2E suite against the production server with `E2E_BASE_URL` and `E2E_DATABASE_URL`. Compare `DESIGN.md` and `04-business-invariants.md` with the implementation. Report findings with ID, severity, evidence, root cause, fix commit, regression test, and status.
