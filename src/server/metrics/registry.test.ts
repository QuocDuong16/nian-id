import { beforeEach, describe, expect, test } from "bun:test";
import http, { type RequestListener, type Server } from "node:http";
import net, { type AddressInfo } from "node:net";
import { GET as metricsGET } from "@/app/metrics/route";
import { installRequestObservability } from "@/server/request-observability";
import { getMetrics } from "./registry";
import { ROUTE_TEMPLATES, UNMATCHED_ROUTE } from "./routes";

// The observability hook only installs itself for the Node.js runtime; the
// tests below exercise it through a real http.Server, exactly like the
// Next.js production server does.
process.env.NEXT_RUNTIME = "nodejs";
installRequestObservability();

const { registry, httpRequestsInFlight } = getMetrics();

const ALLOWED_METHOD_LABELS = new Set([
  "GET",
  "HEAD",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "OPTIONS",
  "OTHER",
]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

/** Sends a raw HTTP request line so arbitrary method tokens reach the server
 *  verbatim (Node's http client and Bun's fetch both normalize them to GET). */
function rawRequest(port: number, path: string, method: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, "127.0.0.1", () => {
      socket.write(`${method} ${path} HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n`);
    });
    let raw = "";
    socket.on("data", (chunk) => {
      raw += chunk.toString();
    });
    socket.on("end", () => resolve(Number(raw.split(" ")[1] ?? 0)));
    socket.on("error", reject);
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

const ok = (req: http.IncomingMessage, res: http.ServerResponse) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("ok");
};

describe("Prometheus RED metrics via instrumentation", () => {
  beforeEach(() => registry.resetMetrics());

  test("records method, route template and status for handled requests", async () => {
    const server = await listen(ok);
    try {
      const { headers } = await requestOnce(server, "/api/health");
      expect(headers["x-request-id"]).toBeTruthy();
      await requestOnce(server, "/admin/projects/111");
      await requestOnce(server, "/admin/projects/222");

      const body = await registry.metrics();
      const values = series(body);
      expect(values.get('http_requests_total{method="GET",route="/api/health",status="200"}')).toBe(
        1,
      );
      expect(
        values.get('http_requests_total{method="GET",route="/admin/projects/{id}",status="200"}'),
      ).toBe(2);
      expect(
        values.get(
          'http_request_duration_seconds_count{method="GET",route="/api/health",status="200"}',
        ),
      ).toBe(1);
      expect(
        values.get(
          'http_request_duration_seconds_count{method="GET",route="/admin/projects/{id}",status="200"}',
        ),
      ).toBe(2);
      expect(body).not.toContain('route="/admin/projects/111"');
      expect(values.get("http_requests_in_flight")).toBe(0);
    } finally {
      server.close();
    }
  });

  test("unknown routes collapse to unmatched, never raw paths", async () => {
    const server = await listen((req, res) => {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("nope");
    });
    try {
      await requestOnce(server, "/nope/xyz");
      await requestOnce(server, "/nope/xyz?query=1");
      const body = await registry.metrics();
      const values = series(body);
      expect(
        values.get(`http_requests_total{method="GET",route="${UNMATCHED_ROUTE}",status="404"}`),
      ).toBe(2);
      expect(body).not.toContain('route="/nope/xyz"');
    } finally {
      server.close();
    }
  });

  test("arbitrary methods are recorded as OTHER", async () => {
    const server = await listen(ok);
    try {
      const address = server.address() as AddressInfo;
      // TRACE is accepted by Node's HTTP parser but outside the bounded method
      // set, so it must collapse to OTHER (BREW is rejected with 400 before the
      // request event ever fires).
      const status = await rawRequest(address.port, "/api/health", "TRACE");
      expect(status).toBe(200);
      const body = await registry.metrics();
      const values = series(body);
      expect(
        values.get('http_requests_total{method="OTHER",route="/api/health",status="200"}'),
      ).toBe(1);
      expect(body).not.toContain('method="TRACE"');
    } finally {
      server.close();
    }
  });

  test("scraping /metrics and non-GET /metrics do not pollute RED metrics", async () => {
    const server = await listen((req, res) => {
      if (req.url?.startsWith("/metrics")) {
        res.writeHead(req.method === "GET" ? 200 : 405, { "Content-Type": "text/plain" });
        res.end("scrape payload");
      } else {
        ok(req, res);
      }
    });
    try {
      await requestOnce(server, "/metrics");
      await requestOnce(server, "/metrics", "POST");
      expect((await registry.metrics()).includes("http_requests_total{")).toBe(false);
      expect((await httpRequestsInFlight.get()).values[0]!.value).toBe(0);
    } finally {
      server.close();
    }
  });

  test("streaming responses are counted once and released when the stream ends", async () => {
    const server = await listen((req, res) => {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      res.write("data: hello\n\n");
      setTimeout(() => res.end("data: done\n\n"), 150);
    });
    try {
      const address = server.address() as AddressInfo;
      // A three-segment path with no registered template, so the request lands
      // in the unmatched route bucket (a single segment would match {locale}).
      const response = await fetch(`http://127.0.0.1:${address.port}/x/y/stream`);
      expect(response.status).toBe(200);
      const reader = response.body!.getReader();
      await reader.read();
      // First chunk arrived while the server was still streaming: the request
      // must still hold its in-flight slot.
      expect((await httpRequestsInFlight.get()).values[0]!.value).toBe(1);
      await reader.read();
      // The slot is released once the stream completes.
      await waitFor(async () => (await httpRequestsInFlight.get()).values[0]!.value === 0);

      const body = await registry.metrics();
      const values = series(body);
      expect(
        values.get(`http_requests_total{method="GET",route="${UNMATCHED_ROUTE}",status="200"}`),
      ).toBe(1);
      expect(values.get("http_requests_in_flight")).toBe(0);
    } finally {
      server.close();
    }
  });

  test("registry exposes no forbidden high-cardinality label values", async () => {
    const server = await listen(ok);
    try {
      await requestOnce(server, "/api/health");
      await requestOnce(server, "/admin/projects/123e4567-e89b-12d3-a456-426614174000");
      await requestOnce(server, "/api/auth/callback/github");
      await requestOnce(server, "/vi/work/slug-with-dashes");
      await requestOnce(server, "/totally/unknown/path?page=2", "BREW");

      const body = await registry.metrics();
      const labelPattern = /(\w+)="([^"]*)"/g;
      const routes = new Set<string>();
      const methods = new Set<string>();
      let match: RegExpExecArray | null;
      while ((match = labelPattern.exec(body))) {
        const name = match[1]!;
        const value = match[2]!;
        if (name === "route") routes.add(value);
        if (name === "method") methods.add(value);
        expect(value).not.toMatch(UUID);
        expect(value).not.toMatch(/[\s?=&]/);
      }
      for (const route of routes) {
        expect([...ROUTE_TEMPLATES, UNMATCHED_ROUTE]).toContain(route);
      }
      for (const method of methods) {
        expect(ALLOWED_METHOD_LABELS.has(method)).toBe(true);
      }
    } finally {
      server.close();
    }
  });
});

describe("GET /metrics route handler", () => {
  test("serves Prometheus exposition with the scrape content type", async () => {
    const response = await metricsGET();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/plain");
    const body = await response.text();
    expect(body).toContain("# HELP http_requests_total");
    expect(body).toContain("# TYPE http_requests_total counter");
    expect(body).toContain("# TYPE http_request_duration_seconds histogram");
    expect(body).toContain("# TYPE http_requests_in_flight gauge");
  });
});
