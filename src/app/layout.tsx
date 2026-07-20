import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Script from "next/script";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { env } from "@/server/env";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Nian — Creative Developer", template: "%s · Nian" },
  description: "A spatial portfolio of digital products, systems and experiences.",
  applicationName: "Nian Portfolio",
  authors: [{ name: "Nian" }],
  creator: "Nian",
  formatDetection: { email: false, telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#040507",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const requestHeaders = await headers();
  const locale = requestHeaders.get("x-portfolio-locale") === "en" ? "en" : "vi";
  const umamiScript = env().UMAMI_SCRIPT_URL;
  const umamiWebsiteId = env().UMAMI_WEBSITE_ID;

  return (
    <html className={beVietnamPro.variable} lang={locale} data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main-content">
          {locale === "vi" ? "Bỏ qua đến nội dung" : "Skip to content"}
        </a>
        {children}
        {umamiScript && umamiWebsiteId ? (
          <Script src={umamiScript} data-website-id={umamiWebsiteId} strategy="afterInteractive" />
        ) : null}
      </body>
    </html>
  );
}
