# CI and branch protection

- `nian-id` is a **public** GitHub repository (QuocDuong16/nian-id), default branch `main`, public to enable rulesets.
- GitHub Actions CI: `.github/workflows/ci.yml`, triggers on push to `main`, PRs, `workflow_dispatch`.
  - `Quality gate (lint, format, types, tests, build, audit)` — runs `make quality-check` (dummy env values: `APP_URL`, `AUTH_SECRET`, `CONTACT_HASH_SECRET`, `MEDIA_BUCKET_NAME`, `MEDIA_PUBLIC_BASE_URL`, `D1_DATABASE_ID: 11111111-1111-4111-8111-111111111111`). `bun run typecheck` generates `.cloudflare/types` via `cf workers types` before `tsc`; `build` is `vite build` (vinext).
  - `Cloudflare Workers build` — applies local D1 migrations (`bun run db:migrate:local`) then builds the Vinext Worker (`bun run build`).
- Job names are required status-check contexts in the repository ruleset `main protection` (blocks deletion/force push, linear history, PR + resolved threads). Keep names unchanged unless the ruleset is updated; the second job was already migrated from Compose to `Cloudflare Workers build`.
- Local mirror: `make quality-check`. `bun audit --prod` needs no credentials. Browser E2E is intentionally not in CI (needs local D1 migrations + seed + Playwright browsers).
