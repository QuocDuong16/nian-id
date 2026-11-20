# Second review — builder response

## Review identity

| Item              | Value                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Review date       | 2026-11-02                                                                                                                                                                     |
| Reviewed HEAD     | `29f234a0580e49e66a9110903ee5c0934efb1aa5`                                                                                                                                     |
| Reviewed code     | `39b3c89e59c2c24564406e9c44f6da98b5456a5f`                                                                                                                                     |
| Decision received | **NO-GO** (no P0/P1; four P2, three P3, four high risks)                                                                                                                       |
| Fix commits       | `a70308f0ca8e2be3869949ea9b82e8c0a9005487`, `da2613518ebb40ede7b29148a7ead2e08878ab78`, `dd5b01b89fbba657e55748164a59390708106e84`, `f43c6005882ff7eb95c1e1e18d83576d39588c1b` |
| Builder status    | **READY FOR RE-AUDIT** — not GO                                                                                                                                                |

The reviewer is the same agent family that implemented the work; this response does not treat the review as
organizational independence and does not authorize merge or deploy.

## Confirmed findings — resolution

Status vocabulary: `FIXED-IN-CODE, VERIFIED-BY-BUILDER`, `PARTIAL`, `OPEN`.

| ID   | Severity | Status                             | Fix                                                                                                                                                                                                                                                                                                                | Regression evidence                                                                                                                                                                 |
| ---- | -------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | New `src/features/portfolio/document-chrome.tsx` reads `usePathname` after mount, updates `document.documentElement.lang`, and renders the skip link for the current public locale or admin context. The server-rendered fallback stays stable to avoid a proxy-related hydration mismatch.                        | E2E: `/vi` ↔ `/en` on home and `/vi/work/nian-home` → `/en/work/nian-home`; URL, h1, `html[lang]`, skip-link text, plus a reload to prove the state is not transient.               |
| R-02 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | The global keydown handler now returns when `narrow && selectedProject`, so the mobile dossier owns Escape through `useDialog` and `g/t/h/s/r/o/l` cannot mutate the scene behind the modal.                                                                                                                       | E2E at 390px: open dossier, press `g`, `t`, `h`; dossier stays open, timeline does not open, view mode remains “Quỹ đạo”, Escape closes the dossier.                                |
| R-03 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | `useDialog` keeps the original opener in a ref for the dialogue session. A suspended sheet no longer re-captures focus when it resumes, and restoration checks `isConnected` before focusing.                                                                                                                      | E2E at 390px: ledger row → dossier → contact → Escape; contact restores “Trao đổi về dự án”, then dossier restores the original ledger row. Repeated with the dossier close button. |
| R-04 | P2       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Raised the audited controls to at least 44×44 CSS px: `.dossier-close`, `.view-switch button`, `.console-meta .btn-text`, `.transport-btn`, `.social-link`, `.locale-link`; `.btn-text` now also has a 44px minimum width. Console meta items are `flex: none` so the mobile strip scrolls instead of overlapping. | E2E measures bounding boxes at 390px and 1440px for eight control groups; every box is ≥44 in both dimensions. Responsive loop 320–1440 reports no horizontal overflow.             |
| R-05 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Skip link uses the pathname-derived admin/public locale. Root `not-found.tsx` reads `x-portfolio-admin` and renders English admin copy with a `/admin` link.                                                                                                                                                       | E2E: `/admin` login has English skip link; `/admin/definitely-not-a-route` returns 404 with `lang="en"`, English h1, and “Back to the dashboard” → `/admin`.                        |
| R-06 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | `.scene-stage` is `role="img"`; wordmark and admin brand labels no longer override visible text; rotation toggle’s accessible name includes the visible state; sheet headers are `div`, removing the duplicate banner landmark; social links use a labelled group.                                                 | Axe-core (WCAG 2.0/2.1/2.2 A/AA tags) reports **zero violations** on home, dossier, contact, about, case study, public 404, and admin login in Chromium and Pixel 7.                |
| R-07 | P3       | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Suite now covers second-row dossier selection, locale switch on home and case study with `html[lang]`, following the next case-study link, 429 error preservation, overflow at 320/360/390/430/768/1024/1280/1440, 44px geometry, axe, admin 404, mobile shortcut guard, and mobile 16px form controls.            | 48/48 Playwright runs pass on the production build. Claims in `05-verification.md` were lowered where evidence is manual (admin authenticated pages, manual SR, CI).                |

