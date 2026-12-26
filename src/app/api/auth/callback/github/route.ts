import { NextResponse, type NextRequest } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
  exchangeGitHubCode,
  fetchGitHubUser,
  githubOAuthConfigured,
  sessionCookieOptions,
} from "@/auth";
import { adminGithubIds } from "@/server/env";

export const dynamic = "force-dynamic";

function loginRedirect(request: NextRequest, error: string) {
  return NextResponse.redirect(new URL(`/admin/login?error=${error}`, request.url));
}

export async function GET(request: NextRequest) {
  if (!githubOAuthConfigured()) return loginRedirect(request, "OAuthNotConfigured");

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!code || !state || !expectedState || state !== expectedState) {
    return loginRedirect(request, "OAuthFailed");
  }

  const accessToken = await exchangeGitHubCode(code);
  if (!accessToken) return loginRedirect(request, "OAuthFailed");
  const profile = await fetchGitHubUser(accessToken);
  if (!profile) return loginRedirect(request, "OAuthFailed");
  if (!adminGithubIds().has(profile.githubId)) return loginRedirect(request, "AccessDenied");

  const sessionToken = await createSessionToken(profile.githubId, profile.login);
  const response = NextResponse.redirect(new URL("/admin", request.url));
  response.cookies.set(SESSION_COOKIE, sessionToken, sessionCookieOptions(SESSION_MAX_AGE));
  response.cookies.delete(OAUTH_STATE_COOKIE);
  return response;
}
