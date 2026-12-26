import { env as workerEnv } from "cloudflare:workers";
import type { AnalyticsEngineDataset, D1Database, R2Bucket } from "@cloudflare/workers-types";

/**
 * Cloudflare bindings declared in cloudflare.config.ts. String vars/secrets are
 * exposed on process.env via nodejs_compat and read through `env()` in
 * src/server/env.ts; resource bindings come from the `cloudflare:workers` env.
 */
export type AppBindings = {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  ANALYTICS?: AnalyticsEngineDataset;
};

export function cloudflareEnv(): AppBindings {
  return workerEnv as unknown as AppBindings;
}

export function mediaBucket(): R2Bucket {
  const bucket = cloudflareEnv().MEDIA_BUCKET;
  if (!bucket) throw new Error("MEDIA_BUCKET binding is not configured");
  return bucket;
}
