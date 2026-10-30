# Dependency Upgrade: TypeScript 7 (side-by-side) + postgres v4 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade `typescript` 6.0.3 → 7.0.2 (native compiler, side-by-side with the TS 6 API shim) and `postgres` 3.4.9 → 4.0.0 in `nian-id`, with every gate (`lint`, `typecheck`, `test`, `db:migrate`, `build`) verified green.

**Architecture:** Dependency-only change. The TypeScript upgrade uses Microsoft's official side-by-side pattern: `typescript` resolves to the `@typescript/typescript6` compatibility package (provides the JS Compiler API that typescript-eslint / Next tooling import), while `@typescript/native` (npm alias to `typescript@^7.0.2`) provides the native `tsc` binary used by `bun run typecheck` and Next 16.4's CLI type-checker. The postgres v4 upgrade keeps drizzle-orm 0.45.4 unchanged, and pins `infer: true` on the client so parameter typing behaves as in v3 (server retains JS-side typing for `Date`/boolean/bigint/array parameters). `src/server/db/client.ts` is the only source file touched.

**Tech Stack:** Bun 1.4.4 · Next.js 16.4.3 · drizzle-orm 0.45.4 (+ drizzle-kit 0.31) · postgres.js · ESLint 10 flat config (`eslint-config-next` → typescript-eslint) · Vitest-free: `bun test src` · Playwright e2e.

**Spec:** Assessment in session of 2026-10-30 (`make outdated` output + upstream release notes). Key facts carried inline: TS 7 ships no JS Compiler API; typescript-eslint peer range is `<6.1.0` and crashes without the API; Next ≥16.3 runs the project-local `tsc` CLI by default (supports TS 7); postgres v4 released 2026-10-29, removes `sql.array()`/subscribe/cursors (repo uses none) and defaults `infer: false`; drizzle-orm declares `postgres: ">=3"`.

## Global Constraints

- `typescript` and `@typescript/native` must be upgraded together and are a single logical version; do not remove either until TypeScript 7.1 ships a stable API **and** typescript-eslint supports it.
- Do not bump `drizzle-orm` / `drizzle-kit` in this plan; only their `postgres` peer compatibility is exercised.
- Only source change allowed: `src/server/db/client.ts` options object — keep `max` and `prepare: false` as-is, add `infer: true`.
- Local Postgres for verification runs via `make docker-up` (infra services), URL from `.env`: `postgresql://nian_id:nian_id_dev@localhost:5432/nian_id`.
- Repository commits use Conventional-Commit-style messages matching existing history.

## Review Focus

1. **Date/timestamp round-trips under postgres v4** — a row written then read must preserve its instant, not drift by the session TZ offset; pinned by migration smoke + e2e select in Task 4 (v4 changes UTC semantics when `infer` is off; `infer: true` restores v3 behavior, which the smoke test double-checks).
2. **ESLint with API-less TypeScript** — `bun run lint` must not crash with "typescript-eslint does not support TS 7.0" / undefined-property errors; pinned by Task 1 Step 5.
3. **`next build` TypeScript detection** — it must not abort with "does not provide the compiler API required by Next.js"; pinned by Task 4 Step 4, with the exact fallback config if the CLI checker probes a missing `tsc`.
4. **Stale TS 6 build artifacts** — TS 6's `*.tsbuildinfo` must not be fed to TS 7; pinned by Task 1 Step 3 cleanup.
5. **Transaction strictness of postgres v4 in migrations** — `db:migrate` must not hit `25P02`/`TRANSACTION_ROLLED_BACK` from drizzle's transactional migrator; pinned by Task 4 Step 2.

---

### Task 0: Baseline sanity

**Files:** none modified.

- [ ] **Step 1: Confirm clean tree and baseline greenness**

Run: `git status --porcelain`
Expected: empty (or only known/unrelated files recorded in session notes for later restore).

Run: `bun run typecheck && bun run lint && bun run test`
Expected: all pass on 6.0.3 / postgres 3.4.9 **before any edit**. Record wall time of `typecheck` for the Step 2 comparison in Task 1 (use `time bun run typecheck`).

- [ ] **Step 2: Note the installed versions for the report**

Run: `bun pm ls | head -30 && cat node_modules/next/package.json | grep '"version"' && cat node_modules/typescript/package.json | grep '"version"'`
Expected: `typescript 6.0.3`, `next 16.4.3`, `postgres 3.4.9` (baseline for before/after diff).

### Task 1: TypeScript 6 → 7 side-by-side upgrade

**Files:**

- Modify: `package.json` (devDependencies, exactly two lines)
- Create: `docs/superpowers/plans/2026-10-30-upgrade-typescript7-postgres4.md` (this file)
- Test: `bunx tsc --version`, `bunx tsc6 --version`, `bun run typecheck`, `bun run lint`

**Interfaces:**

