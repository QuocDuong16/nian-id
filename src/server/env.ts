import { z } from "zod";

// Optional Worker secrets use "-" as an explicit "disabled" sentinel so the
// deploy step can always upload a non-empty value for every declared secret.
const blankToUndefined = (value: unknown) => (value === "" || value === "-" ? undefined : value);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  AUTH_SECRET: z.string().min(32),
  AUTH_GITHUB_ID: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  AUTH_GITHUB_SECRET: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  ADMIN_GITHUB_IDS: z.string().default(""),
  CONTACT_HASH_SECRET: z.string().min(32),
  TELEGRAM_BOT_TOKEN: z.preprocess(blankToUndefined, z.string().min(10).optional()),
  TELEGRAM_CHAT_ID: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  MEDIA_BUCKET_NAME: z.string().min(3).default("nian-media"),
  MEDIA_STORAGE_QUOTA_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(4 * 1024 ** 3),
  MEDIA_ASSET_LIMIT: z.coerce.number().int().positive().default(2000),
  MEDIA_PUBLIC_BASE_URL: z.url(),
  TURNSTILE_SITE_KEY: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  TURNSTILE_SECRET_KEY: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  JPL_HORIZONS_URL: z.url().default("https://ssd.jpl.nasa.gov/api/horizons.api"),
  EPHEMERIS_MAX_STALE_HOURS: z.coerce.number().int().positive().default(48),
  UMAMI_SCRIPT_URL: z.preprocess(blankToUndefined, z.url().optional()),
  UMAMI_RECORDER_URL: z.preprocess(blankToUndefined, z.url().optional()),
  UMAMI_WEBSITE_ID: z.preprocess(blankToUndefined, z.string().uuid().optional()),
});

let cached: z.infer<typeof schema> | undefined;

export function env() {
  cached ??= schema.parse(process.env);
  return cached;
}

export function adminGithubIds() {
  return new Set(
    env()
      .ADMIN_GITHUB_IDS.split(",")
      .map((value) => value.trim())
      .filter(Boolean),
  );
}
