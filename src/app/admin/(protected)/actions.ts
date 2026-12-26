"use server";

import type { BatchItem } from "drizzle-orm/batch";
import { and, eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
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
import {
  actionFailure,
  actionFieldError,
  type AdminActionState,
  runAdminAction,
  zodActionFailure,
} from "@/features/admin/action-state";
import { db } from "@/server/db/client";
import { log } from "@/server/log";
import { removeMediaObject } from "@/server/services/storage";

/** Wraps runAdminAction with server-side JSON error logging. */
function runAction(message: string, mutation: () => Promise<void>) {
  return runAdminAction(message, mutation, (error) => log.error("admin action failed", { error }));
}

const idSchema = z.uuid("Invalid record identifier.");
const slugSchema = z
  .string()
  .trim()
  .min(2, "Use at least 2 characters.")
  .max(80, "Use no more than 80 characters.")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only.");
const wholeNumber = z
  .string()
  .trim()
  .regex(/^-?\d+$/, "Enter a whole number.")
  .transform(Number)
  .pipe(z.number().int("Enter a whole number."));
const positiveNumber = z
  .string()
  .trim()
  .regex(/^\d+$/, "Enter a positive whole number.")
  .transform(Number)
  .pipe(z.number().int().positive("Enter a value greater than zero."));
const shortText = (label: string, max = 180) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
const optionalText = (max = 10_000) => z.string().trim().max(max, "This value is too long.");
const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const checked = (form: FormData, key: string) => form.get(key) === "on";

function refreshPublic() {
  revalidatePath("/[locale]", "layout");
  revalidatePath("/[locale]/work/[slug]", "page");
  revalidatePath("/[locale]/privacy", "page");
  revalidatePath("/vi");
  revalidatePath("/en");
  revalidatePath("/sitemap.xml");
  revalidateTag("portfolio", "max");
}

type SqliteStatement = BatchItem<"sqlite">;

/**
 * D1 has no interactive transactions; every multi-statement write runs as one
 * atomic `db.batch()` (SQLite transaction). Validate and generate IDs before
 * calling so the statement list is fully known up front.
 */
async function runBatch(statements: SqliteStatement[]) {
  if (statements.length === 0) return;
  await db.batch(statements as [SqliteStatement, ...SqliteStatement[]]);
}

const localizedProfileSchema = z.object({
  displayName: shortText("Display name"),
  professionalTitle: shortText("Professional title"),
  availabilityLabel: shortText("Availability label"),
  heroEyebrow: shortText("Colophon tag"),
  heroTitle: shortText("Hero title"),
  heroAccent: shortText("Hero accent"),
  heroIntro: shortText("Hero introduction", 2_000),
  seoTitle: shortText("SEO title", 180),
  seoDescription: shortText("SEO description", 500),
});

const profileSchema = z.object({
  id: idSchema,
  email: z.email("Enter a valid email address."),
  location: shortText("Location", 100),
  timezone: shortText("Timezone", 80),
  acceptingWork: z.boolean(),
  vi: localizedProfileSchema,
  en: localizedProfileSchema,
});

function localizedProfile(form: FormData, locale: "vi" | "en") {
  return {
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
}

export async function updateProfile(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Profile saved.", async () => {
    const values = profileSchema.parse({
      id: text(form, "id"),
      email: text(form, "email"),
      location: text(form, "location"),
      timezone: text(form, "timezone"),
      acceptingWork: checked(form, "acceptingWork"),
      vi: localizedProfile(form, "vi"),
      en: localizedProfile(form, "en"),
    });
    const statements: SqliteStatement[] = [
      db
        .update(profiles)
        .set({
          email: values.email,
          location: values.location,
          timezone: values.timezone,
          acceptingWork: values.acceptingWork,
          updatedAt: new Date(),
        })
        .where(eq(profiles.id, values.id)),
      ...(["vi", "en"] as const).map((locale) =>
        db
          .update(profileTranslations)
          .set(values[locale])
          .where(
            and(
              eq(profileTranslations.profileId, values.id),
              eq(profileTranslations.locale, locale),
            ),
          ),
      ),
    ];
    await runBatch(statements);
    refreshPublic();
    revalidatePath("/admin/profile");
  });
}

