import { NextResponse, type NextRequest } from "next/server";

const CANONICAL_ORIGIN = "https://niand.id.vn";

export function proxy(request: NextRequest) {
  const host = (request.headers.get("host") ?? "").split(":")[0]?.toLowerCase();
  const { pathname, search } = request.nextUrl;

  // Canonical hosts: everything points at https://niand.id.vn. Media lives
  // under /media/* on the canonical origin (served from the R2 binding).
  if (host === "www.niand.id.vn") {
    return NextResponse.redirect(new URL(`${pathname}${search}`, CANONICAL_ORIGIN), 308);
  }
  if (host === "media.niand.id.vn") {
    const target = pathname === "/" ? "/media" : `/media${pathname}`;
    return NextResponse.redirect(new URL(`${target}${search}`, CANONICAL_ORIGIN), 308);
  }

  // Vietnamese is the fixed default edition; /en is linked explicitly, so the
  // root and un-prefixed privacy path redirect permanently for SEO.
  if (pathname === "/") {
    return NextResponse.redirect(new URL(`/vi${search}`, request.url), 308);
  }
  if (pathname === "/privacy" || pathname === "/privacy/") {
    return NextResponse.redirect(new URL(`/vi/privacy${search}`, request.url), 308);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
