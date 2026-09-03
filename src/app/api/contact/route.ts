import { after } from "next/server";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { contactMessages, contactRateLimits, projects } from "@/db/schema";
import { db } from "@/server/db/client";
import { env } from "@/server/env";
import { log, requestIdFrom } from "@/server/log";
import { hashClient, verifyContactToken } from "@/server/services/contact-token";
import { sendContactNotification } from "@/server/services/notify-telegram";

const requestSchema = z.object({
  locale: z.enum(["vi", "en"]),
  name: z.string().trim().min(2).max(80),
  email: z
    .email()
    .max(254)
    .transform((value) => value.toLowerCase()),
  message: z.string().trim().min(10).max(2000),
  projectId: z.uuid().optional(),
  website: z.string().max(200).default(""),
  formToken: z.string().min(10).max(256),
});

function windowStart(now: Date, minutes: number) {
  const duration = minutes * 60 * 1000;
  return new Date(Math.floor(now.getTime() / duration) * duration);
}

async function consumeRateLimit(clientHash: string, now: Date, minutes: number, limit: number) {
  const start = windowStart(now, minutes);
  const result = await db
    .insert(contactRateLimits)
    .values({
      clientHash,
      windowMinutes: minutes,
      windowStart: start,
      count: 1,
      expiresAt: new Date(start.getTime() + minutes * 60 * 1000),
    })
    .onConflictDoUpdate({
      target: [
        contactRateLimits.clientHash,
        contactRateLimits.windowMinutes,
        contactRateLimits.windowStart,
      ],
      set: { count: sql`${contactRateLimits.count} + 1` },
    })
    .returning({ count: contactRateLimits.count });
  return (result[0]?.count ?? limit + 1) <= limit;
}

export async function POST(request: Request) {
  const configuredOrigin = new URL(env().APP_URL).origin;
  const origin = request.headers.get("origin");
  if (origin && origin !== configuredOrigin) {
    return Response.json({ ok: false, error: "invalid_origin" }, { status: 403 });
  }

  let input: z.infer<typeof requestSchema>;
  try {
    input = requestSchema.parse(await request.json());
  } catch {
    return Response.json({ ok: false, error: "invalid_input" }, { status: 400 });
  }

  try {
    const issuedAt = await verifyContactToken(input.formToken);
    if (!issuedAt) return Response.json({ ok: false, error: "invalid_form" }, { status: 400 });

    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const clientHash = await hashClient(forwarded || "unknown-client");
    const now = new Date();
    const [shortWindow, dailyWindow] = await Promise.all([
      consumeRateLimit(clientHash, now, 15, 5),
      consumeRateLimit(clientHash, now, 24 * 60, 20),
    ]);
    if (!shortWindow || !dailyWindow) {
      return Response.json(
        { ok: false, error: "rate_limited" },
        { status: 429, headers: { "Retry-After": "900" } },
      );
    }

    const spamScore = (input.website ? 10 : 0) + (Date.now() - issuedAt < 3000 ? 5 : 0);
    let projectSlug: string | null = null;
    if (input.projectId) {
      const project = await db
        .select({ id: projects.id, slug: projects.slug })
        .from(projects)
        .where(sql`${projects.id} = ${input.projectId}`)
        .limit(1);
      if (!project[0]) {
        return Response.json({ ok: false, error: "invalid_project" }, { status: 400 });
      }
      projectSlug = project[0].slug;
    }
    const receivedAt = new Date();
    await db.insert(contactMessages).values({
      locale: input.locale,
      name: input.name,
      email: input.email,
      message: input.message,
      ...(input.projectId ? { projectId: input.projectId } : {}),
      status: spamScore > 0 ? "spam" : "new",
      spamScore,
      clientHash,
      sourcePath: new URL(request.url).pathname,
    });

    // Telegram ping runs after the response so submission latency never grows.
    after(() =>
      sendContactNotification({
        name: input.name,
        email: input.email,
        message: input.message,
        locale: input.locale,
        projectSlug,
        spamScore,
        receivedAt,
      }),
    );

    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    log.error("contact: failed to process message", {
      error,
      request_id: requestIdFrom(request.headers),
    });
    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
  }
}
