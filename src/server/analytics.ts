import { cloudflareEnv } from "@/server/cloudflare";

type AnalyticsPoint = {
  blobs?: string[];
  doubles?: number[];
  indexes?: string[];
};

/**
 * Best-effort Cloudflare Analytics Engine write. Analytics is optional so
 * local development, tests and environments without the binding stay quiet.
 */
export function trackEvent(point: AnalyticsPoint) {
  try {
    const dataset = cloudflareEnv().ANALYTICS;
    if (!dataset) return;
    dataset.writeDataPoint({
      blobs: point.blobs ?? [],
      doubles: point.doubles ?? [],
      indexes: point.indexes ?? [],
    });
  } catch {
    // Analytics must never break a request.
  }
}
