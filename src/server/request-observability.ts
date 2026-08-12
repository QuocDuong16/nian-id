import { randomUUID } from "node:crypto";
import http from "node:http";
import { log } from "@/server/log";
import { getMetrics } from "@/server/metrics/registry";
import { isTrackedPath, normalizeMethod, routeTemplateFor } from "@/server/metrics/routes";

/**
 * Node.js-only request observability, loaded from src/instrumentation.ts
 * behind a `NEXT_RUNTIME === "nodejs"` guard. Keeping the node: imports in a
 * separate module (instead of instrumentation.ts itself) keeps the Edge
 * Runtime build of instrumentation free of Node.js APIs it cannot run.
 */

/**
 * The HTTP status actually committed to the client, captured at the first
 * header commit. `response.statusCode` at "finish" is not a reliable
 * representation of what the client received: handlers can reassign it after
 * headers were already sent (e.g. `write()` commits 200, then `statusCode =
 * 500`), so the client saw the earlier status. First commit wins and later
 * assignments never overwrite it. (Contract: obs.niand.io.vn/docs/
 * application-integration.md — record the committed status, not the mutable
 * property.)
 */
const committedStatus = new WeakMap<http.ServerResponse, number>();

/** Records the status of the first header commit for a response. */
function captureCommittedStatus(response: http.ServerResponse, status: number): void {
  if (!committedStatus.has(response)) committedStatus.set(response, status);
}

let installed = false;

export function installRequestObservability() {
  // Installing twice would wrap the emit hook again and double-count every
  // request, so the whole instrumentation installs at most once per process.
  if (installed) return;
  installed = true;

  // Every path that commits response headers funnels through
  // ServerResponse.prototype.writeHead: explicit writeHead() calls and the
  // implicit commits made by write(), end() and flushHeaders() via
  // _implicitHeader(). Observing it captures the status the client actually
  // received at the first commit; the original behavior, `this`, overload
  // semantics, arguments and return value are preserved untouched. The status
  // is captured only after the original call succeeded — a writeHead() that
  // throws (e.g. an invalid status code) never commits anything and must not
  // be treated as a committed status.
  type WriteHead = (this: http.ServerResponse, ...args: unknown[]) => http.ServerResponse;
  const originalWriteHead = http.ServerResponse.prototype.writeHead as WriteHead;
  http.ServerResponse.prototype.writeHead = function (
    this: http.ServerResponse,
    ...args: unknown[]
  ) {
    const result = originalWriteHead.apply(this, args);
    // The runtime has validated and stored this as the status it will write;
    // on the implicit-commit path this is the statusCode property passed in.
    captureCommittedStatus(this, this.statusCode);
    return result;
  } as typeof http.ServerResponse.prototype.writeHead;

  // flushHeaders() also commits headers; it routes through writeHead today,
  // but observe it directly so the first-commit capture cannot drift if Node
  // ever stops routing it there. Same capture-after-success rule applies.
  const originalFlushHeaders = http.ServerResponse.prototype.flushHeaders;
  http.ServerResponse.prototype.flushHeaders = function (this: http.ServerResponse) {
    const result = originalFlushHeaders.apply(this);
    captureCommittedStatus(this, this.statusCode);
    return result;
  } as typeof http.ServerResponse.prototype.flushHeaders;

  // Emit a JSON access log for every request the Next.js server handles and
  // assign a request id that route handlers can read via the x-request-id header.
  // Prometheus RED metrics are recorded in the same hook so every request the
  // Node server handles is counted exactly once, including streaming responses.
  type ServerEmit = (event: string | symbol, ...args: unknown[]) => boolean;
  const originalEmit = http.Server.prototype.emit as ServerEmit;
  http.Server.prototype.emit = function (
    this: http.Server,
    event: string | symbol,
    ...args: unknown[]
  ) {
    if (event === "request" && args.length >= 2) {
      const request = args[0] as http.IncomingMessage;
      const response = args[1] as http.ServerResponse;
      const requestId = randomUUID();
      request.headers["x-request-id"] = requestId;
      response.setHeader("x-request-id", requestId);
      const startedAt = performance.now();

      const path = pathnameOnly(request.url);
      const tracked = isTrackedPath(path);
      const { httpRequestsInFlight, httpRequestsTotal, httpRequestDurationSeconds } = getMetrics();
      if (tracked) httpRequestsInFlight.inc();

      // A response can close without ever finishing (client disconnect); the
      // settled flag makes sure the in-flight slot is released exactly once.
      let settled = false;
      const releaseInFlight = () => {
        if (!tracked || settled) return;
        settled = true;
        httpRequestsInFlight.dec();
      };

      response.on("finish", () => {
        const durationMs = performance.now() - startedAt;
        // The status committed when headers first went out; response.statusCode
        // may have been reassigned after the client already saw a different
        // status. Fall back to the property only if nothing was ever committed.
        const status = committedStatus.get(response) ?? response.statusCode;
        log.info("request completed", {
          request_id: requestId,
          method: request.method ?? "GET",
          path,
          status,
          duration_ms: Math.round(durationMs),
        });
        if (tracked) {
          const labels = {
            method: normalizeMethod(request.method),
            route: routeTemplateFor(path),
            status: String(status),
          };
          httpRequestsTotal.inc(labels);
          httpRequestDurationSeconds.observe(labels, durationMs / 1000);
        }
        releaseInFlight();
      });
      response.on("close", releaseInFlight);
    }
    return originalEmit.call(this, event, ...args);
  } as typeof http.Server.prototype.emit;
}

function pathnameOnly(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url, "http://localhost").pathname;
  } catch {
    return url;
  }
}
