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
  });

if (env().NODE_ENV !== "production") globalDatabase.postgresClient = client;

export const db = drizzle(client, { schema });
export { client as postgresClient };
