# Phase F — Verification ledger

## Environment

| Item | Value |
| --- | --- |
| Base branch / HEAD | `main` / `887cc845807f2c2f296a6c33da520b930c561355` |
| Feature branch | `reforge-v2/night-atlas` |
| Database | PostgreSQL 18.6 container on `127.0.0.1:55432`, migrated and seeded (`nian_id`) |
| Production build | `bun run build`; served with `next start -p 3101`, `APP_URL=http://localhost:3101` |
| Browser | Headless Chromium 1.64 (Desktop Chrome + Pixel 7 profile) |
| Frontend data | Real DB, real ephemeris payload (seed has no JPL run, so the scene correctly reports “approximate”) |
| Contact backend | Real `/api/contact`; 2 real submissions persisted in PostgreSQL |
| Admin auth | No GitHub OAuth or allowlist exists in the local `.env`. Visual audit used a local process-only test allowlist (`ADMIN_GITHUB_IDS=123456`) and a session JWT signed with the app’s `AUTH_SECRET`. Auth code was not changed. |

## Verification ledger

Status vocabulary: `RUN & PASSED | RUN & FAILED | SKIPPED | FLAKY | CODE-REVIEWED ONLY | NOT RUN | BLOCKED`.

| Check | Command / method | Status | Evidence |
| --- | --- | --- | --- |
| Prettier / ESLint / TypeScript / unit tests | `bun run typecheck` | RUN & PASSED | `tsc --noEmit` exits 0 |
| ESLint | `bun run lint` | RUN & PASSED | `eslint .` exits 0 |
| Unit tests | `bun test src` | RUN & PASSED | 47 pass, 0 fail, 725 expect() calls across 12 files |
| Production build | `bun run build` | RUN & PASSED | Next 16.4.3 production build; 18 static pages generated; Lora + Be Vietnam Pro loaded by `next/font/google` |
| Browser E2E | `E2E_BASE_URL=http://localhost:3101 E2E_DATABASE_URL=… bun run test:e2e` | RUN & PASSED | 22 passed in 37.7s, Chromium + Pixel 7, against the production build |
| Real contact persistence | E2E test `real backend accepts the contact message and persists it` | RUN & PASSED | One row per project (2 total) with `status = new`, `locale = en`, exact message; rows and rate-limit windows deleted after assertion |
| Contact error preservation | E2E test with intercepted HTTP 500 | RUN & PASSED | Error state shown; typed message retained |
| Contact focus management | E2E test: open sheet, Tab, Escape | RUN & PASSED | Dialog traps focus; Escape closes; focus returns to the invoker |
| Project selection / dossier | E2E test: first ledger row | RUN & PASSED | Dossier title matches the row; case-study href is `/vi/work/nian-home`; Escape closes |
| Locale switching | E2E test: EN link | RUN & PASSED | URL `/en`; English h1 and ledger title |
| Case study | E2E test: `/vi/work/nian-home` | RUN & PASSED | Facts, highlight, section, neighbour link, project-prefilled contact |
| WebGL fallback | E2E test with `getContext` returning null | RUN & PASSED (after fix) | Initial run failed because the scene stayed in loading; added WebGL preflight + 12s watchdog. Rerun passed: error alert visible, h1 and 5 ledger rows available |
| 320px overflow / touch target | E2E narrow viewport test | RUN & PASSED | `scrollWidth === clientWidth` on home and case study; primary action ≥44px |
| Responsive capture | Playwright at 320/360/390/430/768/1024/1280/1440 | RUN & PASSED | `.taste-skill/final/*.png`; no horizontal overflow reported at any width |
| Admin authenticated pages | Playwright with signed local session, 9 desktop pages + 2 mobile | RUN & PASSED (visual only) | All pages render, h1 present, no overflow; screenshots in `.taste-skill/final/admin-*.png` |
| Admin server actions | Not exercised in browser (no OAuth sign-in) | CODE-REVIEWED ONLY | Diff audit: no changes to `src/app/admin/(protected)/actions.ts`, `src/auth.ts`, `src/app/api/admin/media/uploads/route.ts`, schema, or repositories |
| Admin media upload | S3/RustFS for this app not running locally | BLOCKED | Upload state machine untouched; not end-to-end tested in this environment |
| Manual screen-reader pass | No screen reader available | NOT RUN | Keyboard, focus, names, landmarks, and contrast checked programmatically; manual SR remains required |
| CI for exact HEAD | No push performed | NOT RUN | Local build/lint/typecheck/unit/E2E only; CI must be run for the final HEAD before release |
| Independent audit | Auditor protocol not available in this session | NOT REVIEWED | Builder cannot self-approve; see `06-auditor-handoff.md` |
| Design-system source lint | `node …/scripts/lint.mjs --app <changed files>` | RUN & PASSED | 0 FAIL; 6 WARN, all defended: 5 shadows on genuinely floating surfaces (dossier, timeline, admin sticky save bar, admin dialog) and 1 `padStart` in the mm:ss clock formatter. The earlier `case-kicker` eyebrow warning was fixed by moving project metadata below the lead. |

