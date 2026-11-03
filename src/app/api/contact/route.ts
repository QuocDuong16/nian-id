import { after } from "next/server";
import { eq, sql } from "drizzle-orm";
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
  idempotencyKey: z.uuid().optional(),
});

type ContactInput = z.infer<typeof requestSchema>;

type StoredContact = {
  locale: string;
  name: string;
  email: string;
  message: string;
  projectId: string | null;
};

function matchesStoredPayload(stored: StoredContact, input: ContactInput) {
  return (
    stored.locale === input.locale &&
    stored.name === input.name &&
    stored.email === input.email &&
    stored.message === input.message &&
    stored.projectId === (input.projectId ?? null)
  );
}

type ContactTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

class IdempotencyInsertConflict extends Error {}

async function findByIdempotencyKey(tx: ContactTransaction | typeof db, key: string) {
  const rows = await tx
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

async function consumeRateLimit(
  tx: ContactTransaction,
  clientHash: string,
  now: Date,
  minutes: number,
  limit: number,
) {
  const start = windowStart(now, minutes);
  const result = await tx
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

    const { response, notification } = await db.transaction(async (tx) => {
      if (input.idempotencyKey) {
        // Serialize retries of the same message before rate-limit accounting.
        // The transaction-scoped lock is released on commit/rollback.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${input.idempotencyKey}, 0))`,
        );
        const existing = await findByIdempotencyKey(tx, input.idempotencyKey);
        if (existing) {
          return {
            response: matchesStoredPayload(existing, input)
              ? Response.json({ ok: true, deduplicated: true }, { status: 201 })
              : Response.json({ ok: false, error: "idempotency_conflict" }, { status: 409 }),
            notification: null,
          };
        }
      }

      const now = new Date();
      // A consistent lock order prevents deadlocks between different keys
      // that share an IP address (and therefore share both rate-limit rows).
      const shortWindow = await consumeRateLimit(tx, clientHash, now, 15, 5);
      const dailyWindow = await consumeRateLimit(tx, clientHash, now, 24 * 60, 20);
      if (!shortWindow || !dailyWindow) {
        return {
          response: Response.json(
            { ok: false, error: "rate_limited" },
            { status: 429, headers: { "Retry-After": "900" } },
          ),
          notification: null,
        };
      }

      const spamScore = (input.website ? 10 : 0) + (Date.now() - issuedAt < 3000 ? 5 : 0);
      let projectSlug: string | null = null;
      if (input.projectId) {
        const project = await tx
          .select({ id: projects.id, slug: projects.slug })
          .from(projects)
          .where(sql`${projects.id} = ${input.projectId}`)
          .limit(1);
        if (!project[0]) {
          return {
            response: Response.json({ ok: false, error: "invalid_project" }, { status: 400 }),
            notification: null,
          };
        }
        projectSlug = project[0].slug;
      }

      const receivedAt = new Date();
      const inserted = await tx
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
          ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
        })
        .onConflictDoNothing({ target: contactMessages.idempotencyKey })
        .returning({ id: contactMessages.id });

      if (inserted.length === 0) {
        // Defensive fallback if another writer bypasses the advisory-lock protocol.
        // Throwing rolls back rate-limit slots; the outer handler resolves the key.
        throw new IdempotencyInsertConflict();
      }

      return {
        response: Response.json({ ok: true }, { status: 201 }),
        notification: {
          name: input.name,
          email: input.email,
          message: input.message,
          locale: input.locale,
          projectSlug,
          spamScore,
          receivedAt,
        },
      };
    });

    // Register the notification only after the database transaction commits.
    if (notification) after(() => sendContactNotification(notification));
    return response;
  } catch (error) {
    if (error instanceof IdempotencyInsertConflict && input.idempotencyKey) {
      const existing = await findByIdempotencyKey(db, input.idempotencyKey);
      if (existing) {
        return matchesStoredPayload(existing, input)
          ? Response.json({ ok: true, deduplicated: true }, { status: 201 })
          : Response.json({ ok: false, error: "idempotency_conflict" }, { status: 409 });
      }
    }
    log.error("contact: failed to process message", {
      error,
      request_id: requestIdFrom(request.headers),
    });
    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
  }
}
