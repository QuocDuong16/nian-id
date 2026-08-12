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
export function installRequestObservability() {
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
        log.info("request completed", {
          request_id: requestId,
          method: request.method ?? "GET",
          path,
          status: response.statusCode,
          duration_ms: Math.round(durationMs),
        });
        if (tracked) {
          const labels = {
            method: normalizeMethod(request.method),
            route: routeTemplateFor(path),
            status: String(response.statusCode),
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
