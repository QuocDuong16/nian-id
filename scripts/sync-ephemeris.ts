import { eq, lt } from "drizzle-orm";
import { ephemerisRuns, ephemerisSamples } from "@/db/schema";
import {
  horizonsTargets,
  horizonsUrl,
  parseHorizonsVectorCsv,
  type ParsedHorizonsSample,
} from "@/features/universe/ephemeris/horizons";
import { db, postgresClient } from "@/server/db/client";
import { env } from "@/server/env";
import { log } from "@/server/log";

type HorizonsResponse = { result?: string; error?: string };

const now = new Date();
const windowStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
windowStart.setUTCMinutes(0, 0, 0);
const windowEnd = new Date(windowStart.getTime() + 15 * 24 * 60 * 60 * 1000);

const inserted = await db
  .insert(ephemerisRuns)
  .values({
    status: "running",
    windowStart,
    windowEnd,
    queryMetadata: {
      step: "1 hour",
      frame: "ICRF / ecliptic J2000",
      units: "AU-D",
      targets: horizonsTargets.map((target) => target.bodyKey),
    },
  })
  .returning({ id: ephemerisRuns.id });

const runId = inserted[0]?.id;
if (!runId) throw new Error("Could not create ephemeris run");

try {
  const allSamples: ParsedHorizonsSample[] = [];
  const responseTexts: string[] = [];

  for (const target of horizonsTargets) {
    const url = horizonsUrl(env().JPL_HORIZONS_URL, target, windowStart, windowEnd);
    const response = await fetch(url, {
      headers: { "User-Agent": "nian.id ephemeris cache/1.0 (server-side daily sync)" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Horizons ${target.bodyKey}: HTTP ${response.status}`);
    const payload = (await response.json()) as HorizonsResponse;
    if (payload.error || !payload.result) {
      throw new Error(`Horizons ${target.bodyKey}: ${payload.error ?? "missing result"}`);
    }
    responseTexts.push(payload.result);
    allSamples.push(
      ...parseHorizonsVectorCsv(payload.result, target.bodyKey, target.originBodyKey),
    );
  }

  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(responseTexts.join("\n--target--\n")),
  );
  const responseChecksum = Array.from(new Uint8Array(digest), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");

  await db.transaction(async (tx) => {
    for (let index = 0; index < allSamples.length; index += 500) {
      const chunk = allSamples.slice(index, index + 500);
      await tx.insert(ephemerisSamples).values(
        chunk.map((sample) => ({
          runId,
          bodyKey: sample.bodyKey,
          originBodyKey: sample.originBodyKey,
          epochUtc: sample.epochUtc,
          julianDayTdb: sample.julianDayTdb,
          xAu: sample.positionAu[0],
          yAu: sample.positionAu[1],
          zAu: sample.positionAu[2],
          vxAuPerDay: sample.velocityAuPerDay[0],
          vyAuPerDay: sample.velocityAuPerDay[1],
          vzAuPerDay: sample.velocityAuPerDay[2],
        })),
      );
    }
    await tx
      .update(ephemerisRuns)
      .set({
        status: "succeeded",
        responseChecksum,
        finishedAt: new Date(),
      })
      .where(eq(ephemerisRuns.id, runId));
  });

  await db
    .delete(ephemerisRuns)
    .where(lt(ephemerisRuns.finishedAt, new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)));

  log.info("cached ephemeris samples", {
    count: allSamples.length,
    window_end: windowEnd.toISOString(),
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  await db
    .update(ephemerisRuns)
    .set({ status: "failed", error: message, finishedAt: new Date() })
    .where(eq(ephemerisRuns.id, runId));
  log.error("ephemeris sync failed", { error, run_id: runId });
  process.exitCode = 1;
} finally {
  await postgresClient.end();
}
