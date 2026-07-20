"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import {
  aboutPages,
  aboutStats,
  aboutTranslations,
  capabilities,
  capabilityTranslations,
  contactMessages,
  mediaAssets,
  profileTranslations,
  projectCapabilities,
  profiles,
  projectPlanetMappings,
  projectSectionTranslations,
  projectSections,
  projectTranslations,
  projects,
  socialLinks,
  tracks,
  type BodyKey,
  type ProceduralTrackRecipe,
} from "@/db/schema";
import { db } from "@/server/db/client";
import { removeMediaObject } from "@/server/services/storage";

const idSchema = z.uuid();
const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const number = (form: FormData, key: string, fallback = 0) => {
  const parsed = Number(text(form, key));
  return Number.isFinite(parsed) ? parsed : fallback;
};
const checked = (form: FormData, key: string) => form.get(key) === "on";

function refreshPublic() {
  revalidatePath("/vi");
  revalidatePath("/en");
  revalidatePath("/sitemap.xml");
}

export async function updateProfile(form: FormData) {
  await requireAdmin();
  const profileId = idSchema.parse(text(form, "id"));
  const common = z
    .object({
      email: z.email(),
      location: z.string().min(2).max(100),
      timezone: z.string().min(2).max(80),
    })
    .parse({
      email: text(form, "email"),
      location: text(form, "location"),
      timezone: text(form, "timezone"),
    });
  await db.transaction(async (tx) => {
    await tx
      .update(profiles)
      .set({ ...common, acceptingWork: checked(form, "acceptingWork"), updatedAt: new Date() })
      .where(eq(profiles.id, profileId));
    for (const locale of ["vi", "en"] as const) {
      const values = {
        displayName: text(form, `${locale}.displayName`),
        professionalTitle: text(form, `${locale}.professionalTitle`),
        availabilityLabel: text(form, `${locale}.availabilityLabel`),
        heroEyebrow: text(form, `${locale}.heroEyebrow`),
        heroTitle: text(form, `${locale}.heroTitle`),
        heroAccent: text(form, `${locale}.heroAccent`),
        heroIntro: text(form, `${locale}.heroIntro`),
        seoTitle: text(form, `${locale}.seoTitle`),
        seoDescription: text(form, `${locale}.seoDescription`),
      };
      z.object({
        displayName: z.string().min(1),
        professionalTitle: z.string().min(1),
        availabilityLabel: z.string().min(1),
        heroEyebrow: z.string().min(1),
        heroTitle: z.string().min(1),
        heroAccent: z.string().min(1),
        heroIntro: z.string().min(1),
        seoTitle: z.string().min(1),
        seoDescription: z.string().min(1),
      }).parse(values);
      await tx
        .update(profileTranslations)
        .set(values)
        .where(
          and(eq(profileTranslations.profileId, profileId), eq(profileTranslations.locale, locale)),
        );
    }
  });
  refreshPublic();
}

export async function updateAbout(form: FormData) {
  await requireAdmin();
  const aboutId = idSchema.parse(text(form, "id"));
  await db.transaction(async (tx) => {
    await tx.update(aboutPages).set({ updatedAt: new Date() }).where(eq(aboutPages.id, aboutId));
    for (const locale of ["vi", "en"] as const) {
      const values = {
        eyebrow: text(form, `${locale}.eyebrow`),
        heading: text(form, `${locale}.heading`),
        lead: text(form, `${locale}.lead`),
        bodyMarkdown: text(form, `${locale}.bodyMarkdown`),
        quote: text(form, `${locale}.quote`),
      };
      z.object({
        eyebrow: z.string().min(1),
        heading: z.string().min(1),
        lead: z.string().min(1),
        bodyMarkdown: z.string().min(1),
        quote: z.string().min(1),
      }).parse(values);
      await tx
        .update(aboutTranslations)
        .set(values)
        .where(
          and(eq(aboutTranslations.aboutPageId, aboutId), eq(aboutTranslations.locale, locale)),
        );
    }
  });
  refreshPublic();
}

export async function createAboutStat(form: FormData) {
  await requireAdmin();
  await db.insert(aboutStats).values({
    aboutPageId: idSchema.parse(text(form, "aboutPageId")),
    value: z.string().min(1).max(20).parse(text(form, "value")),
    labelVi: z.string().min(1).max(80).parse(text(form, "labelVi")),
    labelEn: z.string().min(1).max(80).parse(text(form, "labelEn")),
    sortOrder: number(form, "sortOrder"),
  });
  refreshPublic();
  revalidatePath("/admin/profile");
}

