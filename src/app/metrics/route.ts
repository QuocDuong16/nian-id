import { getMetrics } from "@/server/metrics/registry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Prometheus scrape endpoint (contract: obs.niand.io.vn/docs/application-integration.md).
 * Scraped by the Nian observability agent over the Docker network only; the
 * public gateway (Caddy) answers /metrics with 404 and no auth sits in front
 * of the endpoint. Requests to this path are excluded from the RED metrics.
 */
export async function GET() {
  const { registry } = getMetrics();
  return new Response(await registry.metrics(), {
    headers: {
      "Content-Type": registry.contentType,
      "Cache-Control": "no-store",
    },
  });
}