const localizedAboutSchema = z.object({
  eyebrow: shortText("Subtitle"),
  heading: shortText("Heading", 300),
  lead: shortText("Lead", 2_000),
  bodyMarkdown: shortText("Body", 30_000),
  quote: shortText("Quote", 2_000),
});

const aboutSchema = z.object({
  id: idSchema,
  vi: localizedAboutSchema,
  en: localizedAboutSchema,
});

function localizedAbout(form: FormData, locale: "vi" | "en") {
  return {
    eyebrow: text(form, `${locale}.eyebrow`),
    heading: text(form, `${locale}.heading`),
    lead: text(form, `${locale}.lead`),
    bodyMarkdown: text(form, `${locale}.bodyMarkdown`),
    quote: text(form, `${locale}.quote`),
  };
}

export async function updateAbout(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("About modal saved.", async () => {
    const values = aboutSchema.parse({
      id: text(form, "id"),
      vi: localizedAbout(form, "vi"),
      en: localizedAbout(form, "en"),
    });
    await runBatch([
      db.update(aboutPages).set({ updatedAt: new Date() }).where(eq(aboutPages.id, values.id)),
      ...(["vi", "en"] as const).map((locale) =>
        db
          .update(aboutTranslations)
          .set(values[locale])
          .where(
            and(eq(aboutTranslations.aboutPageId, values.id), eq(aboutTranslations.locale, locale)),
          ),
      ),
    ]);
    refreshPublic();
    revalidatePath("/admin/profile");
  });
}

const aboutStatSchema = z.object({
  aboutPageId: idSchema,
  value: shortText("Value", 20),
  labelVi: shortText("Vietnamese label", 80),
  labelEn: shortText("English label", 80),
  sortOrder: wholeNumber,
});

export async function createAboutStat(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Stat added.", async () => {
    const values = aboutStatSchema.parse({
      aboutPageId: text(form, "aboutPageId"),
      value: text(form, "value"),
      labelVi: text(form, "labelVi"),
      labelEn: text(form, "labelEn"),
      sortOrder: text(form, "sortOrder"),
    });
    await db.insert(aboutStats).values(values);
    refreshPublic();
    revalidatePath("/admin/profile");
  });
}

export async function deleteAboutStat(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Stat deleted.", async () => {
    const id = idSchema.parse(text(form, "id"));
    await db.delete(aboutStats).where(eq(aboutStats.id, id));
    refreshPublic();
    revalidatePath("/admin/profile");
  });
}

const projectTranslationSchema = z.object({
  title: shortText("Title", 200),
  shortSummary: shortText("Short summary", 500),
  category: shortText("Category", 120),
  description: shortText("Description", 4_000),
  highlight: shortText("Highlight", 2_000),
  role: shortText("Role", 180),
  focus: shortText("Focus", 180),
  statusLabel: shortText("Status label", 120),
  orbitLabel: shortText("Plate note", 120),
  seoTitle: shortText("SEO title", 180),
  seoDescription: shortText("SEO description", 500),
});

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

const bodyKeys = [
  "none",
  "sun",
  "mercury",
  "venus",
  "earth",
  "moon",
  "mars",
  "jupiter",
  "saturn",
  "uranus",
  "neptune",
  "ceres",
  "pluto",
  "solar-system-marker",
] as const;

const projectBaseSchema = z.object({
  slug: slugSchema,
  year: shortText("Year", 20).refine((value) => value.length >= 2, "Enter a valid year."),
  status: z.enum(["draft", "published", "archived"], "Choose a valid status."),
  bodyKey: z.enum(bodyKeys, "Choose a valid data mark."),
  heroAssetId: idSchema.nullable(),
  sortOrder: wholeNumber,
  featured: z.boolean(),
  vi: projectTranslationSchema,
  en: projectTranslationSchema,
});
const createProjectSchema = projectBaseSchema;
const updateProjectSchema = projectBaseSchema.extend({ id: idSchema });