## High-confidence risks

| ID   | Status                             | Response                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H-01 | FIXED-IN-CODE, VERIFIED-BY-BUILDER | Implemented in `dd5b01b`. `contact_messages.idempotency_key` is nullable with a unique index; the request accepts an optional UUID; the client reuses a key for the same payload after failure and starts a new key when the content changes. Same key + same normalized payload returns 201 without a second row, notification, or rate-limit consumption; same key + changed payload returns 409 `idempotency_conflict`. Existing clients without a key keep the old behaviour. |
| H-02 | FIXED-IN-CODE, VERIFIED            | The real contact test now sends a unique `x-forwarded-for` and deletes rate-limit rows only for the `client_hash` read back from its own message row. It no longer runs `delete from contact_rate_limits where expires_at > now()`.                                                                                                                                                                                                                                               |
| H-03 | FIXED-IN-CODE, PARTIAL EVIDENCE    | Contact fields and admin fields are 16px at mobile widths. E2E asserts computed 16px for the three contact controls. WebKit/iOS was not available, so the actual no-zoom behaviour is still unverified.                                                                                                                                                                                                                                                                           |
| H-04 | FIXED-IN-CODE, CI NOT RUN          | CI integration now runs `bun run build` and starts Playwright with `E2E_PRODUCTION=1`; Playwright stages `.next/static` and `public` into `.next/standalone` and runs `server.js`, matching the production Docker image instead of `next start` or `next dev`. The workflow itself has not executed.                                                                                                                                                                              |

## Verification after fixes

| Check                     | Result                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `bun run format:check`    | PASS                                                                                                                   |
| `bun run lint`            | PASS                                                                                                                   |
| `bun run typecheck`       | PASS                                                                                                                   |
| Unit tests                | PASS — 47 tests, 725 assertions                                                                                        |
| Production build          | PASS — Next.js 16.4.3                                                                                                  |
| E2E                       | PASS — **48/48** in 2.0m, Chromium + Pixel 7, standalone production artifact                                           |
| Real contact persistence  | PASS — UI submission persisted one row; same-key replay 201 deduplicated; changed-payload replay 409; DB still one row |
| Contact migration         | PASS — `0001_familiar_killraven.sql` applied locally; nullable column + unique index                                   |
| Real double submit        | PASS — two synchronous submits produce one POST                                                                        |
| 429 UI behaviour          | PASS with intercepted 429; input preserved, send re-enabled                                                            |
| Axe WCAG A/AA             | PASS — zero violations across seven states                                                                             |
| 44px geometry             | PASS — eight control groups at 390 and 1440                                                                            |
| Responsive overflow       | PASS — home and case study at 320/360/390/430/768/1024/1280/1440                                                       |
| Reduced motion            | PASS — byte-identical scene screenshots 1.2s apart                                                                     |
| Admin authenticated pages | Visual capture only; not automated and not re-run in this batch                                                        |
| CI for exact HEAD         | NOT RUN — no push/runner                                                                                               |
| Manual screen reader      | NOT RUN                                                                                                                |
| Firefox / WebKit          | NOT RUN                                                                                                                |
| Real GPU/mobile FPS       | NOT MEASURED                                                                                                           |
| Live JPL ephemeris sync   | NOT RUN — seed remains “approximate”                                                                                   |
| Production content        | NOT REVIEWED — demo copy remains                                                                                       |

## Evidence artifacts

- Screenshots: `.taste-skill/final/audit2-home-*.png`, `audit2-dossier-*.png`, `audit2-timeline-1440.png` (untracked).
- E2E command used for the final run:

```bash
E2E_BASE_URL=http://localhost:3101 \
E2E_PRODUCTION=1 \
E2E_DATABASE_URL=postgresql://nian_id:nian_id_dev@127.0.0.1:55432/nian_id \
DATABASE_URL=postgresql://nian_id:nian_id_dev@127.0.0.1:55432/nian_id \
APP_URL=http://localhost:3101 \
bun run test:e2e
```

## Release position

The four P2 findings, all P3 findings, and H-01 have code fixes and regression coverage. The release remains **NO-GO**
until an independent re-audit reviews the fix commits and CI is green for the exact final HEAD. Admin mutation/upload,
manual screen-reader, Firefox/WebKit, GPU/FPS, live ephemeris, and production content remain external evidence gaps.
Apply `0001_familiar_killraven.sql` before deploying the contact code.
