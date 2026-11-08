import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortfolioExperience } from "@/features/portfolio/portfolio-experience";
import { StaticSky } from "@/features/portfolio/static-sky";
import { isLocale } from "@/lib/locales";
import { getPortfolio } from "@/server/repositories/portfolio";
import { createContactToken } from "@/server/services/contact-token";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { profile } = await getPortfolio(locale);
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
      locale: locale === "vi" ? "vi_VN" : "en_US",
      alternateLocale: locale === "vi" ? ["en_US"] : ["vi_VN"],
    },
  };
}

export default async function PortfolioPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const [payload, contactToken] = await Promise.all([getPortfolio(locale), createContactToken()]);
  // One reference epoch shared by the static plate (server) and the scene
  // (client) so hydration and the first sky frame agree. This is a server
  // component: the value is computed once per request and serialized into the
  // RSC payload, so the purity rule's render-time concern does not apply.
  // eslint-disable-next-line react-hooks/purity
  const renderedAt = Date.now();
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: payload.profile.displayName,
    jobTitle: payload.profile.professionalTitle,
    email: payload.profile.email,
    url: `${process.env.APP_URL ?? "http://localhost:3000"}/${locale}`,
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
      <PortfolioExperience
        payload={payload}
        contactToken={contactToken}
        renderedAt={renderedAt}
        staticSky={
          <StaticSky
            locale={payload.locale}
            projects={payload.projects}
            samples={payload.ephemeris.samples}
            renderedAt={renderedAt}
          />
        }
      />
    </>
  );
}
