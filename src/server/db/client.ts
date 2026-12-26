import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { cloudflareEnv } from "@/server/cloudflare";

export type Database = DrizzleD1Database<typeof schema>;

let cached: Database | undefined;

function createDatabase(): Database {
  const { DB } = cloudflareEnv();
  if (!DB) throw new Error("D1 binding DB is not configured");
  return drizzle(DB, { schema });
}

/**
 * Resolves the D1-backed Drizzle client. The binding only exists inside a
 * Worker request (or a Vite dev request with the Cloudflare plugin), so it is
 * resolved lazily instead of at module load. Production isolates reuse the
 * same client; development skips the cache so HMR picks up fresh bindings.
 */
export function getDatabase(): Database {
  if (cached) return cached;
  const instance = createDatabase();
  if (process.env.NODE_ENV === "production") cached = instance;
  return instance;
}

export const db: Database = new Proxy({} as Database, {
  get(_target, property) {
    const instance = getDatabase();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
