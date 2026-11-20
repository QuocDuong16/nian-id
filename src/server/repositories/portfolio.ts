import { cache } from "react";
import { and, asc, desc, eq, gt, inArray, lt } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  capabilities,
  capabilityTranslations,
  ephemerisRuns,
  ephemerisSamples,
  mediaAssets,
  profileTranslations,
  profiles,
  projectCapabilities,
  projectPlanetMappings,
  projectSections,
  projectSectionTranslations,
  projects,
  projectTranslations,
  socialLinks,
  tracks,
} from "@/db/schema";
import type {
  PortfolioExperiencePayload,
  PublicEphemerisSample,
  PublicProject,
} from "@/features/portfolio/types";
import type { Locale } from "@/lib/locales";
import { db } from "@/server/db/client";
import { env } from "@/server/env";

async function projectTags(projectIds: string[], locale: Locale) {
  if (projectIds.length === 0) return new Map<string, string[]>();
  const rows = await db
    .select({ projectId: projectCapabilities.projectId, name: capabilityTranslations.name })
    .from(projectCapabilities)
    .innerJoin(capabilities, eq(capabilities.id, projectCapabilities.capabilityId))
    .innerJoin(
      capabilityTranslations,
      and(
        eq(capabilityTranslations.capabilityId, capabilities.id),
        eq(capabilityTranslations.locale, locale),
      ),
    )
    .where(
      and(inArray(projectCapabilities.projectId, projectIds), eq(capabilities.published, true)),
    )
    .orderBy(asc(capabilities.sortOrder));

  const result = new Map<string, string[]>();
  for (const row of rows)
    result.set(row.projectId, [...(result.get(row.projectId) ?? []), row.name]);
  return result;
}

async function projectSectionsFor(projectIds: string[], locale: Locale) {
  if (projectIds.length === 0) return new Map<string, PublicProject["sections"]>();
  const rows = await db
    .select({
      id: projectSections.id,
      projectId: projectSections.projectId,
      kind: projectSections.kind,
      heading: projectSectionTranslations.heading,
      bodyMarkdown: projectSectionTranslations.bodyMarkdown,
      caption: projectSectionTranslations.caption,
      mediaUrl: mediaAssets.publicUrl,
      mediaWidth: mediaAssets.width,
      mediaHeight: mediaAssets.height,
    })
    .from(projectSections)
    .innerJoin(
      projectSectionTranslations,
      and(
        eq(projectSectionTranslations.sectionId, projectSections.id),
        eq(projectSectionTranslations.locale, locale),
      ),
    )
    .leftJoin(mediaAssets, eq(mediaAssets.id, projectSections.mediaAssetId))
    .where(inArray(projectSections.projectId, projectIds))
    .orderBy(asc(projectSections.sortOrder));

  const result = new Map<string, PublicProject["sections"]>();
  for (const row of rows) {
    result.set(row.projectId, [...(result.get(row.projectId) ?? []), row]);
  }
  return result;
}

async function publishedProjects(locale: Locale, includeSections = false) {
  const rows = await db
    .select({
      id: projects.id,
      slug: projects.slug,
      year: projects.year,
      bodyKey: projectPlanetMappings.bodyKey,
      sortOrder: projects.sortOrder,
      title: projectTranslations.title,
      shortSummary: projectTranslations.shortSummary,
      category: projectTranslations.category,
      description: projectTranslations.description,
      highlight: projectTranslations.highlight,
      role: projectTranslations.role,
      focus: projectTranslations.focus,
      statusLabel: projectTranslations.statusLabel,
      orbitLabel: projectTranslations.orbitLabel,
      seoTitle: projectTranslations.seoTitle,
      seoDescription: projectTranslations.seoDescription,
    })
    .from(projects)
    .innerJoin(
      projectTranslations,
      and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, locale)),
    )
    .leftJoin(projectPlanetMappings, eq(projectPlanetMappings.projectId, projects.id))
    .where(eq(projects.status, "published"))
    .orderBy(asc(projects.sortOrder), asc(projects.id));

  const ids = rows.map((row) => row.id);
  const [tags, sections] = await Promise.all([
    projectTags(ids, locale),
    includeSections
      ? projectSectionsFor(ids, locale)
      : Promise.resolve(new Map<string, PublicProject["sections"]>()),
  ]);
  return rows.map((row, index): PublicProject => ({
    ...row,
    index: String(index + 1).padStart(2, "0"),
    tags: tags.get(row.id) ?? [],
    sections: sections.get(row.id) ?? [],
  }));
}