function projectFormValues(form: FormData) {
  const heroAssetId = text(form, "heroAssetId");
  return {
    slug: text(form, "slug"),
    year: text(form, "year"),
    status: text(form, "status"),
    bodyKey: text(form, "bodyKey"),
    heroAssetId: heroAssetId ? heroAssetId : null,
    sortOrder: text(form, "sortOrder"),
    featured: checked(form, "featured"),
    vi: projectTranslation(form, "vi"),
    en: projectTranslation(form, "en"),
  };
}

function projectMappingStatements(
  projectId: string,
  bodyKey: (typeof bodyKeys)[number],
): SqliteStatement[] {
  const statements: SqliteStatement[] = [
    db.delete(projectPlanetMappings).where(eq(projectPlanetMappings.projectId, projectId)),
  ];
  if (bodyKey !== "none") {
    statements.push(
      db.insert(projectPlanetMappings).values({ projectId, bodyKey: bodyKey as BodyKey }),
    );
  }
  return statements;
}

export async function createProject(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const createdId = crypto.randomUUID();
  const result = await runAction("Project created.", async () => {
    const values = createProjectSchema.parse(projectFormValues(form));
    await runBatch([
      db.insert(projects).values({
        id: createdId,
        slug: values.slug,
        year: values.year,
        status: values.status,
        heroAssetId: values.heroAssetId,
        sortOrder: values.sortOrder,
        featured: values.featured,
        publishedAt: values.status === "published" ? new Date() : null,
      }),
      db.insert(projectTranslations).values([
        { projectId: createdId, locale: "vi", ...values.vi },
        { projectId: createdId, locale: "en", ...values.en },
      ]),
      ...projectMappingStatements(createdId, values.bodyKey),
    ]);
    refreshPublic();
    revalidatePath("/admin/projects");
  });
  if (result.success) redirect(`/admin/projects/${createdId}`);
  return result;
}

export async function updateProject(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Project saved.", async () => {
    const values = updateProjectSchema.parse({ id: text(form, "id"), ...projectFormValues(form) });
    await runBatch([
      db
        .update(projects)
        .set({
          slug: values.slug,
          year: values.year,
          status: values.status,
          heroAssetId: values.heroAssetId,
          sortOrder: values.sortOrder,
          featured: values.featured,
          publishedAt: values.status === "published" ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(projects.id, values.id)),
      ...(["vi", "en"] as const).map((locale) =>
        db
          .update(projectTranslations)
          .set(values[locale])
          .where(
            and(
              eq(projectTranslations.projectId, values.id),
              eq(projectTranslations.locale, locale),
            ),
          ),
      ),
      ...projectMappingStatements(values.id, values.bodyKey),
    ]);
    refreshPublic();
    revalidatePath(`/vi/work/${values.slug}`);
    revalidatePath(`/en/work/${values.slug}`);
    revalidatePath("/admin/projects");
    revalidatePath(`/admin/projects/${values.id}`);
  });
}

export async function deleteProject(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  const parsed = z
    .object({ id: idSchema, confirmation: z.string().trim().min(1, "Type the project slug.") })
    .safeParse({ id: text(form, "id"), confirmation: text(form, "confirmation") });
  if (!parsed.success) return zodActionFailure(parsed.error);
  const [project] = await db
    .select({ slug: projects.slug })
    .from(projects)
    .where(eq(projects.id, parsed.data.id))
    .limit(1);
  if (!project) return actionFailure("This project no longer exists.");
  if (parsed.data.confirmation !== project.slug) {
    return actionFieldError("confirmation", "The confirmation does not match the current slug.");
  }
  const result = await runAction("Project deleted.", async () => {
    await db.delete(projects).where(eq(projects.id, parsed.data.id));
    refreshPublic();
    revalidatePath("/admin/projects");
  });
  if (result.success) redirect("/admin/projects");
  return result;
}

export async function setProjectCapabilities(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Skills and technologies saved.", async () => {
    const values = z.object({ projectId: idSchema, capabilityIds: z.array(idSchema) }).parse({
      projectId: text(form, "projectId"),
      capabilityIds: form.getAll("capabilityId").map(String),
    });
    await runBatch([
      db.delete(projectCapabilities).where(eq(projectCapabilities.projectId, values.projectId)),
      ...(values.capabilityIds.length
        ? [
            db.insert(projectCapabilities).values(
              values.capabilityIds.map((capabilityId) => ({
                projectId: values.projectId,
                capabilityId,
              })),
            ),
          ]
        : []),
    ]);
    refreshPublic();
    revalidatePath(`/admin/projects/${values.projectId}`);
  });
}

