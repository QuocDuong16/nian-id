# Phase A/B — Route and workflow coverage

Status vocabulary: `Untouched` · `Reframed` (presentation/IA changed) · `Rebuilt` (structure and presentation changed) · `New`.

| Route / workflow | Surface | Current implementation | Reforge status | Functional scope | Responsive scope | Accessibility scope | Real-backend QA | Remaining risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` → locale | redirect | `src/proxy.ts`, `src/app/page.tsx` | Untouched | — | — | — | — | None |
| `/{locale}` home / select project | public | fixed glass HUD, sidebar, hero, right dossier, console | **Rebuilt** | Profile, project ledger, scene, dossier, about, contact, audio, timeline, scene layers, keyboard shortcuts | 320–1440; scroll layout below 900px; plate + console on mobile | h1, ledger buttons 44px, focus, Escape, dialog traps, reduced motion, scene fallback | Playwright against real DB + WebGL | High — first impression and main navigation |
| `/{locale}/work/{slug}` | public | dark article + facts + quote + Markdown | **Rebuilt** | Facts, tags, quote, sections/media/captions, prev/next, project contact CTA | reading column, 2-column fact grid on desktop, single column below 900px | heading order, landmarks, image alt, link names, contact dialog trap | Playwright against real DB | Medium |
| Contact sheet (home + case study) | public mutation | client fetch to `/api/contact`, no focus trap | **Rebuilt** | Validation, sending/sent/error, project prefill, honeypot preserved | full-height sheet on mobile, 420px rail on desktop | dialog name, focus trap, restore focus, `aria-live`, duplicate guard | Real POST + DB assertion | High — mutating endpoint |
| About sheet | public | modal without focus trap | **Rebuilt** | About lead/body, stats, quote, keyboard map | full-screen sheet | focus trap, Escape, restore focus | Playwright | Low |
| 404 | public | simple-state | **Reframed** | Locale-aware link | 320–1440 | heading, link | Playwright | Low |
| `/admin/login` | admin | dark card + eyebrow | **Reframed** | GitHub sign-in, error/unconfigured states | 320–1440 | heading, disabled state legible | Browser check | Low |
| `/admin` dashboard | admin | metric cards with icon tiles, quick cards | **Reframed** | Counts, quick actions, publishing flow | 2-col metrics on phone | h1, link names, contrast | Browser check (auth blocked) | Medium — owner workflow |
| `/admin/projects` | admin | filters + list rows | **Reframed** | Search/status, counts, preview/edit, empty | rows become stacked cards on phone | labels, status text, focus | Browser check | Medium |
| `/admin/projects/new` | admin | 4 form sections + sticky save | **Reframed** | Same fields/actions | single column | labels, required marks, focus | Browser check | Medium |
| `/admin/projects/[id]` | admin | editor + capabilities + sections + danger zone | **Reframed** | Same fields/actions/confirmations | single column | details/summary, confirmation dialog | Browser check | Medium |
| `/admin/media` | admin | uploader + grid | **Reframed** | Reserve/presign/verify, filters, copy, delete | 2-col grid on phone | alt, buttons | Browser check (S3 unavailable locally) | Medium — upload cannot be end-to-end verified here |
| `/admin/messages` | admin | cards + status form | **Reframed** | Filter/search/page/status/reply | stacked meta | labels, status text | Browser check | Medium |
| `/admin/profile`, `/socials`, `/tracks`, `/capabilities` | admin | forms/lists | **Reframed** | Existing actions only | single column | labels, focus | Browser check | Medium |
| `/api/contact` | API | origin/token/rate-limit/spam/DB/Telegram | Untouched | — | — | — | — | None |
| `/api/admin/media/uploads` | API | admin/presign/verify | Untouched | — | — | — | — | None |

## Deliberately out of scope

- Backend domain model, migrations, Drizzle schema, repositories, auth, contact token/rate-limit/spam logic, media state
  machine, observability, deployment configuration. No API contract changes are required for this transformation.
- Production content edits. Seed copy changes are demo content and are listed in the verification ledger.
- New dependencies, framework or styling-library migrations.

## Pilot choice

The public home's **work → dossier → contact** path is the pilot because it is both the highest-value path and the
highest-risk one: it carries the first impression, the product's differentiator (the live scene), the locale contract, the
WebGL fallback, and the only public mutation. The admin is rolled out afterwards with the same tokens, since its workflows
already satisfy their domain invariants and only its presentation/IA changes.
