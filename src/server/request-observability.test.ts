import { beforeEach, describe, expect, test } from "bun:test";
import http, { type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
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
      // receives 500 even though writeHead(201) was the first commit.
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
});
