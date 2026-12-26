type OgImageInput = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  locale: "vi" | "en";
  accent?: string;
};

/** Returns a same-origin dynamic OG image URL rendered by /api/og. */
export function ogImageUrl({ title, subtitle, eyebrow, locale, accent }: OgImageInput) {
  const params = new URLSearchParams({ title, locale });
  if (subtitle) params.set("subtitle", subtitle);
  if (eyebrow) params.set("eyebrow", eyebrow);
  if (accent) params.set("accent", accent.replace(/^#/, ""));
  return `/api/og?${params.toString()}`;
}
