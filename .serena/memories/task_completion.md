# Task completion gates

- `bun run check`: Prettier check, ESLint, strict TypeScript, and unit tests.
- `bun run build`: production build.
- `bun run test:e2e`: Playwright browser suite (Chromium + Pixel 7 profile).
- `make quality-check`: CI mirror including lint, format, typecheck, unit tests, build, dependency audit, and rejection of eslint-disable comments.
- Choose focused checks for the changed layer; use `make quality-check` for full local CI parity when requested/appropriate. E2E requires its Docker-backed services.
- In Codex shell, prefix commands with `rtk` per repo instructions.
- Read the package scripts, quality workflow, and focused source docs relevant to the changed subsystem.
