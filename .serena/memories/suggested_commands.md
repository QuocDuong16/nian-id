# Suggested commands

- Start dependencies: `docker compose -f infra/compose.dev.yml up -d postgres storage`.
- Install and initialize: `bun install --frozen-lockfile`; `bun run db:migrate`; `bun run db:seed`.
- Development: `bun run dev`. Use `http://localhost:<port>`, not `127.0.0.1`, for Next dev: the dev HMR WebSocket rejects the loopback IP and the client never hydrates.
- Focused quality: `bun run check`; production build: `bun run build`; browser E2E: `bun run test:e2e`.
- Point Playwright at an existing server: `E2E_BASE_URL=http://localhost:3101 bun run test:e2e`. Add `E2E_DATABASE_URL=postgresql://…` to enable the real contact-persistence assertion; otherwise that test is skipped and is not a pass. For production-artifact verification, build first and run with `E2E_PRODUCTION=1`; Playwright then stages `.next/static`/`public` and runs the standalone `server.js` via `scripts/start-e2e-server.mjs`.
- The production server used for release checks must run with `APP_URL` equal to the browser origin so the contact same-origin check passes.
- Local admin visual QA: `.env` has empty `ADMIN_GITHUB_IDS` and OAuth credentials. Set `ADMIN_GITHUB_IDS=<test id>` in the process environment and sign a `authjs.session-token` JWT with `AUTH_SECRET` via `next-auth/jwt`; auth code is unchanged.
- Local quality mirror gate: `make quality-check`.
- See `mem:task_completion` for which gate fits a change.
- `make help` lists grouped commands; `make clean` removes local build and test outputs.