export async function deleteAboutStat(form: FormData) {
  await requireAdmin();
  await db.delete(aboutStats).where(eq(aboutStats.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/profile");
}

function projectTranslation(form: FormData, locale: "vi" | "en") {
  return {
    title: text(form, `${locale}.title`),
    shortSummary: text(form, `${locale}.shortSummary`),
    category: text(form, `${locale}.category`),
    description: text(form, `${locale}.description`),
    highlight: text(form, `${locale}.highlight`),
    role: text(form, `${locale}.role`),
    focus: text(form, `${locale}.focus`),
    statusLabel: text(form, `${locale}.statusLabel`),
    orbitLabel: text(form, `${locale}.orbitLabel`),
    seoTitle: text(form, `${locale}.seoTitle`),
    seoDescription: text(form, `${locale}.seoDescription`),
  };
}

const projectTranslationSchema = z.object({
  title: z.string().min(1),
  shortSummary: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  highlight: z.string().min(1),
  role: z.string().min(1),
  focus: z.string().min(1),
  statusLabel: z.string().min(1),
  orbitLabel: z.string().min(1),
  seoTitle: z.string().min(1),
  seoDescription: z.string().min(1),
});

async function setProjectMapping(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  projectId: string,
  bodyKey: string,
) {
  await tx.delete(projectPlanetMappings).where(eq(projectPlanetMappings.projectId, projectId));
  if (bodyKey !== "none") {
    await tx.insert(projectPlanetMappings).values({ projectId, bodyKey: bodyKey as BodyKey });
  }
}

export async function createProject(form: FormData) {
  await requireAdmin();
  const common = {
    slug: slugSchema.parse(text(form, "slug")),
    year: z.string().min(2).max(20).parse(text(form, "year")),
    status: z.enum(["draft", "published", "archived"]).parse(text(form, "status")),
    sortOrder: number(form, "sortOrder"),
    featured: checked(form, "featured"),
  };
  const vi = projectTranslationSchema.parse(projectTranslation(form, "vi"));
  const en = projectTranslationSchema.parse(projectTranslation(form, "en"));
  const [created] = await db.transaction(async (tx) => {
    const rows = await tx
      .insert(projects)
      .values({ ...common, publishedAt: common.status === "published" ? new Date() : null })
      .returning({ id: projects.id, slug: projects.slug });
    const project = rows[0];
    if (!project) throw new Error("Could not create project");
    await tx.insert(projectTranslations).values([
      { projectId: project.id, locale: "vi", ...vi },
      { projectId: project.id, locale: "en", ...en },
    ]);
    await setProjectMapping(tx, project.id, text(form, "bodyKey"));
    return rows;
  });
  refreshPublic();
  if (created) redirect(`/admin/projects/${created.id}`);
}

export async function updateProject(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(text(form, "id"));
  const status = z.enum(["draft", "published", "archived"]).parse(text(form, "status"));
  await db.transaction(async (tx) => {
    await tx
      .update(projects)
      .set({
        slug: slugSchema.parse(text(form, "slug")),
        year: text(form, "year"),
        status,
        sortOrder: number(form, "sortOrder"),
        featured: checked(form, "featured"),
        publishedAt: status === "published" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id));
    for (const locale of ["vi", "en"] as const) {
      const values = projectTranslationSchema.parse(projectTranslation(form, locale));
      await tx
        .update(projectTranslations)
        .set(values)
        .where(and(eq(projectTranslations.projectId, id), eq(projectTranslations.locale, locale)));
    }
    await setProjectMapping(tx, id, text(form, "bodyKey"));
  });
  refreshPublic();
  revalidatePath(`/admin/projects/${id}`);
}

export async function deleteProject(form: FormData) {
  await requireAdmin();
  await db.delete(projects).where(eq(projects.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  redirect("/admin/projects");
}

export async function setProjectCapabilities(form: FormData) {
  await requireAdmin();
  const projectId = idSchema.parse(text(form, "projectId"));
  const capabilityIds = form
    .getAll("capabilityId")
    .map(String)
    .map((id) => idSchema.parse(id));
  await db.transaction(async (tx) => {
    await tx.delete(projectCapabilities).where(eq(projectCapabilities.projectId, projectId));
    if (capabilityIds.length)
      await tx
        .insert(projectCapabilities)
        .values(capabilityIds.map((capabilityId) => ({ projectId, capabilityId })));
  });
  refreshPublic();
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function createProjectSection(form: FormData) {
  await requireAdmin();
  const projectId = idSchema.parse(text(form, "projectId"));
  const kind = z
    .enum(["text", "media", "gallery", "quote", "metrics", "link"])
    .parse(text(form, "kind"));
  const asset = text(form, "mediaAssetId");
  await db.transaction(async (tx) => {
    const [section] = await tx
      .insert(projectSections)
      .values({
        projectId,
        kind,
        sortOrder: number(form, "sortOrder"),
        ...(asset ? { mediaAssetId: idSchema.parse(asset) } : {}),
      })
      .returning({ id: projectSections.id });
    if (!section) throw new Error("Could not create section");
    await tx.insert(projectSectionTranslations).values(
      (["vi", "en"] as const).map((locale) => ({
        sectionId: section.id,
        locale,
        heading: text(form, `${locale}.heading`),
        bodyMarkdown: text(form, `${locale}.bodyMarkdown`),
        caption: text(form, `${locale}.caption`),
      })),
    );
  });
  refreshPublic();
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function updateProjectSection(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(text(form, "id"));
  const projectId = idSchema.parse(text(form, "projectId"));
  const asset = text(form, "mediaAssetId");
  await db.transaction(async (tx) => {
    await tx
      .update(projectSections)
      .set({
        kind: z
          .enum(["text", "media", "gallery", "quote", "metrics", "link"])
          .parse(text(form, "kind")),
        sortOrder: number(form, "sortOrder"),
        mediaAssetId: asset ? idSchema.parse(asset) : null,
        updatedAt: new Date(),
      })
      .where(eq(projectSections.id, id));
    for (const locale of ["vi", "en"] as const) {
      await tx
        .update(projectSectionTranslations)
        .set({
          heading: text(form, `${locale}.heading`),
          bodyMarkdown: text(form, `${locale}.bodyMarkdown`),
          caption: text(form, `${locale}.caption`),
        })
        .where(
          and(
            eq(projectSectionTranslations.sectionId, id),
            eq(projectSectionTranslations.locale, locale),
          ),
        );
    }
  });
  refreshPublic();
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function deleteProjectSection(form: FormData) {
  await requireAdmin();
  const projectId = idSchema.parse(text(form, "projectId"));
  await db.delete(projectSections).where(eq(projectSections.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath(`/admin/projects/${projectId}`);
}

export async function createCapability(form: FormData) {
  await requireAdmin();
  const [item] = await db
    .insert(capabilities)
    .values({
      slug: slugSchema.parse(text(form, "slug")),
      kind: z.enum(["skill", "technology"]).parse(text(form, "kind")),
      sortOrder: number(form, "sortOrder"),
      published: checked(form, "published"),
    })
    .returning({ id: capabilities.id });
  if (!item) throw new Error("Could not create capability");
  await db.insert(capabilityTranslations).values(
    (["vi", "en"] as const).map((locale) => ({
      capabilityId: item.id,
      locale,
      name: text(form, `${locale}.name`),
      description: text(form, `${locale}.description`),
    })),
  );
  refreshPublic();
  revalidatePath("/admin/capabilities");
}

export async function updateCapability(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(text(form, "id"));
  await db.transaction(async (tx) => {
    await tx
      .update(capabilities)
      .set({
        slug: slugSchema.parse(text(form, "slug")),
        kind: z.enum(["skill", "technology"]).parse(text(form, "kind")),
        sortOrder: number(form, "sortOrder"),
        published: checked(form, "published"),
        updatedAt: new Date(),
      })
      .where(eq(capabilities.id, id));
    for (const locale of ["vi", "en"] as const)
      await tx
        .update(capabilityTranslations)
        .set({
          name: text(form, `${locale}.name`),
          description: text(form, `${locale}.description`),
        })
        .where(
          and(
            eq(capabilityTranslations.capabilityId, id),
            eq(capabilityTranslations.locale, locale),
          ),
        );
  });
  refreshPublic();
  revalidatePath("/admin/capabilities");
}

export async function deleteCapability(form: FormData) {
  await requireAdmin();
  await db.delete(capabilities).where(eq(capabilities.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/capabilities");
}

export async function createSocial(form: FormData) {
  await requireAdmin();
  await db.insert(socialLinks).values({
    platform: text(form, "platform"),
    label: text(form, "label"),
    url: z.string().min(4).max(500).parse(text(form, "url")),
    iconKey: "arrow",
    sortOrder: number(form, "sortOrder"),
    published: checked(form, "published"),
  });
  refreshPublic();
  revalidatePath("/admin/socials");
}

export async function updateSocial(form: FormData) {
  await requireAdmin();
  await db
    .update(socialLinks)
    .set({
      platform: text(form, "platform"),
      label: text(form, "label"),
      url: z.string().min(4).max(500).parse(text(form, "url")),
      sortOrder: number(form, "sortOrder"),
      published: checked(form, "published"),
      updatedAt: new Date(),
    })
    .where(eq(socialLinks.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/socials");
}

export async function deleteSocial(form: FormData) {
  await requireAdmin();
  await db.delete(socialLinks).where(eq(socialLinks.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/socials");
}

function trackRecipe(form: FormData): ProceduralTrackRecipe {
  const frequencies = text(form, "frequencies")
    .split(",")
    .map(Number)
    .filter((value) => Number.isFinite(value) && value > 0)
    .slice(0, 6);
  return {
    frequencies: frequencies.length ? frequencies : [110, 164.81, 220],
    oscillatorTypes: ["sine", "triangle"],
    detuneCents: [0, 7, -7],
    lowpassHz: 1450,
    lfoHz: 0.08,
    lfoDepth: 7,
  };
}

export async function createTrack(form: FormData) {
  await requireAdmin();
  await db.insert(tracks).values({
    slug: slugSchema.parse(text(form, "slug")),
    title: text(form, "title"),
    artist: text(form, "artist"),
    sourceType: z.enum(["procedural", "media"]).parse(text(form, "sourceType")),
    durationSeconds: number(form, "durationSeconds", 180),
    hue: number(form, "hue"),
    recipe: trackRecipe(form),
    sortOrder: number(form, "sortOrder"),
    published: checked(form, "published"),
  });
  refreshPublic();
  revalidatePath("/admin/tracks");
}

export async function updateTrack(form: FormData) {
  await requireAdmin();
  const mediaAssetId = text(form, "mediaAssetId");
  await db
    .update(tracks)
    .set({
      slug: slugSchema.parse(text(form, "slug")),
      title: text(form, "title"),
      artist: text(form, "artist"),
      sourceType: z.enum(["procedural", "media"]).parse(text(form, "sourceType")),
      durationSeconds: number(form, "durationSeconds", 180),
      hue: number(form, "hue"),
      recipe: trackRecipe(form),
      mediaAssetId: mediaAssetId ? idSchema.parse(mediaAssetId) : null,
      sortOrder: number(form, "sortOrder"),
      published: checked(form, "published"),
      updatedAt: new Date(),
    })
    .where(eq(tracks.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/tracks");
}

export async function deleteTrack(form: FormData) {
  await requireAdmin();
  await db.delete(tracks).where(eq(tracks.id, idSchema.parse(text(form, "id"))));
  refreshPublic();
  revalidatePath("/admin/tracks");
}

export async function setMessageStatus(form: FormData) {
  await requireAdmin();
  const status = z.enum(["new", "read", "replied", "archived", "spam"]).parse(text(form, "status"));
  const now = new Date();
  await db
    .update(contactMessages)
    .set({
      status,
      ...(status === "read" ? { readAt: now } : {}),
      ...(status === "replied" ? { repliedAt: now } : {}),
      ...(status === "archived" ? { archivedAt: now } : {}),
    })
    .where(eq(contactMessages.id, idSchema.parse(text(form, "id"))));
  revalidatePath("/admin/messages");
}

export async function deleteMedia(form: FormData) {
  await requireAdmin();
  const id = idSchema.parse(text(form, "id"));
  const [asset] = await db
    .select({ objectKey: mediaAssets.objectKey })
    .from(mediaAssets)
    .where(eq(mediaAssets.id, id))
    .limit(1);
  if (asset) await removeMediaObject(asset.objectKey);
  await db
    .update(mediaAssets)
    .set({ status: "deleted", publicUrl: null, updatedAt: new Date() })
    .where(eq(mediaAssets.id, id));
  refreshPublic();
  revalidatePath("/admin/media");
}
