import { NextResponse, type NextRequest } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  createOAuthState,
  githubOAuthConfigured,
  githubRedirectUri,
  sessionCookieOptions,
} from "@/auth";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  if (!githubOAuthConfigured()) {
    return NextResponse.redirect(new URL("/admin/login?error=OAuthNotConfigured", request.url));
  }
  const config = env();
  const state = createOAuthState();
  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", config.AUTH_GITHUB_ID ?? "");
  authorizeUrl.searchParams.set("redirect_uri", githubRedirectUri());
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    ...sessionCookieOptions(600),
    maxAge: 600,
  });
  return response;
}