## Failures observed and resolved

1. **Hydration stalled on `http://127.0.0.1:3100`.** Next dev rejects the HMR WebSocket for that origin and the client never hydrated. The baseline and all final runs use `http://localhost:3100/3101`; Playwright config is now env-configurable and defaults to `localhost`.
2. **WebGL failure stayed in “loading”.** The scene never rejected, so no fallback message appeared. Added a `getContext` preflight and a 12-second initialization watchdog in `babylon-canvas.tsx`; the fallback test now passes and project content remains available.
3. **Scene framing and labels.** The new plate is much smaller than the old full-viewport stage. The camera now derives its radius from the plate aspect, labels are centered, collision-culled, priority-ordered by mapped project bodies, and clipped at the plate edge.
4. **Admin icons invisible; primary link text white-on-white.** The rewritten admin stylesheet set no SVG stroke and a generic `a { color: inherit }` overrode primary button text. Both fixed and re-verified in the production build (icon stroke `rgb(244,244,242)`, primary link `#000` on `#f4f4f2`, desktop close control `display:none`).
5. **Mobile console height.** Wrapped flex groups made the console 155–234px tall. Consolidated the track rows and made the secondary control strip a single horizontally scrollable row; mobile console is now ~97px, leaving ~224px of scene.

## Contrast evidence

Computed WCAG relative luminance ratios on the final tokens:

| Pair | Ratio |
| --- | --- |
| `--ink #f4f4f2` on `--bg #000` | 19.07 |
| `--muted #b4b4b4` on `#000` | 10.13 |
| `--faint #949494` on `#000` | 6.92 |
| `--faint` on `--surface #0e0e0f` | 6.36 |
| `--faint` on `--surface-2 #171719` | 5.90 |
| `--positive #3fc07a` on `--positive-bg #172a1d` | 6.52 |
| `--warning #e5b85e` on `--warning-bg #2c2416` | 8.28 |
| `--negative #e5566f` on `--negative-bg #2c1a20` | 4.62 |

All text pairs meet 4.5:1. Status pills carry both color and text labels; project identity does not rely on color alone (name + role + year).

## Artifacts

- Baseline (pre-change): `.taste-skill/before/*.png`
- Final public surfaces: `.taste-skill/final/*.png` (home 320–1440, dossier, about, contact, case study, admin login)
- Admin authenticated: `.taste-skill/final/admin-*.png`, `admin-project-editor-1440.png`, `admin-final-1440.png`
- No API mocking was used except the explicit HTTP-500 error test; the real-backend contact test used the real endpoint and database.
- Screenshots are untracked local artifacts (not committed) to keep the repository free of large binaries; they are available on the same machine for the auditor.
