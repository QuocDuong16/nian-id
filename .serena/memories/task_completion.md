# Task completion gates

- `bun run check`: Prettier check, ESLint, strict TypeScript, and unit tests.
- `bun run build`: production build.
- `bun run test:e2e`: Playwright browser suite (Chromium + Pixel 7 profile), including axe WCAG A/AA, 44px geometry, locale-chrome, admin 404, 429 and 320–1440 overflow checks.
- `make quality-check`: CI mirror including lint, format, typecheck, unit tests, build, dependency audit, and rejection of eslint-disable comments.
- Choose focused checks for the changed layer; use `make quality-check` for full local CI parity when requested/appropriate. E2E requires its Docker-backed services.
- For release-quality verification, run the browser suite against the standalone production artifact, not only the dev server. Build first, set `E2E_BASE_URL` and `E2E_PRODUCTION=1`; Playwright stages `.next/static`/`public` and runs `.next/standalone/server.js` via `scripts/start-e2e-server.mjs`. Use `localhost`, not `127.0.0.1`, for Next dev hydration. The CI integration job builds and sets `E2E_PRODUCTION=1`.
- The real contact-persistence test requires `E2E_DATABASE_URL`; without it the test is skipped. Report skipped tests separately and never count a skip as a pass. The test sends a unique forwarded IP, replays the captured request to prove 201 dedupe and 409 conflict with exactly one DB row, and deletes rate-limit rows only for its own `client_hash`. Apply pending migrations before running it.
- Admin authenticated screens are not covered by the anonymous E2E redirect test. Local visual QA requires a process-only `ADMIN_GITHUB_IDS` allowlist and a signed session; server actions still require their own functional checks.
- In Codex shell, prefix commands with `rtk` per repo instructions.
- Read the package scripts, quality workflow, and focused source docs relevant to the changed subsystem.
