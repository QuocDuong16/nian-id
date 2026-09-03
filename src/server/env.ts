import { z } from "zod";

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);
const preferRuntimeStorageCredential =
  (runtimeName: "RUSTFS_ACCESS_KEY" | "RUSTFS_SECRET_KEY") => (value: unknown) =>
    blankToUndefined(process.env[runtimeName]) ?? blankToUndefined(value);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  AUTH_GITHUB_ID: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  AUTH_GITHUB_SECRET: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  ADMIN_GITHUB_IDS: z.string().default(""),
  CONTACT_HASH_SECRET: z.string().min(32),
  TELEGRAM_BOT_TOKEN: z.preprocess(blankToUndefined, z.string().min(10).optional()),
  TELEGRAM_CHAT_ID: z.preprocess(blankToUndefined, z.string().min(1).optional()),
  S3_ENDPOINT: z.url(),
  S3_BROWSER_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1).default("us-east-1"),
  S3_BUCKET: z.string().min(3),
  S3_ACCESS_KEY_ID: z.preprocess(
    preferRuntimeStorageCredential("RUSTFS_ACCESS_KEY"),
    z.string().min(1),
  ),
  S3_SECRET_ACCESS_KEY: z.preprocess(
    preferRuntimeStorageCredential("RUSTFS_SECRET_KEY"),
    z.string().min(8),
  ),
  S3_PUBLIC_BASE_URL: z.url(),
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
