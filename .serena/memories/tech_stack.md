# Tech stack

- Package manager/runtime: Bun; lockfile-based install uses `bun install --frozen-lockfile`.
- Frontend/server: TypeScript 7 native `tsc` via `@typescript/native` (npm:typescript@^7.0.2) with `typescript` aliased to `npm:@typescript/typescript6@^6.0.2` for the JS Compiler API typescript-eslint/Next import; bump the two entries together until TS 7.1 ships a stable API and typescript-eslint supports it. Next.js 16, React 19; strict TypeScript.
- 3D: Babylon.js `@babylonjs/core ^9.28.0`.
- Persistence: PostgreSQL 18, Drizzle ORM `^0.45.3`, postgres.js v4 with `infer: true` on the client (v3-compatible parameter typing); schema/migrations under `src/db`.
- Object storage: RustFS S3-compatible service (documented `1.0.0-beta.2`); app uses AWS S3 client and presigned uploads.
- Auth: NextAuth v5 with GitHub OAuth.
- Tests: Bun unit tests; Playwright E2E (Chromium and Pixel 7 profile).
- Ops: Docker Compose, Caddy 2, Prometheus client metrics, external Umami 3 analytics.
- ESLint uses flat config; wrap imported Next.js presets with `@eslint/compat`'s `fixupConfigRules()` while their plugins need legacy rule API shims.
- Node runtime pins are manually synchronized across `mise.toml`, Dockerfile stages, and Forgejo workflow `setup-node` inputs. Renovate disables `node` updates from the `mise`, `dockerfile`, and `github-actions` managers; the workflow `node-version` input must be matched by package `actions/node-versions` (its Renovate packageName), since `matchPackageNames` only compares packageName, not the `node` depName. Setup-node action ref updates remain independent.
- Read `mem:core` for component boundaries and `mem:task_completion` for quality gates.
