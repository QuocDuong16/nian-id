import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, postgresClient } from "@/server/db/client";
import { log } from "@/server/log";

await migrate(db, { migrationsFolder: "src/db/migrations" });
await postgresClient.end();

log.info("database migrations applied");
