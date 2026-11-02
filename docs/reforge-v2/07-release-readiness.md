# Release readiness

## Status summary

| Gate                   | Status                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Implemented            | Yes — public home, case study, about/contact, 404, admin presentation                                                                      |
| Internally tested      | Yes — typecheck, lint, unit, production build, 34/34 E2E on the production build                                                           |
| Real-backend tested    | Yes for the public contact mutation; admin mutations are code-reviewed only                                                                |
| Responsive tested      | Yes — 320/360/390/430/768/1024/1280/1440 screenshots and overflow assertions                                                               |
| Accessibility tested   | Keyboard, focus, names, landmarks, contrast, reduced-motion scene freeze, skip link, nested dialogs; manual screen-reader pass **not run** |
| Visual design QA       | Yes — before/after screenshots and design-source lint (0 FAIL)                                                                             |
| CI for exact HEAD      | **Not verified** — no push was performed                                                                                                   |
| Independent audit      | **First audit: NO-GO (F-01…F-10). Fixes implemented; re-audit pending**                                                                    |
| Release recommendation | **READY FOR RE-AUDIT** (not GO)                                                                                                            |

## Coverage

`Route / Workflow | Implemented | Functional QA | Responsive QA | Accessibility | Real-backend QA | Auditor status | Remaining risk`

| Route / workflow                                         | Implemented | Functional QA                                                                        | Responsive QA                    | Accessibility                                                                              | Real-backend QA                            | Auditor status | Remaining risk                              |
| -------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------ | -------------- | ------------------------------------------- |
| `/` → locale                                             | Untouched   | E2E locale switch                                                                    | n/a                              | n/a                                                                                        | Yes                                        | Pending        | Low                                         |
| `/{locale}` home / select project / dossier              | Rebuilt     | E2E passed                                                                           | E2E + screenshots 320–1440       | Skip link, keyboard order, focus, 44px targets, contrast, reduced-motion scene; SR not run | Yes (real DB + scene)                      | Pending        | High — first impression and main navigation |
| `/{locale}/work/{slug}`                                  | Rebuilt     | E2E passed                                                                           | E2E + screenshots 390/1440       | Headings, landmarks, alt, links; SR not run                                                | Yes (real DB)                              | Pending        | Medium                                      |
| Contact sheet (home + case)                              | Rebuilt     | E2E passed; real POST + DB row; 500 error preserved input; double submit one request | Full-screen mobile / 440px sheet | Dialog trap, nested-sheet suspension, Escape, restore focus, `aria-live`, labels           | Yes (2 real submissions, cleaned)          | Pending        | High — mutating endpoint                    |
| About sheet                                              | Rebuilt     | E2E visual pass                                                                      | Full-screen mobile / 880px sheet | Dialog trap, Escape, restore focus                                                         | n/a                                        | Pending        | Low                                         |
| 404                                                      | Reframed    | E2E `/en` 404                                                                        | Static layout                    | Locale-aware heading + link, focusable main                                                | n/a                                        | Pending        | Low                                         |
| `/admin/login`                                           | Reframed    | Anonymous redirect E2E + visual                                                      | 390/1440 screenshots             | `lang="en"`, heading, disabled state, focus                                                | n/a                                        | Pending        | Low                                         |
| `/admin` dashboard                                       | Reframed    | Visual; actions unchanged                                                            | 390/1440 screenshots             | Icons, contrast, touch menu                                                                | Visual only                                | Pending        | Medium — owner workflow                     |
| `/admin/projects` + editor                               | Reframed    | Visual; editor loads with 7 cards                                                    | 390/1440 screenshots             | Icons, focus, labels                                                                       | Visual only                                | Pending        | Medium                                      |
| `/admin/media`                                           | Reframed    | Visual; upload state machine untouched                                               | 390/1440 screenshots             | Alt, labels                                                                                | Upload **blocked** (no S3 for app locally) | Pending        | Medium — upload not E2E                     |
| `/admin/messages`                                        | Reframed    | Visual; status action untouched                                                      | 390/1440 screenshots             | Labels, status text                                                                        | Visual only                                | Pending        | Medium                                      |
| `/admin/profile`, `/socials`, `/tracks`, `/capabilities` | Reframed    | Visual; actions untouched                                                            | 390/1440 screenshots             | Labels, focus                                                                              | Visual only                                | Pending        | Medium                                      |
| `/api/contact`                                           | Untouched   | Real E2E submission verified DB row                                                  | n/a                              | n/a                                                                                        | Yes                                        | Pending        | Low                                         |
| `/api/admin/media/uploads`, auth                         | Untouched   | Not exercised                                                                        | n/a                              | n/a                                                                                        | No                                         | Pending        | Medium — unchanged but unverified           |

