import { mediaBucket } from "@/server/cloudflare";

export const dynamic = "force-dynamic";

const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

type MediaParams = { params: Promise<{ path: string[] }> };

function objectKey(segments: string[]) {
  if (!segments.length || segments.length > 12) return null;
  if (segments[0] !== "public") return null;
  for (const segment of segments) {
    if (!/^[A-Za-z0-9._-]+$/.test(segment) || segment.startsWith(".")) return null;
  }
  return segments.join("/");
}

function parseRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match) return "invalid" as const;
  const startRaw = match[1] ?? "";
  const endRaw = match[2] ?? "";
  if (!startRaw && !endRaw) return "invalid" as const;
  let start: number;
  let end: number;
  if (!startRaw) {
    const suffix = Number(endRaw);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return "invalid" as const;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw ? Number(endRaw) : size - 1;
  }
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    start >= size ||
    end < start
  ) {
    return "invalid" as const;
  }
  return { start, end: Math.min(end, size - 1) };
}

function mediaHeaders(object: {
  httpMetadata?: { contentType?: string };
  httpEtag: string;
  size: number;
}) {
  return {
    "Content-Type": object.httpMetadata?.contentType ?? "application/octet-stream",
    "Cache-Control": IMMUTABLE_CACHE,
    // Vinext marks dynamic responses no-store; override the provider header so
    // Cloudflare's edge caches media responses and rarely touches R2.
    "Cloudflare-CDN-Cache-Control": IMMUTABLE_CACHE,
    ETag: object.httpEtag,
    "Accept-Ranges": "bytes",
  } satisfies Record<string, string>;
}

export async function GET(request: Request, { params }: MediaParams) {
  const key = objectKey((await params).path);
  if (!key) return new Response("Not found", { status: 404 });
  const bucket = mediaBucket();
  const ifNoneMatch = request.headers.get("if-none-match");
  const rangeHeader = request.headers.get("range");

  if (rangeHeader || ifNoneMatch) {
    const head = await bucket.head(key);
    if (!head) return new Response("Not found", { status: 404 });
    const headers = mediaHeaders(head);
    if (ifNoneMatch && ifNoneMatch === head.httpEtag) {
      return new Response(null, { status: 304, headers });
    }
    if (rangeHeader) {
      const range = parseRange(rangeHeader, head.size);
      if (range === "invalid") {
        return new Response("Range Not Satisfiable", {
          status: 416,
          headers: { "Content-Range": `bytes */${head.size}`, "Cache-Control": "no-store" },
        });
      }
      const length = range.end - range.start + 1;
      const object = await bucket.get(key, { range: { offset: range.start, length } });
      if (!object) return new Response("Not found", { status: 404 });
      return new Response(object.body as unknown as BodyInit, {
        status: 206,
        headers: {
          ...headers,
          "Content-Length": String(length),
          "Content-Range": `bytes ${range.start}-${range.end}/${head.size}`,
        },
      });
    }
  }

  const object = await bucket.get(key);
  if (!object) return new Response("Not found", { status: 404 });
  return new Response(object.body as unknown as BodyInit, {
    headers: { ...mediaHeaders(object), "Content-Length": String(object.size) },
  });
}

export async function HEAD(request: Request, { params }: MediaParams) {
  const key = objectKey((await params).path);
  if (!key) return new Response(null, { status: 404 });
  const head = await mediaBucket().head(key);
  if (!head) return new Response(null, { status: 404 });
  const headers = mediaHeaders(head);
  if (request.headers.get("if-none-match") === head.httpEtag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(null, { headers: { ...headers, "Content-Length": String(head.size) } });
}
