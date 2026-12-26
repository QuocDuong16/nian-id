import { after } from "next/server";
import type { BatchItem } from "drizzle-orm/batch";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { contactMessages, contactRateLimits, projects } from "@/db/schema";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import { trackEvent } from "@/server/analytics";
import { db } from "@/server/db/client";
import { env } from "@/server/env";
import { log } from "@/server/log";
import { hashClient, verifyContactToken } from "@/server/services/contact-token";
import { sendContactNotification } from "@/server/services/notify-telegram";
import { verifyTurnstile } from "@/server/services/turnstile";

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
  privacyConsent: z.literal(true),
  idempotencyKey: z.uuid().optional(),
  turnstileToken: z.string().max(2048).optional(),
});

type ContactInput = z.infer<typeof requestSchema>;

type StoredContact = {
  locale: string;
  name: string;
  email: string;
  message: string;
  projectId: string | null;
};

type SqliteStatement = BatchItem<"sqlite">;

const SHORT_WINDOW_MINUTES = 15;
const SHORT_WINDOW_LIMIT = 5;
const DAILY_WINDOW_MINUTES = 24 * 60;
const DAILY_WINDOW_LIMIT = 20;

function matchesStoredPayload(stored: StoredContact, input: ContactInput) {
  return (
    stored.locale === input.locale &&
    stored.name === input.name &&
    stored.email === input.email &&
    stored.message === input.message &&
    stored.projectId === (input.projectId ?? null)
  );
}

async function findByIdempotencyKey(key: string) {
  const rows = await db
    .select({
      locale: contactMessages.locale,
      name: contactMessages.name,
      email: contactMessages.email,
      message: contactMessages.message,
      projectId: contactMessages.projectId,
    })
    .from(contactMessages)
    .where(eq(contactMessages.idempotencyKey, key))
    .limit(1);
  return rows[0] ?? null;
}

function windowStart(now: Date, minutes: number) {
  const duration = minutes * 60 * 1000;
  return new Date(Math.floor(now.getTime() / duration) * duration);
}

function rateLimitStatement(clientHash: string, now: Date, minutes: number) {
  const start = windowStart(now, minutes);
  return db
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
}

function decrementRateLimit(clientHash: string, minutes: number, start: Date): SqliteStatement {
  return db
    .update(contactRateLimits)
    .set({ count: sql`${contactRateLimits.count} - 1` })
    .where(
      and(
        eq(contactRateLimits.clientHash, clientHash),
        eq(contactRateLimits.windowMinutes, minutes),
        eq(contactRateLimits.windowStart, start),
        gt(contactRateLimits.count, 0),
      ),
    );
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

    // Fast path: a replay of an already stored submission costs neither a
    // rate-limit slot nor a Turnstile token (tokens are single-use).
    if (input.idempotencyKey) {
      const existing = await findByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        if (matchesStoredPayload(existing, input)) {
          trackEvent({ blobs: ["contact", "deduplicated"] });
          return Response.json({ ok: true, deduplicated: true }, { status: 201 });
        }
        trackEvent({ blobs: ["contact", "idempotency_conflict"] });
        return Response.json({ ok: false, error: "idempotency_conflict" }, { status: 409 });
      }
    }

    const forwarded =
      request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (!(await verifyTurnstile(input.turnstileToken, forwarded || undefined))) {
      trackEvent({ blobs: ["contact", "turnstile_failed"] });
      return Response.json({ ok: false, error: "turnstile_failed" }, { status: 400 });
    }

    const clientHash = await hashClient(forwarded || "unknown-client");

    let projectSlug: string | null = null;
    if (input.projectId) {
      const project = await db
        .select({ id: projects.id, slug: projects.slug })
        .from(projects)
        .where(eq(projects.id, input.projectId))
        .limit(1);
      if (!project[0]) {
        return Response.json({ ok: false, error: "invalid_project" }, { status: 400 });
      }
      projectSlug = project[0].slug;
    }

    const spamScore = (input.website ? 10 : 0) + (Date.now() - issuedAt < 3000 ? 5 : 0);
    const now = new Date();
    const shortStart = windowStart(now, SHORT_WINDOW_MINUTES);
    const dailyStart = windowStart(now, DAILY_WINDOW_MINUTES);

    // One atomic SQLite transaction: bump both rate-limit windows and insert
    // the message. The unique idempotency index turns concurrent retries into a
    // single row; the losing request compensates below.
    const [shortRows, dailyRows, insertedRows] = await db.batch([
      rateLimitStatement(clientHash, now, SHORT_WINDOW_MINUTES),
      rateLimitStatement(clientHash, now, DAILY_WINDOW_MINUTES),
      db
        .insert(contactMessages)
        .values({
          locale: input.locale,
          name: input.name,
          email: input.email,
          message: input.message,
          ...(input.projectId ? { projectId: input.projectId } : {}),
          status: spamScore > 0 ? "spam" : "new",
          spamScore,
          clientHash,
          sourcePath: new URL(request.url).pathname,
          consentAt: now,
          consentVersion: PRIVACY_POLICY_VERSION,
          createdAt: now,
          ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
        })
        .onConflictDoNothing({ target: contactMessages.idempotencyKey })
        .returning({ id: contactMessages.id }),
      db.delete(contactRateLimits).where(lt(contactRateLimits.expiresAt, now)),
    ]);

    const insertedId = insertedRows[0]?.id;
    const shortCount = shortRows[0]?.count ?? SHORT_WINDOW_LIMIT + 1;
    const dailyCount = dailyRows[0]?.count ?? DAILY_WINDOW_LIMIT + 1;

    async function refund(removeMessageId?: string) {
      const statements: SqliteStatement[] = [];
      if (removeMessageId) {
        statements.push(db.delete(contactMessages).where(eq(contactMessages.id, removeMessageId)));
      }
      statements.push(
        decrementRateLimit(clientHash, SHORT_WINDOW_MINUTES, shortStart),
        decrementRateLimit(clientHash, DAILY_WINDOW_MINUTES, dailyStart),
      );
      await db.batch(statements as [SqliteStatement, ...SqliteStatement[]]);
    }

    // Concurrent request with the same idempotency key won the insert race:
    // release the slots this request consumed and resolve against the winner.
    if (!insertedId && input.idempotencyKey) {
      await refund();
      const existing = await findByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        if (matchesStoredPayload(existing, input)) {
          trackEvent({ blobs: ["contact", "deduplicated"] });
          return Response.json({ ok: true, deduplicated: true }, { status: 201 });
        }
        trackEvent({ blobs: ["contact", "idempotency_conflict"] });
        return Response.json({ ok: false, error: "idempotency_conflict" }, { status: 409 });
      }
      return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
    }

    if (shortCount > SHORT_WINDOW_LIMIT || dailyCount > DAILY_WINDOW_LIMIT) {
      await refund(insertedId);
      trackEvent({ blobs: ["contact", "rate_limited"] });
      return Response.json(
        { ok: false, error: "rate_limited" },
        { status: 429, headers: { "Retry-After": "900" } },
      );
    }

    trackEvent({
      blobs: ["contact", "submitted"],
      doubles: [spamScore],
      indexes: [clientHash],
    });

    // Register the notification only after the D1 batch commits. Telegram only
    // receives metadata; the sender's details stay in the D1 admin inbox.
    after(() =>
      sendContactNotification({
        ...(insertedId ? { messageId: insertedId } : {}),
        locale: input.locale,
        projectSlug,
        spamScore,
        receivedAt: now,
      }),
    );
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    log.error("contact: failed to process message", { error });
    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
  }
}