const sectionKinds = ["text", "media", "gallery", "quote", "metrics", "link"] as const;
const localizedSectionSchema = z.object({
  heading: optionalText(300),
  bodyMarkdown: optionalText(30_000),
  caption: optionalText(1_000),
});
const sectionBaseSchema = z.object({
  projectId: idSchema,
  kind: z.enum(sectionKinds, "Choose a valid section type."),
  sortOrder: wholeNumber,
  mediaAssetId: z.union([idSchema, z.literal("")]),
  vi: localizedSectionSchema,
  en: localizedSectionSchema,
});

function sectionFormValues(form: FormData) {
  const locale = (key: "vi" | "en") => ({
    heading: text(form, `${key}.heading`),
    bodyMarkdown: text(form, `${key}.bodyMarkdown`),
    caption: text(form, `${key}.caption`),
  });
  return {
    projectId: text(form, "projectId"),
    kind: text(form, "kind"),
    sortOrder: text(form, "sortOrder"),
    mediaAssetId: text(form, "mediaAssetId"),
    vi: locale("vi"),
    en: locale("en"),
  };
}

export async function createProjectSection(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Section added.", async () => {
    const values = sectionBaseSchema.parse(sectionFormValues(form));
    const sectionId = crypto.randomUUID();
    await runBatch([
      db.insert(projectSections).values({
        id: sectionId,
        projectId: values.projectId,
        kind: values.kind,
        sortOrder: values.sortOrder,
        mediaAssetId: values.mediaAssetId || null,
      }),
      db.insert(projectSectionTranslations).values([
        { sectionId, locale: "vi", ...values.vi },
        { sectionId, locale: "en", ...values.en },
      ]),
    ]);
    refreshPublic();
    revalidatePath(`/admin/projects/${values.projectId}`);
  });
}

export async function updateProjectSection(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Section saved.", async () => {
    const values = sectionBaseSchema.extend({ id: idSchema }).parse({
      id: text(form, "id"),
      ...sectionFormValues(form),
    });
    await runBatch([
      db
        .update(projectSections)
        .set({
          kind: values.kind,
          sortOrder: values.sortOrder,
          mediaAssetId: values.mediaAssetId || null,
          updatedAt: new Date(),
        })
        .where(eq(projectSections.id, values.id)),
      ...(["vi", "en"] as const).map((locale) =>
        db
          .update(projectSectionTranslations)
          .set(values[locale])
          .where(
            and(
              eq(projectSectionTranslations.sectionId, values.id),
              eq(projectSectionTranslations.locale, locale),
            ),
          ),
      ),
    ]);
    refreshPublic();
    revalidatePath(`/admin/projects/${values.projectId}`);
  });
}

export async function deleteProjectSection(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Section deleted.", async () => {
    const values = z
      .object({ id: idSchema, projectId: idSchema })
      .parse({ id: text(form, "id"), projectId: text(form, "projectId") });
    await db.delete(projectSections).where(eq(projectSections.id, values.id));
    refreshPublic();
    revalidatePath(`/admin/projects/${values.projectId}`);
  });
}

const localizedCapabilitySchema = z.object({
  name: shortText("Name", 180),
  description: optionalText(1_000),
});
const capabilityBaseSchema = z.object({
  slug: slugSchema,
  kind: z.enum(["skill", "technology"], "Choose a valid kind."),
  sortOrder: wholeNumber,
  published: z.boolean(),
  vi: localizedCapabilitySchema,
  en: localizedCapabilitySchema,
});

function capabilityFormValues(form: FormData) {
  return {
    slug: text(form, "slug"),
    kind: text(form, "kind"),
    sortOrder: text(form, "sortOrder"),
    published: checked(form, "published"),
    vi: { name: text(form, "vi.name"), description: text(form, "vi.description") },
    en: { name: text(form, "en.name"), description: text(form, "en.description") },
  };
}

