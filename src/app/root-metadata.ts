import type { Metadata, Viewport } from "next";

export const baseMetadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  // Authored seoTitle values already carry the brand ("Nian — ..."), so a
  // "%s · Nian" template here would double every title.
  title: "Nian — Editorial Dossier & Paper Index",
  description:
    "Bilingual portfolio of Nguyễn Võ Quốc Dương (Nian): interface design, full-stack web development, and self-hosted systems.",
  applicationName: "Nian Portfolio",
  authors: [{ name: "Nguyễn Võ Quốc Dương" }],
  creator: "Nguyễn Võ Quốc Dương",
  formatDetection: { email: false, telephone: false },
};

export const baseViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f1ece3",
  colorScheme: "light",
};
