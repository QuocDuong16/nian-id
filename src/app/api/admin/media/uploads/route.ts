import { fileTypeFromBuffer } from "file-type";
import { count, eq, ne, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import { mediaAssets } from "@/db/schema";
import { trackEvent } from "@/server/analytics";
import { db } from "@/server/db/client";
import { env } from "@/server/env";
import { log } from "@/server/log";
import {
  inspectMediaObject,
  publicMediaUrl,
  putMediaObject,
  removeMediaObject,
} from "@/server/services/storage";

const allowed = new Map([
  ["image/jpeg", 12_000_000],
  ["image/png", 12_000_000],
  ["image/webp", 12_000_000],
  ["image/avif", 12_000_000],
  ["image/gif", 12_000_000],
  ["audio/mpeg", 35_000_000],
  ["audio/mp4", 35_000_000],
  ["audio/ogg", 35_000_000],
  ["audio/wav", 35_000_000],
]);
const createSchema = z.object({
  originalName: z.string().min(1).max(180),
  mimeType: z.string(),
  byteSize: z.number().int().positive(),
});
const completeSchema = z.object({ assetId: z.uuid() });

function isCompatible(declared: string, detected: string) {
  if (declared === detected) return true;
  return (
    (declared === "audio/mp4" && detected === "video/mp4") ||
    (declared === "audio/wav" && detected === "audio/x-wav")
  );
}

function safeExtension(originalName: string) {
  const base = originalName.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot < 0) return "";
  return base
    .slice(dot)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, "")
    .slice(0, 10);
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: "Invalid upload metadata" }, { status: 400 });
  const max = allowed.get(parsed.data.mimeType);
  if (!max || parsed.data.byteSize > max)
    return NextResponse.json({ error: "Unsupported type or file too large" }, { status: 413 });
  const config = env();
  const [usage] = await db
    .select({
      assets: count(),
      bytes: sql<number>`coalesce(sum(${mediaAssets.byteSize}), 0)`,
    })
    .from(mediaAssets)
    .where(ne(mediaAssets.status, "deleted"));
  const usedBytes = Number(usage?.bytes ?? 0);
  if (
    (usage?.assets ?? 0) >= config.MEDIA_ASSET_LIMIT ||
    usedBytes + parsed.data.byteSize > config.MEDIA_STORAGE_QUOTA_BYTES
  ) {
    return NextResponse.json(
      { error: "Media storage quota reached. Delete unused assets before uploading more." },
      { status: 403 },
    );
  }
  const extension = safeExtension(parsed.data.originalName);
  const objectKey = `public/${new Date().getUTCFullYear()}/${crypto.randomUUID()}${extension}`;
  const [asset] = await db
    .insert(mediaAssets)
    .values({
      objectKey,
      bucket: config.MEDIA_BUCKET_NAME,
      originalName: parsed.data.originalName,
      mimeType: parsed.data.mimeType,
      byteSize: parsed.data.byteSize,
    })
    .returning({ id: mediaAssets.id });
  if (!asset) return NextResponse.json({ error: "Could not reserve media" }, { status: 500 });
  return NextResponse.json({
    assetId: asset.id,
    uploadUrl: `/api/admin/media/uploads?assetId=${asset.id}`,
    headers: { "content-type": parsed.data.mimeType },
  });
}

/**
 * Streams the reserved file into the R2 media bucket. The client sends the
 * same XHR PUT it used for presigned S3 uploads, keeping progress reporting.
 */
export async function PUT(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const assetId = new URL(request.url).searchParams.get("assetId");
  const parsedId = z.uuid().safeParse(assetId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  }
  const [asset] = await db
    .select()
    .from(mediaAssets)
    .where(eq(mediaAssets.id, parsedId.data))
    .limit(1);
  if (!asset || asset.status !== "pending") {
    return NextResponse.json({ error: "Asset not pending" }, { status: 409 });
  }
  const max = allowed.get(asset.mimeType);
  if (!max) {
    return NextResponse.json({ error: "Unsupported type or file too large" }, { status: 413 });
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > max) {
    return NextResponse.json({ error: "Unsupported type or file too large" }, { status: 413 });
  }
  try {
    const body = request.body ?? (await request.arrayBuffer());
    await putMediaObject(asset.objectKey, body as unknown as ReadableStream, asset.mimeType);
    return NextResponse.json({ ok: true });
  } catch (error) {
    log.error("media upload: could not write object to R2", {
      error,
      asset_id: asset.id,
    });
    return NextResponse.json(
      { error: "Object storage is temporarily unavailable." },
      { status: 503 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = completeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  const [asset] = await db
    .select()
    .from(mediaAssets)
    .where(eq(mediaAssets.id, parsed.data.assetId))
    .limit(1);
  if (!asset || asset.status !== "pending")
    return NextResponse.json({ error: "Asset not pending" }, { status: 409 });
  try {
    const actual = await inspectMediaObject(asset.objectKey);
    const detected = actual.bytes ? await fileTypeFromBuffer(actual.bytes) : undefined;
    if (
      actual.byteSize !== asset.byteSize ||
      !detected ||
      !isCompatible(asset.mimeType, detected.mime)
    ) {
      await removeMediaObject(asset.objectKey);
      await db
        .update(mediaAssets)
        .set({ status: "deleted", updatedAt: new Date() })
        .where(eq(mediaAssets.id, asset.id));
      return NextResponse.json(
        { error: "Uploaded bytes did not match the reservation" },
        { status: 422 },
      );
    }
    await db
      .update(mediaAssets)
      .set({
        status: "ready",
        mimeType: detected.mime,
        publicUrl: publicMediaUrl(asset.objectKey),
        updatedAt: new Date(),
      })
      .where(eq(mediaAssets.id, asset.id));
    trackEvent({
      blobs: ["media", "ready", detected.mime],
      doubles: [asset.byteSize],
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    log.error("media upload: could not verify uploaded object", {
      error,
      asset_id: asset.id,
    });
    return NextResponse.json({ error: "Could not verify upload" }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = completeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid asset" }, { status: 400 });
  const [asset] = await db
    .select({ id: mediaAssets.id, objectKey: mediaAssets.objectKey, status: mediaAssets.status })
    .from(mediaAssets)
    .where(eq(mediaAssets.id, parsed.data.assetId))
    .limit(1);
  if (!asset) return NextResponse.json({ ok: true });
  if (asset.status !== "pending") {
    return NextResponse.json({ error: "Only pending uploads can be discarded" }, { status: 409 });
  }
  await removeMediaObject(asset.objectKey).catch((error) =>
    log.warn("media upload: could not remove orphaned object", {
      error,
      asset_id: asset.id,
    }),
  );
  await db
    .update(mediaAssets)
    .set({ status: "deleted", publicUrl: null, updatedAt: new Date() })
    .where(eq(mediaAssets.id, asset.id));
  return NextResponse.json({ ok: true });
}
