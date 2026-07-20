import { env } from "@/server/env";

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (value) => value.toString(16).padStart(2, "0")).join(
    "",
  );
}

async function signature(timestamp: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env().CONTACT_HASH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(timestamp)));
}

export async function createContactToken() {
  const timestamp = String(Date.now());
  return `${timestamp}.${await signature(timestamp)}`;
}

export async function verifyContactToken(token: string) {
  const [timestamp, provided, extra] = token.split(".");
  if (!timestamp || !provided || extra) return null;
  const issuedAt = Number(timestamp);
  if (!Number.isFinite(issuedAt)) return null;
  const age = Date.now() - issuedAt;
  if (age < 0 || age > 2 * 60 * 60 * 1000) return null;
  const expected = await signature(timestamp);
  if (provided.length !== expected.length) return null;
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= expected.charCodeAt(index) ^ provided.charCodeAt(index);
  }
  return mismatch === 0 ? issuedAt : null;
}

export async function hashClient(value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(env().CONTACT_HASH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
