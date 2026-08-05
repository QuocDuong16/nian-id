---
type: Operations
title: CI / Quality Pipeline
description: Forgejo Actions quality workflow for nian.id — path-filtered change detection, lint/typecheck/test/build gates, DIND ephemeral-stack E2E, and a final quality gate.
tags: [ci, forgejo-actions, quality]
---

# CI / Quality Pipeline

The repo uses [Forgejo Actions](https://forgejo.org/docs/latest/admin/actions/) for CI. Two workflows live in `.forgejo/workflows/`:

| Workflow | Runs | Purpose |
|---|---|---|
| `quality.yml` | PRs, push to `main`, manual (`workflow_dispatch`) | Quality gates: lint, format, typecheck, unit tests, build, audit, E2E |
| `openwiki-update.yml` | Daily scheduled | Regenerates this wiki and opens an `openwiki/update` PR (see [Agent Guide](/openwiki/agent-guide.md#ci--documentation)) |

## Pipeline shape

`quality.yml` is a four-job pipeline. A `changes` job detects which areas the diff touches and enables the `web` and `integration` jobs accordingly; a final `quality` gate only passes if every enabled job succeeded (or was safely skipped).

```mermaid
flowchart TD
    TRIG["pull_request / push to main / workflow_dispatch"]
    CH["changes: path-filtered diff detection"]
    WEB["web: lint, format, typecheck, unit tests, build, audit, no eslint-disable"]
    INT["integration: ephemeral Postgres + RustFS in DIND, Playwright E2E"]
    Q["quality: gate on changes + web + integration results"]

    TRIG --> CH
    CH -->|web=true| WEB
    CH -->|integration=true| INT
    WEB --> INT
    CH --> Q
    WEB --> Q
    INT --> Q
```

Concurrency is keyed on `quality-${{ forgejo.ref }}` with `cancel-in-progress: true`, so a new push cancels the in-flight run for the same ref.

## `changes` job — path-based job selection

Determines which jobs to enable from the diff between the PR merge-base (for PRs) or `event.before..sha` (for pushes). It falls back to enabling all jobs on `workflow_dispatch`, unknown events, or when the diff range cannot be resolved.

| Changed path pattern | `web` | `integration` |
|---|---|---|
| Root-level Markdown only (no `/`), `docs/*`, `openwiki/*`, LICENSE, CONTRIBUTING | — | — |
| `src/*`, `public/*`, `e2e/*`, `playwright.config.ts`, `next.config.ts`, `tsconfig.json`, `Dockerfile`, `drizzle.config.ts`, `bun.lock` | ✅ | ✅ |
| `scripts/*` | ✅ | — |
| `infra/*`, `.env.example` | ✅ | ✅ |
| `.forgejo/workflows/*`, `.forgejo/actions/*`, `Makefile`, `package.json` | ✅ | ✅ |
| `renovate.json`, `.github/dependabot.yml` | — | — |
| Anything unclassified | ✅ (safe fallback) | ✅ (safe fallback) |

## `web` job

Environment: Node 24 + pinned `bun@1.3.14`, `bun install --frozen-lockfile`, `.env.example` copied to `.env`. Steps:

1. `bun run lint`
2. Reject `eslint-disable` comments — a grep across the repo (excluding `node_modules`, `.next`, `coverage`, `playwright-report`, `test-results`, `.forgejo`, `Makefile`, YAML, and Markdown) fails the job if any suppression comment is found
3. `bun run format:check`
4. `bun run typecheck`
5. `bun run test` (unit tests)
6. `bun run build` (production build)
7. `bun audit --prod`

These gates mirror [`make quality-check`](/openwiki/operations/deployment.md#makefile) locally.

## `integration` job — ephemeral stack E2E

Runs when `integration=true` and only after the `web` job succeeded or was skipped. It requires `DOCKER_HOST=tcp://<host>:<port>` (Docker-in-Docker):

- Creates an isolated compose project `nianid-ci-${FORGEJO_RUN_ID}` from [Development Compose](/openwiki/operations/deployment.md#development) with host ports remapped to avoid CI clashes (`25432` postgres, `29000` S3, `29001` S3 console)
- Rewrites `.env` via `sed` for CI (loopback `APP_URL`, DIND host `DATABASE_URL`/`S3_ENDPOINT`, fixed test secrets)
- Waits for `pg_isready` on postgres and the storage `/health` endpoint (30 attempts)
- Runs `bun run db:migrate`, `bun run db:seed`, installs Playwright Chromium, then `CI=true bun run test:e2e`
- Uploads `playwright-report/` + `test-results/` as a run artifact (14-day retention) and always tears down the stack with `down -v --remove-orphans`

Playwright config applies 2 retries in CI and traces on first retry (see [Testing](/openwiki/testing.md#e2e-tests)).

## `quality` gate

Always runs (needs all jobs, `if: always()`). Passes only when `changes` succeeded and `web`/`integration` each ended `success` or `skipped`. This is what PRs must clear to be mergeable.

## Notes

- Actions are pinned to Forgejo action mirrors: `data.forgejo.org/actions/checkout@v6.1.0`, `data.forgejo.org/actions/setup-node@v6.5.0`, `code.forgejo.org/forgejo/upload-artifact@v5`.
- The workflow rejects `eslint-disable` comments because the four suppressions previously in the codebase (see [Agent Guide](/openwiki/agent-guide.md#typescript)) were removed in the same commit that introduced the gate.
- Deployment is still manual (Docker Compose on the host); CI does not deploy.
