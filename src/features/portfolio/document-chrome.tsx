"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import type { Locale } from "@/lib/locales";

type Chrome = { locale: Locale; isAdmin: boolean };

const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function chromeForPath(pathname: string, fallback: Chrome): Chrome {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return { locale: "en", isAdmin: true };
  }
  if (pathname === "/en" || pathname.startsWith("/en/")) return { locale: "en", isAdmin: false };
  if (pathname === "/vi" || pathname.startsWith("/vi/")) return { locale: "vi", isAdmin: false };
  return { ...fallback, isAdmin: false };
}

/**
 * Keeps document-level chrome (`lang` and the skip link) in sync with client
 * navigation. The root layout survives App Router navigation, so a locale
 * switch would otherwise leave the old language and Vietnamese skip link in
 * place until a full reload.
 *
 * The server fallback is stable for the first render; the pathname is read in
 * an effect to avoid the hydration mismatch the Next.js docs warn about when a
 * proxy is present.
 */
export function DocumentChrome({ locale, isAdmin }: { locale: Locale; isAdmin: boolean }) {
  const pathname = usePathname();
  const [chrome, setChrome] = useState<Chrome>({ locale, isAdmin });

  useSafeLayoutEffect(() => {
    const next = chromeForPath(pathname, { locale, isAdmin });
    setChrome(next);
    document.documentElement.lang = next.isAdmin ? "en" : next.locale;
  }, [pathname, locale, isAdmin]);

  return (
    <a className="skip-link" href="#main-content">
      {chrome.locale === "vi" ? "Bỏ qua đến nội dung" : "Skip to content"}
    </a>
  );
}
