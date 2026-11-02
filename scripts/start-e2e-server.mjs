import { cpSync, existsSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";

const standalone = ".next/standalone";
if (!existsSync(`${standalone}/server.js`)) {
  console.error("Run `bun run build` before starting the production E2E server.");
  process.exit(1);
}

// `next build` emits the traced server separately from the static assets.
// Stage them the same way the production Docker image does, then run the
// standalone artifact instead of `next start` (which is unsupported with
// `output: "standalone"`).
rmSync(`${standalone}/.next/static`, { recursive: true, force: true });
cpSync(".next/static", `${standalone}/.next/static`, { recursive: true });
rmSync(`${standalone}/public`, { recursive: true, force: true });
cpSync("public", `${standalone}/public`, { recursive: true });

const child = spawn("node", [`${standalone}/server.js`], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: process.env.PORT ?? "3000",
    HOSTNAME: process.env.HOSTNAME ?? "localhost",
  },
});

child.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
