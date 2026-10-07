# Suggested commands

- Local shell commands in this repo are prefixed with `rtk` per the repository Codex instructions.
- Start dependencies: `rtk docker compose -f infra/compose.dev.yml up -d postgres storage`.
- Install and initialize: `rtk bun install --frozen-lockfile`; `rtk bun run db:migrate`; `rtk bun run db:seed`; `rtk bun run ephemeris:sync`.
- Development: `rtk bun run dev`.
- Focused quality: `rtk bun run check`; production build: `rtk bun run build`; browser E2E: `rtk bun run test:e2e`.
- CI-mirror gate: `rtk make quality-check`.
- See `mem:task_completion` for which gate fits a change.
- `rtk make help` lists grouped commands; `rtk make clean` removes local build and test outputs.
