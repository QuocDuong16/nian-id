import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { fileTypeFromBuffer } from "file-type";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import { mediaAssets } from "@/db/schema";
import { db } from "@/server/db/client";
import { env } from "@/server/env";
import { log, requestIdFrom } from "@/server/log";
import {
  inspectMediaObject,
  presignMediaUpload,
  publicMediaUrl,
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

function storageUnavailableMessage(error: unknown) {
  if (error instanceof Error && error.name === "SignatureDoesNotMatch") {
    return "Storage credentials do not match. Restart the app and storage with the same credential source.";
  }
  return "Object storage is temporarily unavailable. Please try again in a moment.";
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
  const extension = extname(parsed.data.originalName)
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, "")
    .slice(0, 10);
  const objectKey = `public/${new Date().getUTCFullYear()}/${randomUUID()}${extension}`;
  const [asset] = await db
    .insert(mediaAssets)
    .values({
      objectKey,
      bucket: env().S3_BUCKET,
      originalName: parsed.data.originalName,
      mimeType: parsed.data.mimeType,
      byteSize: parsed.data.byteSize,
    })
    .returning({ id: mediaAssets.id });
  if (!asset) return NextResponse.json({ error: "Could not reserve media" }, { status: 500 });
  try {
    const uploadUrl = await presignMediaUpload(objectKey, parsed.data.mimeType);
    return NextResponse.json({
      assetId: asset.id,
      uploadUrl,
      headers: { "content-type": parsed.data.mimeType },
    });
  } catch (error) {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, asset.id));
    log.error("media upload: could not prepare object storage", {
      error,
      request_id: requestIdFrom(request.headers),
    });
    return NextResponse.json({ error: storageUnavailableMessage(error) }, { status: 503 });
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
    return NextResponse.json({ ok: true });
  } catch (error) {
    log.error("media upload: could not verify uploaded object", {
      error,
      asset_id: asset.id,
      request_id: requestIdFrom(request.headers),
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
