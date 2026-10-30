import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { env } from "@/server/env";

const globalDatabase = globalThis as unknown as {
  postgresClient?: ReturnType<typeof postgres>;
};

const client =
  globalDatabase.postgresClient ??
  postgres(env().DATABASE_URL, {
    max: env().NODE_ENV === "production" ? 10 : 4,
    prepare: false,
    // postgres v4 defaults to server-decided parameter types (`infer: false`),
    // which changes UTC/local-time semantics for Date params. Keep v3 behavior
    // until drizzle-orm 0.45 is confirmed compatible with v4's default.
    infer: true,
  });

if (env().NODE_ENV !== "production") globalDatabase.postgresClient = client;

export const db = drizzle(client, { schema });
export { client as postgresClient };