- Consumes: existing scripts `typecheck` (`tsc --noEmit`) and `lint` (`eslint .`); `eslint-config-next/typescript` peer on `typescript`.
- Produces: `node_modules/.bin/tsc` hard-resolves to TypeScript 7.0.2 (native); `import("typescript")` resolves to the `@typescript/typescript6` 6.0.x API package. Later tasks rely on both facts.

- [ ] **Step 1: Edit `package.json` devDependencies**

Replace the `typescript` line:

```json
    "typescript": "^6.0.3"
```

with the side-by-side pair (keep everything else untouched; entries stay alphabetically ordered):

```json
    "@typescript/native": "npm:typescript@^7.0.2",
    "typescript": "npm:@typescript/typescript6@^6.0.2"
```

- [ ] **Step 2: Remove stale TS 6 incremental artifacts**

Run: `rm -f -- *.tsbuildinfo .next/cache/tsconfig.tsbuildinfo 2>/dev/null; ls *.tsbuildinfo 2>/dev/null`
Expected: no `.tsbuildinfo` remains at repo root (TS 6 incremental state must not be carried into TS 7).

- [ ] **Step 3: Install and verify binaries resolve as intended**

Run: `bun install && bunx tsc --version && bunx tsc6 --version`
Expected: install succeeds without peer errors; `tsc --version` prints `Version 7.0.2` (native); `tsc6 --version` prints `Version 6.0.x`. If `tsc6` prints nothing or errors, stop and report — the alias layout is wrong.

- [ ] **Step 4: Typecheck the whole project on the native compiler**

Run: `time bun run typecheck`
Expected: pass with 0 errors, noticeably faster than the Task 0 baseline (expect several-fold); no warnings about removed options (`target: es5`, `baseUrl`, `node10` — the tsconfig uses none).

- [ ] **Step 5: Lint via typescript-eslint (still on the TS 6 API shim)**

Run: `bun run lint`
Expected: pass with 0 errors and no "typescript-eslint does not support TS 7.0" / "Cannot read properties of undefined" crash.

- [ ] **Step 6: Unit tests unaffected**

Run: `bun run test`
Expected: pass (bun runs TS directly; no compiler dependency expected).

- [ ] **Step 7: Commit**

```bash
git add package.json bun.lock docs/superpowers/plans/2026-10-30-upgrade-typescript7-postgres4.md
git commit -m "chore(deps): adopt TypeScript 7.0 native compiler side-by-side with TS 6 API shim"
```

### Task 2: postgres 3.4.9 → 4.0.0 (+ `infer: true`)

**Files:**

- Modify: `package.json` (`dependencies.postgres`)
- Modify: `src/server/db/client.ts:10-15` (options object)
- Test: `bun run typecheck`, `bun run test`

**Interfaces:**

- Consumes: `drizzle-orm/postgres-js` `drizzle(client)` contract (`client` typed as `Sql` from `postgres`); peer range `postgres: ">=3"` must accept 4.x.
- Produces: the same exports `db` / `postgresClient` from `src/server/db/client.ts`; callers untouched. Options on the client: `max`, `prepare: false`, `infer: true`.

- [ ] **Step 1: Bump the dependency**

In `package.json` dependencies, replace:

```json
    "postgres": "^3.4.9",
```

with:

```json
    "postgres": "^4.0.0",
```

- [ ] **Step 2: Preserve v3 parameter typing on the client**

In `src/server/db/client.ts`, replace:

```ts
const client =
  globalDatabase.postgresClient ??
  postgres(env().DATABASE_URL, {
    max: env().NODE_ENV === "production" ? 10 : 4,
    prepare: false,
  });
```

with:

```ts
const client =
  globalDatabase.postgresClient ??
  postgres(env().DATABASE_URL, {
    max: env().NODE_ENV === "production" ? 10 : 4,
    prepare: false,
    // postgres v4 defaults to server-decided parameter types (`infer: false`),
    // which changes UTC/local-time semantics for Date params. Keep v3 behavior
    // until drizzle-orm 0.45 is confirmed compatible with v4's default.
    infer: true,
  });
```

- [ ] **Step 3: Install**

Run: `bun install`
Expected: succeeds; no peer conflict reported (`drizzle-orm` accepts `postgres: ">=3"`). Postgres v4 is ESM-only — fine under Bun/Next; no CommonJS consumer exists in this repo.

- [ ] **Step 4: Typecheck (exercises drizzle × postgres v4 types)**

Run: `bun run typecheck`
Expected: pass with 0 errors. It validates drizzle's `Sql` type import and the `infer` option against v4's typings. A TS error here is a hard stop — report instead of code-fixing drizzle internals.

- [ ] **Step 5: Unit/DB tests**

Run: `bun run test`
Expected: pass. If any test touches `client.options.parsers/serializers` shape, failure indicates drizzle × v4 incompatibility — report, do not patch around it.

