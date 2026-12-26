import { cache } from "react";
import { unstable_cache } from "next/cache";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  capabilities,
  capabilityTranslations,
  mediaAssets,
  mediaAssetTranslations,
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
import { deriveProjectGroup, projectMarkColor, toRoman } from "@/features/portfolio/editorial-meta";
import type {
  PortfolioExperiencePayload,
  PublicProject,
  PublishedProjectIndexItem,
} from "@/features/portfolio/types";
import type { Locale } from "@/lib/locales";
import { db } from "@/server/db/client";

async function projectTags(projectIds: string[], locale: Locale) {
  if (projectIds.length === 0) {
    return new Map<string, { names: string[]; slugs: string[] }>();
  }
  const rows = await db
    .select({
      projectId: projectCapabilities.projectId,
      slug: capabilities.slug,
      name: capabilityTranslations.name,
    })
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

  const result = new Map<string, { names: string[]; slugs: string[] }>();
  for (const row of rows) {
    const existing = result.get(row.projectId) ?? { names: [], slugs: [] };
    existing.names.push(row.name);
    existing.slugs.push(row.slug);
    result.set(row.projectId, existing);
  }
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
      liveUrl: projects.liveUrl,
      repositoryUrl: projects.repositoryUrl,
      seoTitle: projectTranslations.seoTitle,
      seoDescription: projectTranslations.seoDescription,
      heroMediaStatus: mediaAssets.status,
      heroMediaUrl: mediaAssets.publicUrl,
      heroCaption: mediaAssetTranslations.caption,
    })
    .from(projects)
    .innerJoin(
      projectTranslations,
      and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, locale)),
    )
    .leftJoin(projectPlanetMappings, eq(projectPlanetMappings.projectId, projects.id))
    .leftJoin(mediaAssets, eq(mediaAssets.id, projects.heroAssetId))
    .leftJoin(
      mediaAssetTranslations,
      and(
        eq(mediaAssetTranslations.mediaAssetId, mediaAssets.id),
        eq(mediaAssetTranslations.locale, locale),
      ),
    )
    .where(eq(projects.status, "published"))
    .orderBy(asc(projects.sortOrder), asc(projects.id));

  const ids = rows.map((row) => row.id);
  const [tagsMap, sectionsMap] = await Promise.all([
    projectTags(ids, locale),
    includeSections
      ? projectSectionsFor(ids, locale)
      : Promise.resolve(new Map<string, PublicProject["sections"]>()),
  ]);

  return rows.map((row, index): PublicProject => {
    const tagInfo = tagsMap.get(row.id) ?? { names: [], slugs: [] };
    const heroImageUrl =
      row.heroMediaStatus === "ready" && row.heroMediaUrl ? row.heroMediaUrl : null;
    return {
      id: row.id,
      slug: row.slug,
      year: row.year,
      bodyKey: row.bodyKey,
      index: String(index + 1).padStart(2, "0"),
      plateLabel: locale === "vi" ? `BẢN IN ${toRoman(index + 1)}` : `PLATE ${toRoman(index + 1)}`,
      markColor: projectMarkColor(row.bodyKey, index),
      group: deriveProjectGroup({
        capabilitySlugs: tagInfo.slugs,
        category: row.category,
        role: row.role,
      }),
      title: row.title,
      shortSummary: row.shortSummary,
      category: row.category,
      description: row.description,
      highlight: row.highlight,
      role: row.role,
      focus: row.focus,
      statusLabel: row.statusLabel,
      orbitLabel: row.orbitLabel,
      liveUrl: row.liveUrl,
      repositoryUrl: row.repositoryUrl,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      heroImageUrl,
      heroCaption: row.heroCaption ?? null,
      tags: tagInfo.names,
      capabilitySlugs: tagInfo.slugs,
      sections: sectionsMap.get(row.id) ?? [],
    };
  });
}

async function loadPortfolio(locale: Locale): Promise<PortfolioExperiencePayload> {
  const [profileRows, aboutRows, statRows, capabilityRows, projectRows, trackRows, socialRows] =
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
      db
        .select({ name: capabilityTranslations.name })
        .from(capabilities)
        .innerJoin(
          capabilityTranslations,
          and(
            eq(capabilityTranslations.capabilityId, capabilities.id),
            eq(capabilityTranslations.locale, locale),
          ),
        )
        .where(eq(capabilities.published, true))
        .orderBy(asc(capabilities.sortOrder)),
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
    ]);

  const profile = profileRows[0];
  const about = aboutRows[0];
  if (!profile || !about) throw new Error(`Missing published ${locale} profile content`);
  const publishedDossierCount = String(projectRows.length).padStart(2, "0");

  return {
    locale,
    generatedAt: new Date().toISOString(),
    profile,
    about: {
      ...about,
      stats: statRows.map((stat) => {
        const isPublishedDossiers =
          stat.id === "20000000-0000-4000-8000-000000000001" ||
          /^(hồ sơ đã xuất bản|published dossiers)$/i.test(
            locale === "vi" ? stat.labelVi.trim() : stat.labelEn.trim(),
          );
        return {
          value: isPublishedDossiers
            ? publishedDossierCount
            : locale === "en" && stat.value === "1–2 ngày"
              ? "1–2 days"
              : stat.value,
          label: locale === "vi" ? stat.labelVi : stat.labelEn,
        };
      }),
    },
    capabilities: capabilityRows.map((row) => row.name),
    projects: projectRows,
    tracks: trackRows,
    socialLinks: socialRows,
  };
}

/**
 * Cache public queries in Next's incremental cache (R2) tagged "portfolio".
 * Admin mutations call revalidateTag("portfolio", "max") so publishing a
 * change purges every locale without paying D1 reads + SSR CPU per request.
 */
const cachedPortfolio = unstable_cache(loadPortfolio, ["portfolio"], {
  tags: ["portfolio"],
  revalidate: 3600,
});

export const getPortfolio = cache((locale: Locale) => cachedPortfolio(locale));

const cachedPublishedProject = unstable_cache(
  async (locale: Locale, slug: string) => {
    const projectRows = await publishedProjects(locale, true);
    return projectRows.find((project) => project.slug === slug) ?? null;
  },
  ["portfolio-project"],
  { tags: ["portfolio"], revalidate: 3600 },
);

export const getPublishedProject = cache((locale: Locale, slug: string) =>
  cachedPublishedProject(locale, slug),
);

const cachedPublishedProjectIndex = unstable_cache(
  async (locale: Locale): Promise<PublishedProjectIndexItem[]> => {
    const rows = await db
      .select({
        id: projects.id,
        slug: projects.slug,
        title: projectTranslations.title,
        bodyKey: projectPlanetMappings.bodyKey,
      })
      .from(projects)
      .innerJoin(
        projectTranslations,
        and(eq(projectTranslations.projectId, projects.id), eq(projectTranslations.locale, locale)),
      )
      .leftJoin(projectPlanetMappings, eq(projectPlanetMappings.projectId, projects.id))
      .where(eq(projects.status, "published"))
      .orderBy(asc(projects.sortOrder), asc(projects.id));

    return rows.map((row, index) => ({
      ...row,
      markColor: projectMarkColor(row.bodyKey, index),
    }));
  },
  ["portfolio-index"],
  { tags: ["portfolio"], revalidate: 3600 },
);

export const getPublishedProjectIndex = cache((locale: Locale) =>
  cachedPublishedProjectIndex(locale),
);
