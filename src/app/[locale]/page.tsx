import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEFER_DISPLAY_FONT_SCRIPT } from "@/features/portfolio/defer-display-font";
import { PortfolioExperience } from "@/features/portfolio/portfolio-experience";
import { isLocale } from "@/lib/locales";
import { ogImageUrl } from "@/lib/seo";
import { env } from "@/server/env";
import { getPortfolio } from "@/server/repositories/portfolio";

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ locale: "vi" }, { locale: "en" }];
}

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { profile } = await getPortfolio(locale);
  const image = ogImageUrl({
    title: `${profile.heroTitle} ${profile.heroAccent}`,
    subtitle: `${profile.displayName} · ${profile.professionalTitle}`,
    eyebrow: locale === "vi" ? "HỒ SƠ BIÊN TẬP & MỤC LỤC DỰ ÁN" : "EDITORIAL DOSSIER & PAPER INDEX",
    locale,
    accent: "#ad5837",
  });
  return {
    title: profile.seoTitle,
    description: profile.seoDescription,
    alternates: {
      canonical: `/${locale}`,
      languages: { vi: "/vi", en: "/en", "x-default": "/vi" },
    },
    openGraph: {
      title: profile.seoTitle,
      description: profile.seoDescription,
      type: "website",
      url: `/${locale}`,
      siteName: "Nian",
      locale: locale === "vi" ? "vi_VN" : "en_US",
      alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
      images: [{ url: image, width: 1200, height: 630, alt: profile.seoTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: profile.seoTitle,
      description: profile.seoDescription,
      images: [image],
    },
  };
}

export default async function PortfolioPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const payload = await getPortfolio(locale);
  const origin = env().APP_URL;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: payload.profile.displayName,
    alternateName: "Nian",
    jobTitle: payload.profile.professionalTitle,
    email: payload.profile.email,
    url: `${origin}/${locale}`,
    address: { "@type": "PostalAddress", addressCountry: "VN" },
    knowsLanguage: ["vi", "en"],
    sameAs: payload.socialLinks
      .filter((item) => item.url.startsWith("http"))
      .map((item) => item.url),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
        }}
      />
      <PortfolioExperience payload={payload} />
      {/* The hero accent is the only serif italic on the site: without this the
          143 KiB italic face swaps in last and reflows the headline. */}
      <script dangerouslySetInnerHTML={{ __html: DEFER_DISPLAY_FONT_SCRIPT }} />
    </>
  );
}
