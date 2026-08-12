/**
 * Next.js runs instrumentation in both the Node.js and the Edge runtime. The
 * Node.js implementation imports node: builtins, so it lives in
 * src/server/request-observability.ts and is loaded only when this module runs
 * in the Node.js runtime; the Edge runtime build stays free of Node.js APIs.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { installRequestObservability } = await import("@/server/request-observability");
  installRequestObservability();
}