export async function createCapability(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Capability created.", async () => {
    const values = capabilityBaseSchema.parse(capabilityFormValues(form));
    const capabilityId = crypto.randomUUID();
    await runBatch([
      db.insert(capabilities).values({
        id: capabilityId,
        slug: values.slug,
        kind: values.kind,
        sortOrder: values.sortOrder,
        published: values.published,
      }),
      db.insert(capabilityTranslations).values([
        { capabilityId, locale: "vi", ...values.vi },
        { capabilityId, locale: "en", ...values.en },
      ]),
    ]);
    refreshPublic();
    revalidatePath("/admin/capabilities");
  });
}

export async function updateCapability(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Capability saved.", async () => {
    const values = capabilityBaseSchema.extend({ id: idSchema }).parse({
      id: text(form, "id"),
      ...capabilityFormValues(form),
    });
    await runBatch([
      db
        .update(capabilities)
        .set({
          slug: values.slug,
          kind: values.kind,
          sortOrder: values.sortOrder,
          published: values.published,
          updatedAt: new Date(),
        })
        .where(eq(capabilities.id, values.id)),
      ...(["vi", "en"] as const).map((locale) =>
        db
          .update(capabilityTranslations)
          .set(values[locale])
          .where(
            and(
              eq(capabilityTranslations.capabilityId, values.id),
              eq(capabilityTranslations.locale, locale),
            ),
          ),
      ),
    ]);
    refreshPublic();
    revalidatePath("/admin/capabilities");
  });
}

export async function deleteCapability(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Capability deleted.", async () => {
    const id = idSchema.parse(text(form, "id"));
    await db.delete(capabilities).where(eq(capabilities.id, id));
    refreshPublic();
    revalidatePath("/admin/capabilities");
  });
}

const socialSchema = z.object({
  platform: shortText("Platform", 80),
  label: shortText("Label", 120),
  url: z.string().trim().min(4, "Enter a URL or mailto address.").max(500, "URL is too long."),
  sortOrder: wholeNumber,
  published: z.boolean(),
});

function socialFormValues(form: FormData) {
  return {
    platform: text(form, "platform"),
    label: text(form, "label"),
    url: text(form, "url"),
    sortOrder: text(form, "sortOrder"),
    published: checked(form, "published"),
  };
}

export async function createSocial(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Social link added.", async () => {
    const values = socialSchema.parse(socialFormValues(form));
    await db.insert(socialLinks).values({ ...values, iconKey: "arrow" });
    refreshPublic();
    revalidatePath("/admin/socials");
  });
}

export async function updateSocial(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Social link saved.", async () => {
    const values = socialSchema.extend({ id: idSchema }).parse({
      id: text(form, "id"),
      ...socialFormValues(form),
    });
    await db
      .update(socialLinks)
      .set({
        platform: values.platform,
        label: values.label,
        url: values.url,
        sortOrder: values.sortOrder,
        published: values.published,
        updatedAt: new Date(),
      })
      .where(eq(socialLinks.id, values.id));
    refreshPublic();
    revalidatePath("/admin/socials");
  });
}

export async function deleteSocial(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Social link deleted.", async () => {
    const id = idSchema.parse(text(form, "id"));
    await db.delete(socialLinks).where(eq(socialLinks.id, id));
    refreshPublic();
    revalidatePath("/admin/socials");
  });
}

const frequenciesSchema = z
  .string()
  .trim()
  .min(1, "Enter at least one frequency.")
  .transform((value, context) => {
    const frequencies = value.split(",").map((entry) => Number(entry.trim()));
    if (
      frequencies.length > 6 ||
      frequencies.some((frequency) => !Number.isFinite(frequency) || frequency <= 0)
    ) {
      context.addIssue({
        code: "custom",
        message: "Enter 1–6 positive numbers separated by commas.",
      });
      return z.NEVER;
    }
    return frequencies;
  });

