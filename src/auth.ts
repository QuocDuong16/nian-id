import { cookies } from "next/headers";
import { adminGithubIds, env } from "@/server/env";

/**
 * Minimal GitHub OAuth + signed-cookie session used by the /admin CMS.
 * Replaces NextAuth so the app runs cleanly on vinext (which flags Auth.js as
 * relying on Next.js API route internals).
 */

export const SESSION_COOKIE = "nian_admin_session";
export const OAUTH_STATE_COOKIE = "nian_oauth_state";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

type SessionPayload = {
  githubId: string;
  login: string;
  exp: number;
};

export type AdminSession = {
  user: {
    githubId: string;
    login: string;
    name: string;
  };
};

function base64UrlEncode(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function base64UrlDecode(value: string) {
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function encoder() {
  return new TextEncoder();
}

async function hmacKey() {
  return crypto.subtle.importKey(
    "raw",
    encoder().encode(env().AUTH_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

async function sign(value: string) {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(), encoder().encode(value));
  return base64UrlEncode(new Uint8Array(signature));
}

async function verifySignature(value: string, provided: string) {
  const expected = base64UrlDecode(await sign(value));
  const actual = base64UrlDecode(provided);
  if (expected.length !== actual.length || expected.length === 0) return false;
  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= (expected[index] ?? 0) ^ (actual[index] ?? 0);
  }
  return mismatch === 0;
}

function parseSessionPayload(raw: string): SessionPayload | null {
  try {
    const value = JSON.parse(raw) as Partial<SessionPayload>;
    if (
      typeof value.githubId !== "string" ||
      typeof value.login !== "string" ||
      typeof value.exp !== "number"
    ) {
      return null;
    }
    return { githubId: value.githubId, login: value.login, exp: value.exp };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: new URL(env().APP_URL).protocol === "https:",
    path: "/",
    maxAge,
  };
}

export function createOAuthState() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export async function createSessionToken(githubId: string, login: string) {
  const payload: SessionPayload = {
    githubId,
    login,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const encoded = base64UrlEncode(encoder().encode(JSON.stringify(payload)));
  return `${encoded}.${await sign(encoded)}`;
}

export async function verifySessionToken(token: string) {
  const [encoded, signature, extra] = token.split(".");
  if (!encoded || !signature || extra) return null;
  if (!(await verifySignature(encoded, signature))) return null;
  let raw: string;
  try {
    raw = new TextDecoder().decode(base64UrlDecode(encoded));
  } catch {
    return null;
  }
  const payload = parseSessionPayload(raw);
  if (!payload || payload.exp <= Date.now()) return null;
  return payload;
}

export async function getSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;
  return {
    user: {
      githubId: payload.githubId,
      login: payload.login,
      name: payload.login ? `@${payload.login}` : "GitHub admin",
    },
  };
}

export async function auth() {
  return getSession();
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session?.user.githubId || !adminGithubIds().has(session.user.githubId)) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;

export function githubOAuthConfigured() {
  const config = env();
  return Boolean(config.AUTH_GITHUB_ID && config.AUTH_GITHUB_SECRET);
}

export function githubRedirectUri() {
  // Matches the callback path registered by the previous NextAuth setup
  // (/api/auth/callback/github); /api/auth/github/callback stays as an alias.
  return `${new URL(env().APP_URL).origin}/api/auth/callback/github`;
}

export async function exchangeGitHubCode(code: string) {
  const config = env();
  if (!config.AUTH_GITHUB_ID || !config.AUTH_GITHUB_SECRET) return null;
  const response = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: config.AUTH_GITHUB_ID,
      client_secret: config.AUTH_GITHUB_SECRET,
      code,
      redirect_uri: githubRedirectUri(),
    }),
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { access_token?: string };
  return data.access_token ?? null;
}

export async function fetchGitHubUser(accessToken: string) {
  const response = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "nian-id",
    },
  });
  if (!response.ok) return null;
  const data = (await response.json()) as { id?: number; login?: string };
  if (typeof data.id !== "number") return null;
  return { githubId: String(data.id), login: typeof data.login === "string" ? data.login : "" };
}
