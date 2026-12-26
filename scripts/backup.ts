import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { Database } from "bun:sqlite";
import { log } from "@/server/log";

const root = resolve(import.meta.dir, "..");
const cfBin = resolve(root, "node_modules/.bin/cf");

if (process.argv.includes("--help")) {
  console.info(
    "Usage: bun scripts/backup.ts [database] [output-directory] [--local]\n" +
      "Exports the D1 database to a full SQL dump plus a data-only SQL file with a\n" +
      "SHA-256 manifest. Defaults to the remote `nian-id` database (id from\n" +
      "cloudflare.config.ts; override with D1_DATABASE_ID) through `cf d1 query`;\n" +
      "pass --local to dump the local `.cloudflare/state` SQLite file.",
  );
  process.exit(0);
}

const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const local = process.argv.includes("--local");
const database = args[0] ?? "nian-id";
const databaseId = process.env.D1_DATABASE_ID ?? "68716e39-688e-4679-8cdc-815395aeee8d";
const timestamp = new Date()
  .toISOString()
  .replaceAll(":", "-")
  .replace(/\.\d{3}Z$/, "Z");
const backupRoot = resolve(root, args[1] ?? "backups");
const destination = resolve(backupRoot, timestamp);
if (!destination.startsWith(`${backupRoot}/`)) throw new Error("Unsafe backup path");
await mkdir(destination, { recursive: true });

type SchemaRow = { type: string; name: string; sql: string };

function sqlLiteral(value: unknown): string {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number" || typeof value === "bigint") return String(value);
  if (value instanceof Uint8Array) {
    const hex = [...value].map((byte) => byte.toString(16).padStart(2, "0")).join("");
    return `X'${hex}'`;
  }
  return `'${String(value).replaceAll("'", "''")}'`;
}

function localD1Path() {
  const dir = resolve(root, ".cloudflare/state/v3/d1/miniflare-D1DatabaseObject");
  if (!existsSync(dir)) {
    throw new Error(
      "No local .cloudflare/state D1 database. Run `bun run db:migrate:local` first.",
    );
  }
  for (const file of readdirSync(dir).filter((name) => name.endsWith(".sqlite"))) {
    const path = resolve(dir, file);
    const db = new Database(path, { readonly: true });
    try {
      const row = db
        .query("select name from sqlite_master where type = 'table' and name = 'projects'")
        .get();
      if (row) return path;
    } finally {
      db.close();
    }
  }
  throw new Error("No migrated local D1 database found. Run `bun run db:migrate:local` first.");
}

// Parents must be inserted before children when foreign keys are enforced
// (remote D1 rejects the data-only dump otherwise).
const TABLE_ORDER = [
  "media_assets",
  "media_asset_translations",
  "profiles",
  "profile_translations",
  "about_pages",
  "about_translations",
  "about_stats",
  "capabilities",
  "capability_translations",
  "projects",
  "project_translations",
  "project_sections",
  "project_section_translations",
  "project_capabilities",
  "project_planet_mappings",
  "social_links",
  "tracks",
  "contact_messages",
  "contact_rate_limits",
  "ephemeris_runs",
  "ephemeris_samples",
];

function orderedTables(rowsByTable: Map<string, Record<string, unknown>[]>) {
  const known = TABLE_ORDER.filter((name) => rowsByTable.has(name));
  const extra = [...rowsByTable.keys()].filter((name) => !TABLE_ORDER.includes(name)).sort();
  return [...known, ...extra];
}

function insertLines(rowsByTable: Map<string, Record<string, unknown>[]>) {
  const lines: string[] = [];
  for (const table of orderedTables(rowsByTable)) {
    const rows = rowsByTable.get(table) ?? [];
    for (const record of rows) {
      const columns = Object.keys(record).map((name) => `"${name.replaceAll('"', '""')}"`);
      const values = Object.values(record).map(sqlLiteral);
      lines.push(
        `INSERT INTO "${table.replaceAll('"', '""')}" (${columns.join(", ")}) VALUES (${values.join(", ")});`,
      );
    }
  }
  return lines;
}

