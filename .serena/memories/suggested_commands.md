# Suggested commands

- Local shell commands in this repo are prefixed with `rtk` per the repository Codex instructions.
- Start dependencies: `rtk docker compose -f infra/compose.dev.yml up -d postgres storage`.
- Install and initialize: `rtk bun install --frozen-lockfile`; `rtk bun run db:migrate`; `rtk bun run db:seed`; `rtk bun run ephemeris:sync`.
- Development: `rtk bun run dev`. Use `http://localhost:<port>`, not `127.0.0.1`, for Next dev: the dev HMR WebSocket rejects the loopback IP and the client never hydrates.
- Focused quality: `rtk bun run check`; production build: `rtk bun run build`; browser E2E: `rtk bun run test:e2e`.
- Point Playwright at an existing server: `E2E_BASE_URL=http://localhost:3101 rtk bun run test:e2e`. Add `E2E_DATABASE_URL=postgresql://…` to enable the real contact-persistence assertion; otherwise that test is skipped and is not a pass. For production-artifact verification, build first and run with `E2E_PRODUCTION=1`; Playwright then stages `.next/static`/`public` and runs the standalone `server.js` via `scripts/start-e2e-server.mjs` (the same artifact as the Docker image). CI does both.
- The production server used for release checks must run with `APP_URL` equal to the browser origin so the contact same-origin check passes.
- Local admin visual QA: `.env` has empty `ADMIN_GITHUB_IDS` and OAuth credentials. Set `ADMIN_GITHUB_IDS=<test id>` in the process environment and sign a `authjs.session-token` JWT with `AUTH_SECRET` via `next-auth/jwt`; auth code is unchanged.
- CI-mirror gate: `rtk make quality-check`.
- See `mem:task_completion` for which gate fits a change.
- `rtk make help` lists grouped commands; `rtk make clean` removes local build and test outputs.