- [ ] **Step 6: Commit**

```bash
git add package.json bun.lock src/server/db/client.ts
git commit -m "chore(deps): upgrade postgres to v4 with v3-compatible parameter inference"
```

### Task 3: Database-level verification (needs local Postgres)

**Files:** none modified.

**Interfaces:**

- Consumes: running Postgres from `.env` (`make docker-up` under `infra/`); drizzle migrator transacting over the v4 driver.

- [ ] **Step 1: Ensure Postgres is up**

Run: `pg_isready -h localhost -p 5432 || (cd infra && make docker-up)`
Expected: `accepting connections`. If `docker-up` requires credentials the environment cannot provide, stop and hand this step back to the user rather than skipping silently.

- [ ] **Step 2: Run migrations against postgres v4**

Run: `bun run db:migrate`
Expected: completes ("database migrations applied"), no `25P02`, `TRANSACTION_ROLLED_BACK`, or `UNSAFE_TRANSACTION` errors (v4 transaction strictness).

- [ ] **Step 3: Timestamp/timestamptz smoke read-back**

Run: `bunx tsc --version >/dev/null && bun -e 'await import("./src/db/migrate.ts")' >/dev/null 2>&1; bun -e 'const {db}=await import("./src/server/db/client.ts"); const r=await db.execute("select now()::timestamptz as t, current_date::date as d"); console.log(JSON.stringify(r.rows??"",null,0).trim()||JSON.stringify(r,null,0)); process.exit(0)'`
Expected: JSON output showing a valid `timestamptz`/`date` value with no TZ-offset drift; then `await postgresClient.end()` runs implicitly on exit. If module pathing makes this awkward under `bun -e`, replace with a throwaway `bun run` script file created under `/tmp/opencode` — same assertions.

### Task 4: Whole-project gates + fallback config if needed

**Files:**

- Modify (only if Task 4 Step 3 fails): `next.config.ts` (add `experimental.useTypeScriptCli`)

- [ ] **Step 1: Full `make check` (the repo's own quality gate)**

Run: `make check`
Expected: lint, test, typecheck, format:check, `bun audit --prod`, `next build` — all green.

- [ ] **Step 2: e2e (if Playwright browsers are installed locally)**

Run: `bun run test:e2e`
Expected: pass. If browsers/DB are unavailable in this environment, note it as a follow-up for the user instead of forcing it.

- [ ] **Step 3: Only if `next build` failed with a TypeScript-API error** ("does not provide the compiler API required by Next.js"), pin the CLI checker explicitly in `next.config.ts`:

```ts
const nextConfig: NextConfig = {
  // ...existing options...
  experimental: {
    useTypeScriptCli: true,
  },
};
```

Then re-run `bun run build`. Expected: build succeeds; diagnostics now come from native `tsc`.

- [ ] **Step 4: Commit (only if `next.config.ts` was touched in Step 3)**

```bash
git add next.config.ts
git commit -m "build(next): pin experimental.useTypeScriptCli for TypeScript 7"
```

### Task 5: Wrap-up

**Files:** none (except optional memory update noted below).

- [ ] **Step 1: Confirm the upgrade table is clean**

Run: `make outdated`
Expected: `postgres` and `typescript` no longer listed as outdated (or listed only as `@typescript/native`-related entries not actionable).

- [ ] **Step 2: Report before/after**

Summarize: versions bumped, `typecheck` wall-time delta, all gate results, any fallback config applied, TS7-era notes (`typescript` + `@typescript/native` must bump together; revisit when TS 7.1 + typescript-eslint land; drizzle-orm × postgres v4 with `infer: true` verified).

- [ ] **Step 3: Record the tooling invariant**

If a durable-knowledge store exists (Serena memories in this repo), update the relevant tooling memory with: "typescript is aliased to @typescript/typescript6 for the JS API; native compiler lives under @typescript/native — upgrade both together until TS 7.1 API + typescript-eslint support." Do not create task-log entries.

## Self-Review

- **Spec coverage:** TS side-by-side pair (Task 1), stale artifact cleanup (1.2), binary resolution check (1.3), lint gate (1.5), postgres bump + `infer: true` (Task 2), drizzle type/runtime gates (2.4–2.5), migration + TZ smoke (Task 3), Next CLI-checker fallback (Task 4.3), outdated confirmation (Task 5). No spec gap found.
- **Placeholder scan:** no TBD/TODO; every code step carries exact code; verification steps carry exact commands and expected output.
- **Type consistency:** `infer: true` naming matches postgres v4's option; `@typescript/native`/`@typescript/typescript6` names match the npm aliases; `useTypeScriptCli` matches the current Next.js experimental flag.
- **Review Focus:** all five failure modes have a pinning step (3: TS smoke in Task 3; 2: lint in 1.5; 3: build in 4.3 with fallback; 4: cleanup in 1.2; 5: migrate in Task 3).
