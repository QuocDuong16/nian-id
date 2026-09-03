import { NextResponse, type NextRequest } from "next/server";
import { localeFromAcceptLanguage, MANUAL_LOCALE_COOKIE } from "@/lib/detect-locale";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") {
    // Auto-detect only until the visitor picks a locale manually; the cookie is
    // written by the locale switch (mirrored in localStorage on the client).
    const manual = request.cookies.get(MANUAL_LOCALE_COOKIE)?.value;
    const locale =
      manual === "vi" || manual === "en"
        ? manual
        : localeFromAcceptLanguage(request.headers.get("accept-language"));
    return NextResponse.redirect(new URL(`/${locale}`, request.url));
  }

  const locale = request.nextUrl.pathname.split("/")[1];
  const headers = new Headers(request.headers);
  headers.set("x-portfolio-locale", locale === "en" ? "en" : "vi");
  if (request.nextUrl.pathname.startsWith("/admin")) {
    headers.set("x-portfolio-admin", "1");
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
