/**
 * Wall-clock epoch for the current request.
 *
 * The public pages are dynamic server components: they run once per request,
 * not on a client re-render, and the value they read is serialized into the RSC
 * payload so the static plate and the client sky start from the same frame.
 * Keeping the clock read in the server layer also leaves React components free
 * of impure calls during render.
 */
export function requestEpochMs(): number {
  return Date.now();
}
