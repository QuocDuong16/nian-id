# Project core

- Nian ID is a bilingual (vi/en) Next.js portfolio with a Babylon.js solar-system experience, GitHub-authorized admin CMS, PostgreSQL content, S3-compatible media storage, and a public contact form.
- Main source map:
  - Locale routing: `src/proxy.ts`, `src/lib/detect-locale.ts`, `src/lib/locales.ts`; root route `src/app/page.tsx`.
  - Public pages: `src/app/[locale]/page.tsx` (`PortfolioPage`), `src/app/[locale]/work/[slug]/page.tsx` (`CaseStudyPage`), orchestrated by `src/features/portfolio/portfolio-experience.tsx`.
  - 3D / ephemeris: `src/features/universe/scene/create-universe.ts`, `ephemeris/interpolate.ts`, `scene/orbital.ts`, `scene/bodies.ts`; ephemeris ingest `scripts/sync-ephemeris.ts`.
  - Data: canonical Drizzle schema `src/db/schema/index.ts`; localized public reads `src/server/repositories/portfolio.ts`; DTOs in `src/features/portfolio/types.ts`.
  - Admin: `src/auth.ts`, `src/app/admin/(protected)/actions.ts`, `src/features/admin/action-state.ts`; media upload route `src/app/api/admin/media/uploads/route.ts`, S3 service `src/server/services/storage.ts`, client state machine `src/features/admin/media-uploader.tsx`.
  - Contact: `src/app/api/contact/route.ts`, `src/server/services/contact-token.ts`, optional notification `src/server/services/notify-telegram.ts`.
  - Runtime operations: `src/server/env.ts`, `src/instrumentation.ts`, `src/server/request-observability.ts`, `src/server/metrics/{registry,routes}.ts`, `src/server/log.ts`.
- `/` redirects to the manual locale cookie when set, otherwise Accept-Language; public routing sets `x-portfolio-locale` (fallback vi). `src/proxy.ts` marks admin requests for analytics-recorder exclusion; this header is not authorization.
- Every admin action/API must enforce `requireAdmin()` from `src/auth.ts`; authorization is based on numeric GitHub IDs in `ADMIN_GITHUB_IDS`.
- Keep Babylon/browser-only work client-side: the 3D scene is dynamically loaded in `useEffect`, never during SSR. Public pages are dynamic.
- Localized content reads go through repository queries joining translation tables and returning typed DTOs.
- Media metadata/status is in PostgreSQL; bytes live in S3-compatible storage. Upload flow reserves/presigns, uploads, server-verifies, then marks the asset ready.
- Contact submission validates origin/input and an HMAC form token, applies hashed-client short and daily rate limits, persists spam scoring, and schedules optional Telegram notification after response.
- Observability is loaded by Next instrumentation in the Node runtime; `/metrics` is intended for the private Docker network in production.
- For stack versions and services read `mem:tech_stack`; for architecture conventions read `mem:conventions`; for commands and completion gates read `mem:suggested_commands` and `mem:task_completion`.
