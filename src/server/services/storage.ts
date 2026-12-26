import { mediaBucket } from "@/server/cloudflare";
import { env } from "@/server/env";

/**
 * Media lives in an R2 bucket exposed through the native Workers binding.
 * Uploads stream through a Worker route (same-origin, session-authenticated);
 * there are no S3 credentials or CORS rules to configure.
 */
export async function putMediaObject(
  objectKey: string,
  body: ReadableStream | ArrayBuffer,
  contentType: string,
) {
  await mediaBucket().put(objectKey, body as unknown as ArrayBuffer, {
    httpMetadata: {
      contentType,
      // Object keys are immutable UUIDs: let Cloudflare's edge cache serve
      // media so R2 Class B reads stay near zero on repeat traffic.
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
}

export async function inspectMediaObject(objectKey: string) {
  const bucket = mediaBucket();
  const [head, sample] = await Promise.all([
    bucket.head(objectKey),
    bucket.get(objectKey, { range: { offset: 0, length: 8192 } }),
  ]);
  return {
    byteSize: head?.size ?? 0,
    contentType: head?.httpMetadata?.contentType ?? "",
    bytes: sample ? new Uint8Array(await sample.arrayBuffer()) : undefined,
  };
}

export async function removeMediaObject(objectKey: string) {
  await mediaBucket().delete(objectKey);
}

export function publicMediaUrl(objectKey: string) {
  const normalized = objectKey.replace(/^\/+/, "");
  return `${env().MEDIA_PUBLIC_BASE_URL.replace(/\/$/, "")}/${normalized}`;
}
