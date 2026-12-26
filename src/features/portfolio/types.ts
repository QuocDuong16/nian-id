import type { BodyKey, ProceduralTrackRecipe } from "@/db/schema";
import type { ProjectGroup } from "@/features/portfolio/editorial-meta";
import type { Locale } from "@/lib/locales";

export type PublicProfile = {
  displayName: string;
  professionalTitle: string;
  email: string;
  location: string;
  timezone: string;
  acceptingWork: boolean;
  availabilityLabel: string;
  heroEyebrow: string;
  heroTitle: string;
  heroAccent: string;
  heroIntro: string;
  seoTitle: string;
  seoDescription: string;
};

export type PublicAbout = {
  eyebrow: string;
  heading: string;
  lead: string;
  bodyMarkdown: string;
  quote: string;
  stats: Array<{ value: string; label: string }>;
};

export type PublicProject = {
  id: string;
  slug: string;
  bodyKey: BodyKey | null;
  index: string;
  plateLabel: string;
  markColor: string;
  group: ProjectGroup;
  year: string;
  title: string;
  shortSummary: string;
  category: string;
  description: string;
  highlight: string;
  role: string;
  focus: string;
  statusLabel: string;
  orbitLabel: string;
  liveUrl: string | null;
  repositoryUrl: string | null;
  seoTitle: string;
  seoDescription: string;
  heroImageUrl: string | null;
  heroCaption: string | null;
  tags: string[];
  capabilitySlugs: string[];
  sections: Array<{
    id: string;
    kind: "text" | "media" | "gallery" | "quote" | "metrics" | "link";
    heading: string;
    bodyMarkdown: string;
    caption: string;
    mediaUrl: string | null;
    mediaWidth: number | null;
    mediaHeight: number | null;
  }>;
};

export type PublishedProjectIndexItem = {
  id: string;
  slug: string;
  title: string;
  bodyKey: BodyKey | null;
  markColor: string;
};

export type PublicTrack = {
  id: string;
  title: string;
  artist: string;
  sourceType: "procedural" | "media";
  durationSeconds: number;
  hue: number;
  recipe: ProceduralTrackRecipe | null;
  mediaUrl: string | null;
};

export type PublicSocialLink = {
  id: string;
  label: string;
  url: string;
  platform: string;
};

export type PortfolioExperiencePayload = {
  locale: Locale;
  generatedAt: string;
  profile: PublicProfile;
  about: PublicAbout;
  capabilities: string[];
  projects: PublicProject[];
  tracks: PublicTrack[];
  socialLinks: PublicSocialLink[];
};
