import { resolve } from "node:path";

const root = resolve(import.meta.dir, "..");
const composeFile = resolve(root, "infra/compose.prod.yml");

if (process.argv.includes("--help")) {
  console.info(
    "Usage: bun scripts/backup.ts [output-directory]\nCreates PostgreSQL custom dumps plus a compressed RustFS volume snapshot.",
  );
  process.exit(0);
}

const timestamp = new Date()
  .toISOString()
  .replaceAll(":", "-")
  .replace(/\.\d{3}Z$/, "Z");
const backupRoot = resolve(root, process.argv[2] ?? "backups");
const destination = resolve(backupRoot, timestamp);
if (!destination.startsWith(`${backupRoot}/`)) throw new Error("Unsafe backup path");
await Bun.$`mkdir -p ${destination}`;

async function run(command: string[], outputPath?: string) {
  const processHandle = Bun.spawn(command, { cwd: root, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(processHandle.stdout).arrayBuffer(),
    new Response(processHandle.stderr).text(),
    processHandle.exited,
  ]);
  if (exitCode !== 0) throw new Error(`${command.join(" ")} failed: ${stderr.trim()}`);
  if (outputPath) await Bun.write(outputPath, stdout);
  return new TextDecoder().decode(stdout).trim();
}

const compose = [
  "docker",
  "compose",
  "-f",
  composeFile,
  "--env-file",
  resolve(root, "infra/.env.production"),
];
await run(
  [
    ...compose,
    "exec",
    "-T",
    "postgres",
    "pg_dump",
    "-U",
    "nian_id",
    "-d",
    "nian_id",
    "--format=custom",
    "--no-owner",
    "--no-acl",
  ],
  resolve(destination, "portfolio.dump"),
);
await run(
  [
    ...compose,
    "exec",
    "-T",
    "postgres",
    "pg_dump",
    "-U",
    "umami",
    "-d",
    "umami",
    "--format=custom",
    "--no-owner",
    "--no-acl",
  ],
  resolve(destination, "umami.dump"),
);

const projectName =
  (
    await run([...compose, "config", "--format", "json"]).then(
      (value) => JSON.parse(value) as { name?: string },
    )
  ).name ?? "nian-id";
const volumeName = `${projectName}_storage-data`;
await run([...compose, "stop", "storage"]);
try {
  await run([
    "docker",
    "run",
    "--rm",
    "-v",
    `${volumeName}:/source:ro`,
    "-v",
    `${destination}:/backup`,
    "alpine:3.23",
    "tar",
    "-czf",
    "/backup/storage.tar.gz",
    "-C",
    "/source",
    ".",
  ]);
} finally {
  await run([...compose, "up", "-d", "storage"]);
}

const files = ["portfolio.dump", "umami.dump", "storage.tar.gz"];
const manifest: Record<string, { bytes: number; sha256: string }> = {};
for (const file of files) {
  const bytes = await Bun.file(resolve(destination, file)).arrayBuffer();
  const hasher = new Bun.CryptoHasher("sha256");
  hasher.update(bytes);
  manifest[file] = { bytes: bytes.byteLength, sha256: hasher.digest("hex") };
}
await Bun.write(
  resolve(destination, "manifest.json"),
  `${JSON.stringify({ createdAt: new Date().toISOString(), projectName, files: manifest }, null, 2)}\n`,
);
console.info(`Backup written to ${destination}`);
