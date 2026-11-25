# Tech stack

- Package manager/runtime: Bun; lockfile-based install uses `bun install --frozen-lockfile`.
- Frontend/server: TypeScript 7 native `tsc` via `@typescript/native` (npm:typescript@^7.0.2) with `typescript` aliased to `npm:@typescript/typescript6@^6.0.2` for the JS Compiler API typescript-eslint/Next import; bump the two entries together until TS 7.1 ships a stable API and typescript-eslint supports it. Next.js 16, React 19; strict TypeScript.
- 3D: Babylon.js `@babylonjs/core ^9.28.0`.
- Persistence: PostgreSQL 18, Drizzle ORM `^0.45.3`, postgres.js v4 with `infer: true` on the client (v3-compatible parameter typing); schema/migrations under `src/db`.
- Object storage: RustFS S3-compatible service (pinned `1.0.6`); app uses AWS S3 client and presigned uploads.
- Auth: NextAuth v5 with GitHub OAuth.
- Tests: Bun unit tests; Playwright E2E (Chromium and Pixel 7 profile).
- Ops: Docker Compose, Caddy 2, Prometheus client metrics, external Umami 3 analytics.
- ESLint uses flat config; wrap imported Next.js presets with `@eslint/compat`'s `fixupConfigRules()` while their plugins need legacy rule API shims.
- Node/Bun runtime pins live in `mise.toml` and the Dockerfile stages; keep them in sync manually. The repo has no CI workflow or Renovate config, so dependency and image updates are manual.
- Read `mem:core` for component boundaries and `mem:task_completion` for quality gates.
