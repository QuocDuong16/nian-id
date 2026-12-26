import { env } from "@/server/env";

/**
 * Verifies a Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is
 * configured. Without the secret (local development, tests) the contact form
 * keeps relying on the signed form token, honeypot and spam scoring.
 */
export async function verifyTurnstile(token: string | undefined, remoteIp?: string) {
  const secret = env().TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const form = new FormData();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) form.set("remoteip", remoteIp);
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: form,
    });
    if (!response.ok) return false;
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