async function currentEphemeris(): Promise<PortfolioExperiencePayload["ephemeris"]> {
  const now = new Date();
  const freshnessCutoff = new Date(
    now.getTime() - env().EPHEMERIS_MAX_STALE_HOURS * 60 * 60 * 1000,
  );
  const run = await db
    .select({ id: ephemerisRuns.id, windowEnd: ephemerisRuns.windowEnd })
    .from(ephemerisRuns)
    .where(
      and(
        eq(ephemerisRuns.status, "succeeded"),
        gt(ephemerisRuns.finishedAt, freshnessCutoff),
        lt(ephemerisRuns.windowStart, now),
        gt(ephemerisRuns.windowEnd, now),
      ),
    )
    .orderBy(desc(ephemerisRuns.finishedAt))
    .limit(1);

  const active = run[0];
  if (!active) return { status: "approximate", validUntil: null, samples: [] };

  const start = new Date(now.getTime() - 60 * 60 * 1000);
  const end = new Date(now.getTime() + 25 * 60 * 60 * 1000);
  const rows = await db
    .select()
    .from(ephemerisSamples)
    .where(
      and(
        eq(ephemerisSamples.runId, active.id),
        gt(ephemerisSamples.epochUtc, start),
        lt(ephemerisSamples.epochUtc, end),
      ),
    )
    .orderBy(asc(ephemerisSamples.bodyKey), asc(ephemerisSamples.epochUtc));

  const samples: PublicEphemerisSample[] = rows.map((row) => ({
    bodyKey: row.bodyKey,
    originBodyKey: row.originBodyKey,
    epochMs: row.epochUtc.getTime(),
    julianDayTdb: row.julianDayTdb,
    positionAu: [row.xAu, row.yAu, row.zAu],
    velocityAuPerDay: [row.vxAuPerDay, row.vyAuPerDay, row.vzAuPerDay],
  }));

  return {
    status: samples.length > 0 ? "live" : "approximate",
    validUntil: active.windowEnd.toISOString(),
    samples,
  };
}

export const getPortfolio = cache(async (locale: Locale): Promise<PortfolioExperiencePayload> => {
  const [profileRows, aboutRows, statRows, projectRows, trackRows, socialRows, ephemeris] =
    await Promise.all([
      db
        .select({
          displayName: profileTranslations.displayName,
          professionalTitle: profileTranslations.professionalTitle,
          email: profiles.email,
          location: profiles.location,
          timezone: profiles.timezone,
          acceptingWork: profiles.acceptingWork,
          availabilityLabel: profileTranslations.availabilityLabel,
          heroEyebrow: profileTranslations.heroEyebrow,
          heroTitle: profileTranslations.heroTitle,
          heroAccent: profileTranslations.heroAccent,
          heroIntro: profileTranslations.heroIntro,
          seoTitle: profileTranslations.seoTitle,
          seoDescription: profileTranslations.seoDescription,
        })
        .from(profiles)
        .innerJoin(
          profileTranslations,
          and(
            eq(profileTranslations.profileId, profiles.id),
            eq(profileTranslations.locale, locale),
          ),
        )
        .limit(1),
      db
        .select({
          eyebrow: aboutTranslations.eyebrow,
          heading: aboutTranslations.heading,
          lead: aboutTranslations.lead,
          bodyMarkdown: aboutTranslations.bodyMarkdown,
          quote: aboutTranslations.quote,
        })
        .from(aboutPages)
        .innerJoin(
          aboutTranslations,
          and(
            eq(aboutTranslations.aboutPageId, aboutPages.id),
            eq(aboutTranslations.locale, locale),
          ),
        )
        .limit(1),
      db.select().from(aboutStats).orderBy(asc(aboutStats.sortOrder)),
      publishedProjects(locale),
      db
        .select({
          id: tracks.id,
          title: tracks.title,
          artist: tracks.artist,
          sourceType: tracks.sourceType,
          durationSeconds: tracks.durationSeconds,
          hue: tracks.hue,
          recipe: tracks.recipe,
          mediaUrl: mediaAssets.publicUrl,
        })
        .from(tracks)
        .leftJoin(mediaAssets, eq(mediaAssets.id, tracks.mediaAssetId))
        .where(eq(tracks.published, true))
        .orderBy(asc(tracks.sortOrder)),
      db
        .select({
          id: socialLinks.id,
          label: socialLinks.label,
          url: socialLinks.url,
          platform: socialLinks.platform,
        })
        .from(socialLinks)
        .where(eq(socialLinks.published, true))
        .orderBy(asc(socialLinks.sortOrder)),
      currentEphemeris(),
    ]);

  const profile = profileRows[0];
  const about = aboutRows[0];
  if (!profile || !about) throw new Error(`Missing published ${locale} profile content`);

  return {
    locale,
    generatedAt: new Date().toISOString(),
    profile,
    about: {
      ...about,
      stats: statRows.map((stat) => ({
        value: stat.value,
        label: locale === "vi" ? stat.labelVi : stat.labelEn,
      })),
    },
    projects: projectRows,
    tracks: trackRows,
    socialLinks: socialRows,
    ephemeris,
  };
});

export const getPublishedProject = cache(async (locale: Locale, slug: string) => {
  const projectRows = await publishedProjects(locale, true);
  return projectRows.find((project) => project.slug === slug) ?? null;
});

export const getPublishedProjectIndex = cache(async (locale: Locale) => {
  return db
    .select({
      id: projects.id,
      slug: projects.slug,
      title: projectTranslations.title,
    })
    .from(projects)
    .innerJoin(
      projectTranslations,
      and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, locale)),
    )
    .where(eq(projects.status, "published"))
    .orderBy(asc(projects.sortOrder), asc(projects.id));
});