function buildDumps(schema: SchemaRow[], rowsByTable: Map<string, Record<string, unknown>[]>) {
  const header = [
    `-- nian-id D1 backup (${database})`,
    `-- generated at ${new Date().toISOString()}`,
  ];
  const inserts = insertLines(rowsByTable);
  const full = [
    ...header,
    "PRAGMA foreign_keys=OFF;",
    "BEGIN TRANSACTION;",
    ...schema.map((row) => `${row.sql};`),
    ...inserts,
    "COMMIT;",
    "PRAGMA foreign_keys=ON;",
    "",
  ].join("\n");
  const dataOnly = [...header, ...inserts, ""].join("\n");
  return { full, dataOnly };
}

function collectLocal() {
  const db = new Database(localD1Path(), { readonly: true });
  try {
    const schema = db
      .query(
        "select type, name, sql from sqlite_master where sql is not null and name not like 'sqlite_%' and name != '_cf_KV' and name != 'd1_migrations' order by case type when 'table' then 0 when 'index' then 1 when 'trigger' then 2 else 3 end, name",
      )
      .all() as SchemaRow[];
    const rowsByTable = new Map<string, Record<string, unknown>[]>();
    for (const row of schema.filter((entry) => entry.type === "table")) {
      rowsByTable.set(
        row.name,
        db.query(`select * from "${row.name.replaceAll('"', '""')}"`).all() as Record<
          string,
          unknown
        >[],
      );
    }
    return { schema, rowsByTable };
  } finally {
    db.close();
  }
}

function extractRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    const first = payload[0] as { results?: unknown } | undefined;
    if (first && Array.isArray(first.results)) return first.results as Record<string, unknown>[];
    return payload as Record<string, unknown>[];
  }
  if (payload && typeof payload === "object") {
    const record = payload as { results?: unknown; result?: unknown };
    if (Array.isArray(record.results)) return record.results as Record<string, unknown>[];
    if (Array.isArray(record.result)) {
      const first = record.result[0] as { results?: unknown } | undefined;
      if (first && Array.isArray(first.results)) {
        return first.results as Record<string, unknown>[];
      }
    }
  }
  throw new Error("Unexpected cf d1 query response shape");
}

async function cfQuery(sql: string) {
  const handle = Bun.spawn([cfBin, "d1", "query", databaseId, "--sql", sql], {
    cwd: root,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(handle.stdout).text(),
    new Response(handle.stderr).text(),
    handle.exited,
  ]);
  if (exitCode !== 0) throw new Error(`cf d1 query failed: ${stderr.trim() || stdout.trim()}`);
  const start = stdout.search(/[[{]/);
  return extractRows(JSON.parse(start >= 0 ? stdout.slice(start) : stdout) as unknown);
}

async function collectRemote() {
  const schema = (await cfQuery(
    "select type, name, sql from sqlite_master where sql is not null and name not like 'sqlite_%' and name != '_cf_KV' and name != 'd1_migrations' order by case type when 'table' then 0 when 'index' then 1 when 'trigger' then 2 else 3 end, name",
  )) as unknown as SchemaRow[];
  const rowsByTable = new Map<string, Record<string, unknown>[]>();
  for (const row of schema.filter((entry) => entry.type === "table")) {
    rowsByTable.set(row.name, await cfQuery(`select * from "${row.name.replaceAll('"', '""')}"`));
  }
  return { schema, rowsByTable };
}

const collected = local ? collectLocal() : await collectRemote();
const { full, dataOnly } = buildDumps(collected.schema, collected.rowsByTable);
const files: Record<string, { bytes: number; sha256: string }> = {};
for (const [name, content] of [
  [`${database}.sql`, full],
  [`${database}-data.sql`, dataOnly],
] as const) {
  const file = resolve(destination, name);
  await writeFile(file, content);
  const bytes = await readFile(file);
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(bytes);
  files[name] = { bytes: bytes.byteLength, sha256: hasher.digest("hex") };
}
const manifest = {
  createdAt: new Date().toISOString(),
  database,
  target: local ? "local" : "remote",
  files,
};
await writeFile(resolve(destination, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
log.info("D1 backup written", { destination, target: manifest.target });
