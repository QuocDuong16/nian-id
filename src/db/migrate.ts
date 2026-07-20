import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, postgresClient } from "@/server/db/client";

await migrate(db, { migrationsFolder: "src/db/migrations" });
await postgresClient.end();

console.info("Database migrations applied.");
