import { bindings, defineConfig, defineWorker } from "cf/config";
import { createWorkersResponseStoreSelfContainedConfig } from "@vinext/cloudflare/cache/config";

const cache = await createWorkersResponseStoreSelfContainedConfig({
  worker: "nian-id",
  bucket: "nian-id-response-store-cache-bodies",
});

export default defineConfig({
  worker: defineWorker({
    ...cache,
    name: "nian-id",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-24",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      logs: { enabled: true, headSamplingRate: 1 },
    },
    // Canonical origin + www + legacy media host (both redirect to niand.id.vn
    // in src/proxy.ts; media is served under https://niand.id.vn/media/*).
    domains: ["niand.id.vn", "www.niand.id.vn", "media.niand.id.vn"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ...cache.env,
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      DB: bindings.d1({
        name: "nian-id",
        id: process.env.D1_DATABASE_ID || "68716e39-688e-4679-8cdc-815395aeee8d",
      }),
      MEDIA_BUCKET: bindings.r2({ name: "nian-media" }),
      ANALYTICS: bindings.analyticsEngineDataset({ name: "nian_id_events" }),
      MEDIA_BUCKET_NAME: bindings.text("nian-media"),
      // R2 free-tier guardrails (4 GiB of the 10 GB free allowance, 2,000 assets).
      MEDIA_STORAGE_QUOTA_BYTES: bindings.text("4294967296"),
      MEDIA_ASSET_LIMIT: bindings.text("2000"),
      JPL_HORIZONS_URL: bindings.text("https://ssd.jpl.nasa.gov/api/horizons.api"),
      EPHEMERIS_MAX_STALE_HOURS: bindings.text("48"),
      LOG_LEVEL: bindings.text("info"),
      // Environment-specific values (local: .dev.vars, production: .env.production
      // uploaded once as Worker secrets). "-" disables optional integrations.
      APP_URL: bindings.secret(),
      MEDIA_PUBLIC_BASE_URL: bindings.secret(),
      TURNSTILE_SITE_KEY: bindings.secret(),
      TURNSTILE_SECRET_KEY: bindings.secret(),
      UMAMI_SCRIPT_URL: bindings.secret(),
      UMAMI_RECORDER_URL: bindings.secret(),
      UMAMI_WEBSITE_ID: bindings.secret(),
      AUTH_SECRET: bindings.secret(),
      AUTH_GITHUB_ID: bindings.secret(),
      AUTH_GITHUB_SECRET: bindings.secret(),
      ADMIN_GITHUB_IDS: bindings.secret(),
      CONTACT_HASH_SECRET: bindings.secret(),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_CHAT_ID: bindings.secret(),
    },
  }),
});
