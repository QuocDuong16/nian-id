import { beforeEach, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import http, { type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getMetrics } from "@/server/metrics/registry";
import { installRequestObservability } from "@/server/request-observability";

// The observability hook only installs itself for the Node.js runtime; the
// tests below exercise it through a real http.Server, exactly like the
// Next.js production server does.
process.env.NEXT_RUNTIME = "nodejs";
installRequestObservability();

const { registry } = getMetrics();

function listen(handler: RequestListener): Promise<Server> {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });
}

async function requestOnce(
  server: Server,
  path: string,
  method = "GET",
): Promise<{ status: number; headers: http.IncomingHttpHeaders }> {
  const address = server.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port: address.port, path, method }, (res) => {
      res.resume();
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
    });
    req.on("error", reject);
    req.end();
  });
}

async function waitFor(
  condition: () => boolean | Promise<boolean>,
  timeoutMs = 1000,
): Promise<void> {
  const started = Date.now();
  while (!(await condition())) {
    if (Date.now() - started > timeoutMs) throw new Error("condition not met in time");
    await Bun.sleep(10);
  }
}

/** Parses Prometheus exposition series lines into a map of series -> value. */
function series(body: string): Map<string, number> {
  const map = new Map<string, number>();
  for (const line of body.split("\n")) {
    // Greedy label-set match: route templates contain braces ({id}), which are
    // legal inside quoted label values.
    const match = /^(\w+)(\{.*\})? ([-+\d.eE]+)$/.exec(line);
    if (match) map.set(`${match[1]}${match[2] ?? ""}`, Number(match[3]));
  }
  return map;
}

interface RequestLog {
  status: number;
  path: string;
}

/**
 * Runs `run` with process.stdout captured, so the JSON access-log lines the
 * observability hook emits can be asserted on like the Prometheus metrics.
 */
