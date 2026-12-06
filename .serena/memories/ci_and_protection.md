# CI and branch protection

- `nian-id` is a **public** GitHub repository (QuocDuong16/nian-id), default branch `main`. It was publicized to enable rulesets, which GitHub does not offer to private repos on the free plan.
- GitHub Actions is enabled at repository level. CI lives in `.github/workflows/ci.yml`, triggers on push to `main`, pull requests and `workflow_dispatch`, with two jobs whose **names are the required status-check contexts**:
  - `Quality gate (lint, format, types, tests, build, audit)` — runs `make quality-check` with dummy build env values (no secrets needed).
  - `Compose config and deployment images` — validates both compose files using the committed `.env.production.example` as `ENV_FILE`, then builds app/migrate/caddy (no push to a registry).
- An active repository **ruleset** named `main protection` targets `~DEFAULT_BRANCH`: blocks deletion and force pushes, requires linear history, requires a PR with resolved threads (0 approving reviews required, all merge methods allowed), and requires both CI contexts above. Repository admins have `always` bypass.
- The local mirror of the quality gate is `make quality-check`; `bun audit --prod` needs no credentials. Browser E2E is intentionally **not** in CI because it needs Docker-backed Postgres/Storage volumes.
- Keeping job names in sync with the ruleset's `required_status_checks` contexts is mandatory: renaming a job silently leaves `main` unpushable.
