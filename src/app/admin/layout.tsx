import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { baseMetadata, baseViewport } from "@/app/root-metadata";
import { DocumentChrome } from "@/features/portfolio/document-chrome";
import { fontVariables } from "@/lib/fonts";
import "../globals.css";
import "./admin.css";

export const metadata: Metadata = {
  ...baseMetadata,
  title: "Portfolio CMS · Nian",
  description: "Private editorial CMS for niand.id.vn.",
};
export const viewport: Viewport = baseViewport;

export default function AdminRootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html className={fontVariables} lang="en" data-scroll-behavior="smooth">
      <body>
        <DocumentChrome locale="en" isAdmin />
        <div className="admin-root">{children}</div>
      </body>
    </html>
  );
}
