import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { log } from "@/server/log";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await db.get(sql`select 1`);
    return Response.json(
      { status: "ok", database: "ready", timestamp: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    log.error("health check: database unavailable", { error });
    return Response.json(
      { status: "degraded", database: "unavailable", timestamp: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
