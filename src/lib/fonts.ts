import { Be_Vietnam_Pro, Newsreader } from "next/font/google";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-sans",
});

const newsreader = Newsreader({
  subsets: ["latin", "vietnamese"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display",
  axes: ["opsz"],
  // Serif display faces swap in after the critical sans body arrives;
  // preloading both styles across two subsets added four extra files.
  preload: false,
});

export const fontVariables = `${beVietnamPro.variable} ${newsreader.variable}`;
