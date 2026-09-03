import { defaultLocale, locales, type Locale } from "./locales";

/**
 * Cookie that stores the locale a visitor picked manually. The proxy uses it to
 * skip geo/Accept-Language detection on later visits, and the locale switch
 * writes it alongside a localStorage mirror for client-side reads.
 */
export const MANUAL_LOCALE_COOKIE = "nian-locale";
export const MANUAL_LOCALE_STORAGE_KEY = "nian-locale";

/** Parses an Accept-Language header into the supported locale to serve. */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return defaultLocale;
  const candidates = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const qualityParam = params.find((param) => param.trim().startsWith("q="));
      const quality = qualityParam ? Number.parseFloat(qualityParam.split("=")[1] ?? "") : 1;
      return {
        tag: (tag ?? "").trim().toLowerCase(),
        quality: Number.isFinite(quality) ? quality : 0,
      };
    })
    .filter((candidate) => candidate.tag.length > 0)
    .toSorted((a, b) => b.quality - a.quality);

  for (const { tag } of candidates) {
    const base = tag.split("-")[0];
    const match = locales.find((locale) => locale === base);
    if (match) return match;
  }
  // International visitors default to English; the Vietnamese variant only wins
  // when something in the header actually asks for it.
  return "en";
}

/** Persists a manual locale choice for future visits (first-entry detection only). */
export function rememberManualLocale(locale: Locale) {
  try {
    window.localStorage.setItem(MANUAL_LOCALE_STORAGE_KEY, locale);
  } catch {
    // localStorage can be unavailable (private mode); the cookie still works.
  }
  document.cookie = `${MANUAL_LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}
