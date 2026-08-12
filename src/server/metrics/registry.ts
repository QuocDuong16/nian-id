import { Counter, Gauge, Histogram, Registry } from "prom-client";

/**
 * Prometheus RED metrics for the Nian observability stack.
 *
 * Contract: obs.niand.io.vn/docs/application-integration.md
 * - `http_requests_total` counter, labels `method`, `route`, `status`
 * - `http_request_duration_seconds` histogram, same labels
 * - `http_requests_in_flight` gauge, no per-request labels
 *
 * A dedicated registry keeps the scrape output to exactly the contract's
 * metrics; prom-client's default registry stays untouched.
 */

const DURATION_BUCKETS = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 20, 30];

export interface NianIdMetrics {
  registry: Registry;
  httpRequestsTotal: Counter<"method" | "route" | "status">;
  httpRequestDurationSeconds: Histogram<"method" | "route" | "status">;
  httpRequestsInFlight: Gauge<string>;
}

export function createMetricsRegistry(): NianIdMetrics {
  const registry = new Registry();
  return {
    registry,
    httpRequestsTotal: new Counter({
      name: "http_requests_total",
      help: "Total number of HTTP requests processed",
      labelNames: ["method", "route", "status"],
      registers: [registry],
    }),
    httpRequestDurationSeconds: new Histogram({
      name: "http_request_duration_seconds",
      help: "HTTP request duration in seconds",
      labelNames: ["method", "route", "status"],
      buckets: DURATION_BUCKETS,
      registers: [registry],
    }),
    httpRequestsInFlight: new Gauge({
      name: "http_requests_in_flight",
      help: "Number of HTTP requests currently being processed",
      registers: [registry],
    }),
  };
}

/**
 * Next.js bundles `instrumentation.ts` and route handlers as separate server
 * bundles, so a module-level singleton would be duplicated. The registry lives
 * on `globalThis` instead: instrumentation records into the same instance that
 * the /metrics route handler reads.
 */
const GLOBAL_KEY = "__nian_id_metrics__";

type MetricsGlobal = typeof globalThis & { [GLOBAL_KEY]?: NianIdMetrics };

export function getMetrics(): NianIdMetrics {
  const global = globalThis as MetricsGlobal;
  return (global[GLOBAL_KEY] ??= createMetricsRegistry());
}
