# Task completion gates

- `bun run check`: Prettier check, ESLint, strict TypeScript, unit tests.
- `bun run build`: Vinext/Vite production build (`.cloudflare/output/...`), generates `.cloudflare/types`.
- `node_modules/.bin/vinext check`: compatibility scan; keep at 100% compatible / 0 issues (custom GitHub OAuth replaced NextAuth to clear the only flagged item).
- `node_modules/.bin/vinext-cloudflare deploy --dry-run`: validates the Cloudflare deploy setup without building/deploying (should show no image-optimizer warning).
- `bun run test:e2e`: Playwright (Chromium + Pixel 7, `workers: 1`) against the built Worker (`vite build && vite preview` started by webServer config). 50 tests cover 6-project ledger/filter counts/preview plates, case study/TOC/pager/live/private-source links/detail screenshots/contact, About modal from work pages, new project links, audio popover, privacy policy + consent gate + server rejection + 308 redirects, axe WCAG A/AA, 44px geometry, locale chrome, admin 404/redirect, 429, overflow 320–1440.
- `make quality-check`: lint, format, typecheck, unit tests, build, `bun audit --prod`, rejection of `eslint-disable` comments (ignores `.cloudflare`/`.vinext`/`dist`).
- E2E requires local D1 migrated + seeded (`bun run db:migrate:local && bun run db:seed`); `E2E_D1=1` enables contact persistence/concurrency tests (direct `node:sqlite` on `.cloudflare/state`, busy_timeout, randomized client IPs). Without it they are skipped; report skips separately, never count as pass.
- Vite dev server races React hydration for immediate clicks after navigation; verify UI/E2E against the built preview (`vite preview`), not `vite dev`. If a health check/contact test hits a non-default port, ensure `APP_URL` matches the browser origin.
- Release-style smoke on local Worker: `bun run build`, `node_modules/.bin/vite preview --port 3000`, curl `/api/health`, `/vi`, `/en`, `/vi/privacy`, `/vi/work/thofleur`, `/api/og?...`, `/api/admin/media/uploads` unauth → 401; check `x-vinext-cache: HIT` on repeated public requests (first request MISS fills asynchronously). Production smoke: same plus CSP header/default-src, `cf-cache-status` on `/plates/*`, and no browser console errors (CSP must allow Cloudflare Insights beacon + Umami/Turnstile).
- Admin authenticated screens aren't covered by E2E; verify via signed session cookie + `/admin` and optionally full R2 upload flow (POST reserve → PUT bytes → PATCH verify).
- Read package scripts, Makefile targets, and focused source docs for the changed subsystem.
