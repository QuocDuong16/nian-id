"use client";

import Link from "next/link";
import { rememberManualLocale } from "@/lib/detect-locale";
import type { Locale } from "@/lib/locales";

/**
 * Locale switch that records the visitor's manual choice (cookie + localStorage)
 * so first-entry auto detection never overrides it afterwards.
 */
export function LocaleSwitchLink({
  locale,
  href,
  className,
}: {
  locale: Locale;
  href: string;
  className?: string;
}) {
  const next = locale === "vi" ? "en" : "vi";
  return (
    <Link
      className={className}
      href={href}
      hrefLang={next}
      onClick={() => rememberManualLocale(next)}
    >
      {next.toUpperCase()}
    </Link>
  );
}
