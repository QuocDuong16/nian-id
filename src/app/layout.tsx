import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Newsreader } from "next/font/google";
import Script from "next/script";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { DocumentChrome } from "@/features/portfolio/document-chrome";
import { env } from "@/server/env";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display",
  axes: ["opsz"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  // Authored seoTitle values already carry the brand ("Vọng — Nian"), so a
  // "%s · Nian" template here doubled every title into "Vọng — Nian · Nian".
  title: "Nian — Editorial Dossier & Paper Index",
  description: "An editorial portfolio of digital products, systems, and creative code.",
  applicationName: "Nian Portfolio",
  authors: [{ name: "Nian" }],
  creator: "Nian",
  formatDetection: { email: false, telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f1ece3",
  colorScheme: "light",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-portfolio-locale") === "en" ? "en" : "vi";
  const isAdmin = requestHeaders.get("x-portfolio-admin") === "1";
  const umamiScript = env().UMAMI_SCRIPT_URL;
  const umamiRecorder = env().UMAMI_RECORDER_URL;
  const umamiWebsiteId = env().UMAMI_WEBSITE_ID;

  return (
    <html
      className={`${beVietnamPro.variable} ${newsreader.variable}`}
      lang={isAdmin ? "en" : locale}
      data-scroll-behavior="smooth"
    >
      <body>
        <DocumentChrome locale={locale} isAdmin={isAdmin} />
        {children}
        {umamiScript && umamiWebsiteId ? (
          <>
            <Script
              src={umamiScript}
              data-website-id={umamiWebsiteId}
              strategy="afterInteractive"
            />
            {/* recorder.js powers replays/heatmaps; never load it on /admin so
                admin screens (contact messages etc.) are not recorded. */}
            {!isAdmin && umamiRecorder ? (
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
