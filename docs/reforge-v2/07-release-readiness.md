# Release readiness

## Status summary

| Gate                   | Status                                                                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Implemented            | Yes — public home, case study, about/contact, 404, admin presentation                                                                                     |
| Internally tested      | Yes — typecheck, lint, unit, production build, 48/48 E2E on the production build                                                                          |
| Real-backend tested    | Yes for the public contact mutation; admin mutations are code-reviewed only                                                                               |
| Responsive tested      | Yes — 320/360/390/430/768/1024/1280/1440 overflow assertions and screenshots                                                                              |
| Accessibility tested   | Keyboard, focus, names, landmarks, contrast, axe WCAG A/AA, reduced-motion scene freeze, skip link, nested dialogs; manual screen-reader pass **not run** |
| Visual design QA       | Yes — before/after screenshots and design-source lint (0 FAIL)                                                                                            |
| CI for exact HEAD      | **Not verified** — no push was performed                                                                                                                  |
| Independent audit      | **Second audit: NO-GO (R-01…R-07, H-01…H-04). All findings addressed; re-audit pending**                                                                  |
| Release recommendation | **READY FOR RE-AUDIT** (not GO)                                                                                                                           |

## Coverage

`Route / Workflow | Implemented | Functional QA | Responsive QA | Accessibility | Real-backend QA | Auditor status | Remaining risk`

| Route / workflow                                         | Implemented | Functional QA                                                                                                                           | Responsive QA                    | Accessibility                                                                                         | Real-backend QA                                 | Auditor status | Remaining risk                              |
| -------------------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------- | ------------------------------------------- |
| `/` → locale                                             | Untouched   | E2E locale switch and client-side `lang`/skip-link sync                                                                                 | n/a                              | n/a                                                                                                   | Yes                                             | Pending        | Low                                         |
| `/{locale}` home / select project / dossier              | Rebuilt     | E2E first and second rows; locale chrome; shortcuts guarded                                                                             | E2E + screenshots 320–1440       | Skip link, keyboard order, focus, 44px controls, axe zero, contrast, reduced-motion scene; SR not run | Yes (real DB + scene)                           | Pending        | High — first impression and main navigation |
| `/{locale}/work/{slug}`                                  | Rebuilt     | E2E facts, contact, next link followed; locale switch                                                                                   | E2E + screenshots 390/1440       | Headings, landmarks, alt, links, axe zero; SR not run                                                 | Yes (real DB)                                   | Pending        | Medium                                      |
| Contact sheet (home + case)                              | Rebuilt     | E2E real POST + DB row; same-key replay dedupes; changed-key replay 409; 500/429 preserve input; double submit one request; 16px fields | Full-screen mobile / 440px sheet | Dialog trap, nested-sheet suspension, Escape, original-opener restore, `aria-live`, labels            | Yes (real submissions + replay, scoped cleanup) | Pending        | High — mutating endpoint                    |
| About sheet                                              | Rebuilt     | E2E visual pass                                                                                                                         | Full-screen mobile / 880px sheet | Dialog trap, Escape, restore focus, axe zero                                                          | n/a                                             | Pending        | Low                                         |
| 404                                                      | Reframed    | E2E public `/en` 404 and admin 404                                                                                                      | Static layout                    | Locale/admin-aware heading + link, focusable main, axe zero                                           | n/a                                             | Pending        | Low                                         |
| `/admin/login`                                           | Reframed    | Anonymous redirect E2E + visual                                                                                                         | 390/1440 screenshots             | `lang="en"`, English skip link, heading, disabled state, focus, axe zero                              | n/a                                             | Pending        | Low                                         |
| `/admin` dashboard                                       | Reframed    | Visual; actions unchanged                                                                                                               | 390/1440 screenshots             | Icons, contrast, touch menu                                                                           | Visual only                                     | Pending        | Medium — owner workflow                     |
| `/admin/projects` + editor                               | Reframed    | Visual; editor loads with 7 cards                                                                                                       | 390/1440 screenshots             | Icons, focus, labels                                                                                  | Visual only                                     | Pending        | Medium                                      |
| `/admin/media`                                           | Reframed    | Visual; upload state machine untouched                                                                                                  | 390/1440 screenshots             | Alt, labels                                                                                           | Upload **blocked** (no S3 for app locally)      | Pending        | Medium — upload not E2E                     |
| `/admin/messages`                                        | Reframed    | Visual; status action untouched                                                                                                         | 390/1440 screenshots             | Labels, status text                                                                                   | Visual only                                     | Pending        | Medium                                      |
| `/admin/profile`, `/socials`, `/tracks`, `/capabilities` | Reframed    | Visual; actions untouched                                                                                                               | 390/1440 screenshots             | Labels, focus                                                                                         | Visual only                                     | Pending        | Medium                                      |
| `/api/contact`                                           | Changed     | Optional idempotency key; real E2E replay 201 dedup + 409 conflict; 500/429 UI preserved; scoped cleanup                                | n/a                              | n/a                                                                                                   | Yes                                             | Pending        | Low                                         |
| `/api/admin/media/uploads`, auth                         | Untouched   | Not exercised                                                                                                                           | n/a                              | n/a                                                                                                   | No                                              | Pending        | Medium — unchanged but unverified           |

