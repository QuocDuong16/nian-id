import { randomUUID } from "node:crypto";
import http from "node:http";
import { log } from "@/server/log";

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // Emit a JSON access log for every request the Next.js server handles and
  // assign a request id that route handlers can read via the x-request-id header.
  type ServerEmit = (event: string | symbol, ...args: unknown[]) => boolean;
  const originalEmit = http.Server.prototype.emit as ServerEmit;
  http.Server.prototype.emit = function (
    this: http.Server,
    event: string | symbol,
    ...args: unknown[]
  ) {
    if (event === "request" && args.length >= 2) {
      const request = args[0] as http.IncomingMessage;
      const response = args[1] as http.ServerResponse;
      const requestId = randomUUID();
      request.headers["x-request-id"] = requestId;
      response.setHeader("x-request-id", requestId);
      const startedAt = performance.now();
      response.on("finish", () => {
        log.info("request completed", {
          request_id: requestId,
          method: request.method ?? "GET",
          path: pathnameOnly(request.url),
          status: response.statusCode,
          duration_ms: Math.round(performance.now() - startedAt),
        });
      });
    }
    return originalEmit.call(this, event, ...args);
  } as typeof http.Server.prototype.emit;
}

function pathnameOnly(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url, "http://localhost").pathname;
  } catch {
    return url;
  }
}
