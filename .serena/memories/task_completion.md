# Task completion gates

- `bun run check`: Prettier check, ESLint, strict TypeScript, and unit tests.
- `bun run build`: production build.
- `bun run test:e2e`: Playwright browser suite (Chromium + Pixel 7 profile).
- `make quality-check`: CI mirror including lint, format, typecheck, unit tests, build, dependency audit, and rejection of eslint-disable comments.
- Choose focused checks for the changed layer; use `make quality-check` for full local CI parity when requested/appropriate. E2E requires its Docker-backed services.
- For release-quality verification, run the browser suite against the production build, not only the dev server. Set `E2E_BASE_URL` to that server; use `localhost`, not `127.0.0.1`, for Next dev hydration.
- The real contact-persistence test requires `E2E_DATABASE_URL`; without it the test is skipped. Report skipped tests separately and never count a skip as a pass.
- Admin authenticated screens are not covered by the anonymous E2E redirect test. Local visual QA requires a process-only `ADMIN_GITHUB_IDS` allowlist and a signed session; server actions still require their own functional checks.
- In Codex shell, prefix commands with `rtk` per repo instructions.
- Read the package scripts, quality workflow, and focused source docs relevant to the changed subsystem.