## Hard gates

- **P0/P1 defects:** none open. The P1 WebGL loading failure and mobile nested-dialog defect were found and fixed; the second review found no new P0/P1.
- **P2 defects:** none open. The second review’s four P2s (locale chrome, mobile shortcut leak, nested focus restoration, sub-44px controls) are fixed with regression tests.
- **Critical workflow:** the contact workflow is implemented and verified against a real database; a non-2xx preserves input, a synchronous double submit sends one request, and success is shown only after the server accepts it.
- **Required real-backend test:** public contact mutation is covered. Admin media upload is not, because the app’s object-storage service was not available locally; it is outside the changed code but inside the product. This blocks a production GO.
- **API/breaking changes:** additive only. `contact_messages.idempotency_key` is nullable with a unique index, and `idempotencyKey` is an optional request field; existing clients and rows remain valid. No auth, admin action, or admin API change. The public read remains the additive `getPublishedProjectIndex`.
- **CI:** not verified for the code commits or the handoff HEAD. The workflow now builds the production bundle, sets `APP_URL=http://localhost:3000`, exports `E2E_DATABASE_URL`, and runs E2E with `E2E_PRODUCTION=1` against the staged standalone artifact; no CI runner was available. Release is NO-GO until CI is green for the exact final HEAD.
- **Independent review:** the first audit issued NO-GO on `fd1abfd` and the second on `29f234a`. All confirmed findings are fixed in `a70308f`/`da26135`/`dd5b01b` with builder regression evidence. The auditor has not re-reviewed these fix commits. Status is **RE-AUDIT PENDING / NO FINAL RELEASE APPROVAL**. The builder does not issue a GO.
- **Claims:** every claim above is backed by a command result, a screenshot, or a source diff. Screenshots are local artifacts, not committed.

## Explicit risk acceptances

1. The hero copy is CMS-driven; the seeded demo renders in two lines on desktop and three at 390px. The two-line headline guideline is not enforceable for arbitrary production content. **Owner must review production copy before release.**
2. The dossier overlays the right side of the console while open. The audio transport remains available on the left; layers/tools are reachable by closing the dossier. Accepted as a focus trade-off.
3. Mobile secondary console controls live in a horizontally scrollable row to preserve scene height. Primary actions remain one click away. Accepted.
4. The scene is framed for the plate, not to scientific scale; the “approximate” label is prominent because the seed has no JPL run. Live ephemeris should be rechecked with a real sync.
5. The admin visual audit used a local process-only allowlist and a signed session; this is not evidence of production OAuth behavior. The auth code and allowlist logic are unchanged.
6. Firefox/Safari, a real GPU/mobile FPS profile, and a manual screen-reader pass were not available; they remain evidence gaps. Mobile fields are 16px and asserted in Chromium, but WebKit’s no-zoom behaviour is unverified.

## Required follow-ups before a production GO

1. Re-submit `a70308f`/`da26135`/`dd5b01b` to the independent auditor and resolve any findings; do not treat builder verification as audit approval.
2. Run CI for the exact final HEAD and record the result; confirm the production build is used, the real contact test is not skipped, and the localhost origin matches. Apply `0001_familiar_killraven.sql` before deploying the contact code.
3. Exercise at least one admin mutation per area (project save/publish, capability assignment, section save/delete, message status, media upload/delete) in an environment with real OAuth/allowlist and object storage.
4. Run a manual screen-reader pass, a Firefox/WebKit smoke pass (including iOS auto-zoom), and a real GPU/mobile FPS check.
5. Replace demo content in production (hero copy, project summaries/highlights, stats, quote) and confirm the availability line.
6. Recheck the live ephemeris path (JPL sync) and the “live positions” label.
7. Optionally regenerate `.impeccable/design.json` from the new `DESIGN.md`.

## Exact revision

- Base HEAD: `887cc845807f2c2f296a6c33da520b930c561355`
- Original transformation commit: `212d90226da89c535e587e39e6a206baf91e35ea`
- First-audit fix commit: `39b3c89e59c2c24564406e9c44f6da98b5456a5f`
- Second-audit fix commits: `a70308f0ca8e2be3869949ea9b82e8c0a9005487` and `da2613518ebb40ede7b29148a7ead2e08878ab78`
- Contact idempotency commit: `dd5b01b89fbba657e55748164a59390708106e84`
- Standalone E2E runner commit: `f43c6005882ff7eb95c1e1e18d83576d39588c1b`
- Handoff HEAD: the branch HEAD containing this document (`git log -1 --format=%H` on `reforge-v2/night-atlas`)
- Nothing pushed, merged, deployed, or force-pushed.