async function withCapturedLogs<T>(
  run: () => Promise<T>,
): Promise<{ result: T; logs: RequestLog[] }> {
  const chunks: string[] = [];
  const originalWrite = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((chunk: unknown) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  try {
    const result = await run();
    const logs: RequestLog[] = [];
    for (const line of chunks.join("").split("\n")) {
      let record: Record<string, unknown>;
      try {
        record = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }
      if (record["message"] === "request completed") {
        logs.push({ status: record["status"] as number, path: record["path"] as string });
      }
    }
    return { result, logs };
  } finally {
    process.stdout.write = originalWrite;
  }
}

/** Asserts the client status, the Prometheus status label and the log status
 *  all agree on `committed`, with no other status recorded for the route.
 *  `expectedClient` defaults to `committed`; it only differs where the test
 *  runtime's node:http implementation defers the header write (see test B). */
async function expectCommittedStatus(
  server: Server,
  committed: number,
  expectedClient: number = committed,
  route = "/api/health",
): Promise<void> {
  const { result, logs } = await withCapturedLogs(() => requestOnce(server, route));
  expect(result.status).toBe(expectedClient);

  // The log line is written by the server's "finish" handler, which may fire
  // just after the client has finished reading the response.
  await waitFor(() => logs.some((log) => log.path === route));
  expect(logs.find((log) => log.path === route)!.status).toBe(committed);

  const values = series(await registry.metrics());
  expect(
    values.get(`http_requests_total{method="GET",route="${route}",status="${committed}"}`),
  ).toBe(1);
}

describe("committed HTTP status accounting", () => {
  beforeEach(() => registry.resetMetrics());

  test("body before a later statusCode assignment commits 200 everywhere", async () => {
    const server = await listen((_req, res) => {
      res.write("body");
      res.statusCode = 500;
      res.end();
    });
    try {
      await expectCommittedStatus(server, 200);
      // The naive response.statusCode-at-finish reading would have recorded 500.
      const values = series(await registry.metrics());
      expect(values.get('http_requests_total{method="GET",route="/api/health",status="500"}')).toBe(
        undefined,
      );
    } finally {
      server.close();
    }
  });

  test("explicit writeHead status is committed and wins over a later statusCode assignment", async () => {
    const server = await listen((_req, res) => {
      res.writeHead(201);
      res.statusCode = 500;
      res.end("created");
    });
    try {
      // Telemetry must capture the first committed status — 201 from writeHead
      // — on every runtime. The client assertion is runtime-dependent: Node
      // commits 201 to the wire at writeHead, while Bun's node:http defers the
      // header write until end() and re-reads statusCode, so the client there
      // receives 500 even though writeHead(201) was the first commit. The
      // Node-runtime describe below re-proves wire status = telemetry status
      // under the production runtime (Node 24).
      await expectCommittedStatus(server, 201, process.versions.bun ? 500 : 201);
      const values = series(await registry.metrics());
      expect(values.get('http_requests_total{method="GET",route="/api/health",status="500"}')).toBe(
        undefined,
      );
    } finally {
      server.close();
    }
  });

  test("flushHeaders before a later statusCode assignment commits 200 everywhere", async () => {
    const server = await listen((_req, res) => {
      res.flushHeaders();
      res.statusCode = 500;
      res.end();
    });
    try {
      await expectCommittedStatus(server, 200);
      const values = series(await registry.metrics());
      expect(values.get('http_requests_total{method="GET",route="/api/health",status="500"}')).toBe(
        undefined,
      );
    } finally {
      server.close();
    }
  });

  test("statusCode set before the first body write is the committed status", async () => {
    const server = await listen((_req, res) => {
      res.statusCode = 404;
      res.write("nope");
      res.end();
    });
    try {
      await expectCommittedStatus(server, 404);
    } finally {
      server.close();
    }
  });

  test("implicit commit via end records the statusCode at commit time", async () => {
    const server = await listen((_req, res) => {
      res.statusCode = 503;
      res.end();
    });
    try {
      await expectCommittedStatus(server, 503);
    } finally {
      server.close();
    }
  });

  test("failed writeHead attempt does not become committed telemetry", async () => {
    const server = await listen((_req, res) => {
      try {
        // 99 is outside the valid range; writeHead throws and commits nothing.
        res.writeHead(99);
      } catch {
        res.statusCode = 500;
        res.end("error");
      }
    });
    try {
      // The attempted 99 was never sent to the client, so telemetry must
      // record the status of the commit that actually succeeded (500).
      await expectCommittedStatus(server, 500);
      const values = series(await registry.metrics());
      expect(values.get('http_requests_total{method="GET",route="/api/health",status="99"}')).toBe(
        undefined,
      );
    } finally {
      server.close();
    }
  });
});

/**
 * The commit scenarios above run under Bun, whose node:http defers the header
 * write until the first flush/end (test B documents the one place the wire
 * status therefore differs from Node). Production runs nian-id on Node 24, so
 * this describe bundles the module for the Node runtime with Bun and re-runs
 * the same scenarios in a Node subprocess, proving the contract invariant —
 * the client's wire status equals the committed status in logs and Prometheus
 * — on the runtime that actually serves traffic.
 */
describe("wire status equals telemetry status under the Node runtime", () => {
  const nodeBin = Bun.which("node");

  const scenarioScript = `
process.env.LOG_LEVEL = "error";

import http from "node:http";

const { installRequestObservability } = await import(process.argv[2]);
const { getMetrics } = await import(process.argv[3]);

installRequestObservability();
const registry = getMetrics().registry;

const scenarios = [
  ["write body, statusCode=500, end", (req, res) => { res.write("body"); res.statusCode = 500; res.end(); }, 200],
  ["writeHead(201), statusCode=500, end", (req, res) => { res.writeHead(201); res.statusCode = 500; res.end("created"); }, 201],
  ["flushHeaders, statusCode=500, end", (req, res) => { res.flushHeaders(); res.statusCode = 500; res.end(); }, 200],
  ["statusCode=404, write, end", (req, res) => { res.statusCode = 404; res.write("nope"); res.end(); }, 404],
  ["statusCode=503, end", (req, res) => { res.statusCode = 503; res.end(); }, 503],
  ["failed writeHead(99), statusCode=500, end", (req, res) => { try { res.writeHead(99); } catch { res.statusCode = 500; res.end("error"); } }, 500],
];

const results = [];
let index = 0;
function next() {
  if (index >= scenarios.length) {
    console.log(JSON.stringify(results));
    return;
  }
  const [name, handler, expected] = scenarios[index++];
  registry.resetMetrics();
  const server = http.createServer(handler);
  server.listen(0, "127.0.0.1", () => {
    http.get({ host: "127.0.0.1", port: server.address().port, path: "/api/health" }, (res) => {
      res.resume();
      res.on("end", async () => {
        const body = await registry.metrics();
        const counts = {};
        for (const match of body.matchAll(/http_requests_total\\{[^}]*status="(\\d+)"[^}]*\\} (\\d+)/g)) {
          counts[match[1]] = Number(match[2]);
        }
        results.push({ name, client: res.statusCode, expected, counts });
        server.close(next);
      });
    });
  });
}
next();
`;

  test.skipIf(!nodeBin)("every commit scenario records the client's wire status", async () => {
    const outdir = mkdtempSync(join(tmpdir(), "nian-id-obs-"));
    try {
      const build = await Bun.build({
        entrypoints: [
          join(import.meta.dir, "request-observability.ts"),
          join(import.meta.dir, "metrics", "registry.ts"),
        ],
        outdir,
        target: "node",
        format: "esm",
      });
      expect(build.success, build.logs.map((log) => log.message).join("\n")).toBe(true);
      const outputPath = (name: string) => {
        const found = build.outputs.find((output) => output.path.endsWith(`/${name}`));
        if (!found) throw new Error(`bundle output not found: ${name}`);
        return found.path;
      };

      const script = join(outdir, "scenarios.mjs");
      writeFileSync(script, scenarioScript);
      const run = spawnSync(
        nodeBin!,
        [script, outputPath("request-observability.js"), outputPath("registry.js")],
        { encoding: "utf8", timeout: 30_000 },
      );
      expect(run.status, run.stderr).toBe(0);

      const results = JSON.parse(run.stdout) as Array<{
        name: string;
        client: number;
        expected: number;
        counts: Record<string, number>;
      }>;
      expect(results.length).toBe(6);
      for (const result of results) {
        expect(result.client, result.name).toBe(result.expected);
        // Exactly one active status series: the committed one, counted once.
        const active = Object.entries(result.counts).filter(([, count]) => count > 0);
        expect(active, result.name).toEqual([[String(result.expected), 1]]);
      }
    } finally {
      rmSync(outdir, { recursive: true, force: true });
    }
  });
});