const trackBaseSchema = z
  .object({
    slug: slugSchema,
    title: shortText("Title", 180),
    artist: shortText("Artist", 180),
    sourceType: z.enum(["procedural", "media"], "Choose a valid source."),
    mediaAssetId: z.union([idSchema, z.literal("")]),
    frequencies: frequenciesSchema,
    durationSeconds: positiveNumber,
    hue: wholeNumber.pipe(z.number().min(0).max(360, "Use a hue between 0 and 360.")),
    sortOrder: wholeNumber,
    published: z.boolean(),
  })
  .superRefine((values, context) => {
    if (values.sourceType === "media" && !values.mediaAssetId) {
      context.addIssue({
        code: "custom",
        path: ["mediaAssetId"],
        message: "Choose an audio asset for a media track.",
      });
    }
  });

function trackFormValues(form: FormData) {
  return {
    slug: text(form, "slug"),
    title: text(form, "title"),
    artist: text(form, "artist"),
    sourceType: text(form, "sourceType"),
    mediaAssetId: text(form, "mediaAssetId"),
    frequencies: text(form, "frequencies"),
    durationSeconds: text(form, "durationSeconds"),
    hue: text(form, "hue"),
    sortOrder: text(form, "sortOrder"),
    published: checked(form, "published"),
  };
}

function trackRecipe(frequencies: number[]): ProceduralTrackRecipe {
  return {
    frequencies,
    oscillatorTypes: ["sine", "triangle"],
    detuneCents: [0, 7, -7],
    lowpassHz: 1450,
    lfoHz: 0.08,
    lfoDepth: 7,
  };
}

export async function createTrack(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Track created.", async () => {
    const values = trackBaseSchema.parse(trackFormValues(form));
    await db.insert(tracks).values({
      slug: values.slug,
      title: values.title,
      artist: values.artist,
      sourceType: values.sourceType,
      mediaAssetId: values.mediaAssetId || null,
      durationSeconds: values.durationSeconds,
      hue: values.hue,
      recipe: trackRecipe(values.frequencies),
      sortOrder: values.sortOrder,
      published: values.published,
    });
    refreshPublic();
    revalidatePath("/admin/tracks");
  });
}

export async function updateTrack(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Track saved.", async () => {
    const values = trackBaseSchema.and(z.object({ id: idSchema })).parse({
      id: text(form, "id"),
      ...trackFormValues(form),
    });
    await db
      .update(tracks)
      .set({
        slug: values.slug,
        title: values.title,
        artist: values.artist,
        sourceType: values.sourceType,
        mediaAssetId: values.mediaAssetId || null,
        durationSeconds: values.durationSeconds,
        hue: values.hue,
        recipe: trackRecipe(values.frequencies),
        sortOrder: values.sortOrder,
        published: values.published,
        updatedAt: new Date(),
      })
      .where(eq(tracks.id, values.id));
    refreshPublic();
    revalidatePath("/admin/tracks");
  });
}

export async function deleteTrack(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Track deleted.", async () => {
    const id = idSchema.parse(text(form, "id"));
    await db.delete(tracks).where(eq(tracks.id, id));
    refreshPublic();
    revalidatePath("/admin/tracks");
  });
}

export async function setMessageStatus(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Message status updated.", async () => {
    const values = z
      .object({
        id: idSchema,
        status: z.enum(["new", "read", "replied", "archived", "spam"]),
      })
      .parse({ id: text(form, "id"), status: text(form, "status") });
    const now = new Date();
    await db
      .update(contactMessages)
      .set({
        status: values.status,
        ...(values.status === "read" ? { readAt: now } : {}),
        ...(values.status === "replied" ? { repliedAt: now } : {}),
        ...(values.status === "archived" ? { archivedAt: now } : {}),
      })
      .where(eq(contactMessages.id, values.id));
    revalidatePath("/admin/messages");
  });
}

export async function deleteMedia(
  _previousState: AdminActionState,
  form: FormData,
): Promise<AdminActionState> {
  await requireAdmin();
  return runAction("Media deleted.", async () => {
    const id = idSchema.parse(text(form, "id"));
    const [asset] = await db
      .select({ objectKey: mediaAssets.objectKey })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, id))
      .limit(1);
    if (!asset) throw new Error("Media asset not found");
    await removeMediaObject(asset.objectKey);
    await db
      .update(mediaAssets)
      .set({ status: "deleted", publicUrl: null, updatedAt: new Date() })
      .where(eq(mediaAssets.id, id));
    refreshPublic();
    revalidatePath("/admin/media");
  });
}