## Hard gates

- **P0/P1 defects:** none open. Two P1s were found and fixed: the WebGL failure path stayed in “loading” (preflight + watchdog) and the mobile dossier/contact nested dialog (suspended lower trap, top-only Escape, reference-counted scroll lock). Both have regression tests.
- **Critical workflow:** the contact workflow is implemented and verified against a real database; a non-2xx preserves input, a synchronous double submit sends one request, and success is shown only after the server accepts it.
- **Required real-backend test:** public contact mutation is covered. Admin media upload is not, because the app’s object-storage service was not available locally; it is outside the changed code but inside the product. This blocks a production GO.
- **API/breaking changes:** none. The only data change is an additive read (`getPublishedProjectIndex`); no schema, migration, auth, action, or API contract changes.
- **CI:** not verified for the code commit or the handoff HEAD. The workflow now sets `APP_URL=http://localhost:3000` and exports `E2E_DATABASE_URL` for the real contact test, but no CI runner was available. Release is NO-GO until CI is green for the exact final HEAD.
- **Independent review:** the first audit issued NO-GO on `fd1abfd`; all findings are fixed in `39b3c89` with builder regression evidence. The auditor has not re-reviewed the fix commit. Status is **RE-AUDIT PENDING / NO FINAL RELEASE APPROVAL**. The builder does not issue a GO.
- **Claims:** every claim above is backed by a command result, a screenshot, or a source diff. Screenshots are local artifacts, not committed.

## Explicit risk acceptances

1. The hero copy is CMS-driven; the seeded demo renders in two lines on desktop and three at 390px. The two-line headline guideline is not enforceable for arbitrary production content. **Owner must review production copy before release.**
2. The dossier overlays the right side of the console while open. The audio transport remains available on the left; layers/tools are reachable by closing the dossier. Accepted as a focus trade-off.
3. Mobile secondary console controls live in a horizontally scrollable row to preserve scene height. Primary actions remain one click away. Accepted.
4. The scene is framed for the plate, not to scientific scale; the “approximate” label is prominent because the seed has no JPL run. Live ephemeris should be rechecked with a real sync.
5. The admin visual audit used a local process-only allowlist and a signed session; this is not evidence of production OAuth behavior. The auth code and allowlist logic are unchanged.
6. Contact is not idempotent server-side. The client now blocks synchronous double submits with an in-flight ref, and the server rate limits apply, but a lost 2xx followed by a manual retry can still create a second message. A server-side idempotency key is a tracked follow-up, not a release blocker for this audit round.
7. Firefox/Safari, a real GPU/mobile FPS profile, and a manual screen-reader pass were not available; they remain evidence gaps.

## Required follow-ups before a production GO

1. Re-submit `39b3c89` to the independent auditor and resolve any findings; do not treat builder verification as audit approval.
2. Run CI for the exact final HEAD and record the result; confirm the real contact test is not skipped and the localhost origin matches.
3. Exercise at least one admin mutation per area (project save/publish, capability assignment, section save/delete, message status, media upload/delete) in an environment with real OAuth/allowlist and object storage.
4. Run a manual screen-reader pass, a Firefox/WebKit smoke pass, and a real GPU/mobile FPS check.
5. Replace demo content in production (hero copy, project summaries/highlights, stats, quote) and confirm the availability line.
6. Recheck the live ephemeris path (JPL sync) and the “live positions” label.
7. Decide whether to add a server-side idempotency key for contact.
8. Optionally regenerate `.impeccable/design.json` from the new `DESIGN.md`.

## Exact revision

- Base HEAD: `887cc845807f2c2f296a6c33da520b930c561355`
- Original transformation commit: `212d90226da89c535e587e39e6a206baf91e35ea`
- Audit-fix commit: `39b3c89e59c2c24564406e9c44f6da98b5456a5f`
- Handoff HEAD: the branch HEAD containing this document (`git log -1 --format=%H` on `reforge-v2/night-atlas`)
- Nothing pushed, merged, deployed, or force-pushed.
