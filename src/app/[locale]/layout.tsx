import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { baseMetadata, baseViewport } from "@/app/root-metadata";
import { DocumentChrome } from "@/features/portfolio/document-chrome";
import { EditorialShell } from "@/features/portfolio/editorial-shell";
import { fontVariables } from "@/lib/fonts";
import { isLocale } from "@/lib/locales";
import { env } from "@/server/env";
import { getPortfolio } from "@/server/repositories/portfolio";
import "../globals.css";

export const revalidate = 3600;
export const metadata: Metadata = baseMetadata;
export const viewport: Viewport = baseViewport;

export function generateStaticParams() {
  return [{ locale: "vi" }, { locale: "en" }];
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const payload = await getPortfolio(locale);
  const umamiScript = env().UMAMI_SCRIPT_URL;
  const umamiRecorder = env().UMAMI_RECORDER_URL;
  const umamiWebsiteId = env().UMAMI_WEBSITE_ID;

  return (
    <html className={fontVariables} lang={locale} data-scroll-behavior="smooth">
      <body>
        <DocumentChrome locale={locale} isAdmin={false} />
        <EditorialShell payload={payload} turnstileSiteKey={env().TURNSTILE_SITE_KEY}>
          {children}
        </EditorialShell>
        {umamiScript && umamiWebsiteId ? (
          <>
            <Script
              src={umamiScript}
              data-website-id={umamiWebsiteId}
              strategy="afterInteractive"
            />
            {umamiRecorder ? (
              <Script
                src={umamiRecorder}
                data-website-id={umamiWebsiteId}
                strategy="afterInteractive"
              />
            ) : null}
          </>
        ) : null}
      </body>
    </html>
  );
}
