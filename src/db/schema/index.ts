import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/**
 * Cloudflare D1 (SQLite) schema.
 *
 * SQLite has no native enum type, so every former PostgreSQL enum is a TEXT
 * column with a TypeScript enum plus a CHECK constraint in the generated DDL.
 * Timestamps are stored as integer epoch milliseconds (UTC) and UUID primary
 * keys are generated in the application (SQLite has no gen_random_uuid()).
 */

export const localeValues = ["vi", "en"] as const;
export type Locale = (typeof localeValues)[number];

export const publicationStatusValues = ["draft", "published", "archived"] as const;
export type PublicationStatus = (typeof publicationStatusValues)[number];

export const capabilityKindValues = ["skill", "technology"] as const;
export type CapabilityKind = (typeof capabilityKindValues)[number];

export const sectionKindValues = ["text", "media", "gallery", "quote", "metrics", "link"] as const;
export type SectionKind = (typeof sectionKindValues)[number];

export const trackSourceValues = ["procedural", "media"] as const;
export type TrackSource = (typeof trackSourceValues)[number];

export const mediaStatusValues = ["pending", "ready", "deleted"] as const;
export type MediaStatus = (typeof mediaStatusValues)[number];

export const contactStatusValues = ["new", "read", "replied", "archived", "spam"] as const;
export type ContactStatus = (typeof contactStatusValues)[number];

export const ephemerisRunStatusValues = ["running", "succeeded", "failed"] as const;
export type EphemerisRunStatus = (typeof ephemerisRunStatusValues)[number];

export const bodyKeyValues = [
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

const nowMs = sql`(unixepoch() * 1000)`;
const newId = () => crypto.randomUUID();

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
};

export const mediaAssets = sqliteTable(
  "media_assets",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    objectKey: text("object_key").notNull(),
    bucket: text("bucket").notNull(),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    checksumSha256: text("checksum_sha256"),
    width: integer("width"),
    height: integer("height"),
    durationSeconds: integer("duration_seconds"),
    status: text("status", { enum: mediaStatusValues }).notNull().default("pending"),
    publicUrl: text("public_url"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("media_assets_object_key_unique").on(table.objectKey),
    check("media_assets_status_check", sql`${table.status} in ('pending', 'ready', 'deleted')`),
  ],
);

export const mediaAssetTranslations = sqliteTable(
  "media_asset_translations",
  {
    mediaAssetId: text("media_asset_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    altText: text("alt_text").notNull().default(""),
    caption: text("caption").notNull().default(""),
  },
  (table) => [
    primaryKey({ columns: [table.mediaAssetId, table.locale] }),
    check("media_asset_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const profiles = sqliteTable("profiles", {
  id: text("id").primaryKey().$defaultFn(newId),
  email: text("email").notNull(),
  location: text("location").notNull(),
  timezone: text("timezone").notNull(),
  avatarAssetId: text("avatar_asset_id").references(() => mediaAssets.id, {
    onDelete: "set null",
  }),
  acceptingWork: integer("accepting_work", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export const profileTranslations = sqliteTable(
  "profile_translations",
  {
    profileId: text("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    displayName: text("display_name").notNull(),
    professionalTitle: text("professional_title").notNull(),
    availabilityLabel: text("availability_label").notNull(),
    heroEyebrow: text("hero_eyebrow").notNull(),
    heroTitle: text("hero_title").notNull(),
    heroAccent: text("hero_accent").notNull(),
    heroIntro: text("hero_intro").notNull(),
    seoTitle: text("seo_title").notNull(),
    seoDescription: text("seo_description").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.profileId, table.locale] }),
    check("profile_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const aboutPages = sqliteTable("about_pages", {
  id: text("id").primaryKey().$defaultFn(newId),
  profileId: text("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const aboutTranslations = sqliteTable(
  "about_translations",
  {
    aboutPageId: text("about_page_id")
      .notNull()
      .references(() => aboutPages.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    eyebrow: text("eyebrow").notNull(),
    heading: text("heading").notNull(),
    lead: text("lead").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    quote: text("quote").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.aboutPageId, table.locale] }),
    check("about_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const aboutStats = sqliteTable("about_stats", {
  id: text("id").primaryKey().$defaultFn(newId),
  aboutPageId: text("about_page_id")
    .notNull()
    .references(() => aboutPages.id, { onDelete: "cascade" }),
  value: text("value").notNull(),
  labelVi: text("label_vi").notNull(),
  labelEn: text("label_en").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const capabilities = sqliteTable(
  "capabilities",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    slug: text("slug").notNull(),
    kind: text("kind", { enum: capabilityKindValues }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("capabilities_slug_unique").on(table.slug),
    check("capabilities_kind_check", sql`${table.kind} in ('skill', 'technology')`),
  ],
);

export const capabilityTranslations = sqliteTable(
  "capability_translations",
  {
    capabilityId: text("capability_id")
      .notNull()
      .references(() => capabilities.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
  },
  (table) => [
    primaryKey({ columns: [table.capabilityId, table.locale] }),
    check("capability_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const projects = sqliteTable(
  "projects",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    slug: text("slug").notNull(),
    status: text("status", { enum: publicationStatusValues }).notNull().default("draft"),
    year: text("year").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    featured: integer("featured", { mode: "boolean" }).notNull().default(false),
    heroAssetId: text("hero_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    liveUrl: text("live_url"),
    repositoryUrl: text("repository_url"),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("projects_slug_unique").on(table.slug),
    check("projects_status_check", sql`${table.status} in ('draft', 'published', 'archived')`),
  ],
);

export const projectTranslations = sqliteTable(
  "project_translations",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    title: text("title").notNull(),
    shortSummary: text("short_summary").notNull(),
    category: text("category").notNull(),
    description: text("description").notNull(),
    highlight: text("highlight").notNull(),
    role: text("role").notNull(),
    focus: text("focus").notNull(),
    statusLabel: text("status_label").notNull(),
    orbitLabel: text("orbit_label").notNull(),
    seoTitle: text("seo_title").notNull(),
    seoDescription: text("seo_description").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.locale] }),
    check("project_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const projectSections = sqliteTable(
  "project_sections",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: sectionKindValues }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    mediaAssetId: text("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    settings: text("settings", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'`),
    ...timestamps,
  },
  (table) => [
    index("project_sections_project_order_idx").on(table.projectId, table.sortOrder),
    check(
      "project_sections_kind_check",
      sql`${table.kind} in ('text', 'media', 'gallery', 'quote', 'metrics', 'link')`,
    ),
  ],
);

export const projectSectionTranslations = sqliteTable(
  "project_section_translations",
  {
    sectionId: text("section_id")
      .notNull()
      .references(() => projectSections.id, { onDelete: "cascade" }),
    locale: text("locale", { enum: localeValues }).notNull(),
    heading: text("heading").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    caption: text("caption").notNull().default(""),
  },
  (table) => [
    primaryKey({ columns: [table.sectionId, table.locale] }),
    check("project_section_translations_locale_check", sql`${table.locale} in ('vi', 'en')`),
  ],
);

export const projectCapabilities = sqliteTable(
  "project_capabilities",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    capabilityId: text("capability_id")
      .notNull()
      .references(() => capabilities.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.capabilityId] })],
);

export const socialLinks = sqliteTable("social_links", {
  id: text("id").primaryKey().$defaultFn(newId),
  platform: text("platform").notNull(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  iconKey: text("icon_key").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  published: integer("published", { mode: "boolean" }).notNull().default(true),
  ...timestamps,
});

export type ProceduralTrackRecipe = {
  frequencies: number[];
  oscillatorTypes: Array<"sine" | "triangle">;
  detuneCents: number[];
  lowpassHz: number;
  lfoHz: number;
  lfoDepth: number;
};

export const tracks = sqliteTable(
  "tracks",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    sourceType: text("source_type", { enum: trackSourceValues }).notNull().default("procedural"),
    durationSeconds: integer("duration_seconds").notNull(),
    hue: integer("hue").notNull().default(0),
    recipe: text("recipe", { mode: "json" }).$type<ProceduralTrackRecipe>(),
    mediaAssetId: text("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("tracks_slug_unique").on(table.slug),
    check("tracks_source_type_check", sql`${table.sourceType} in ('procedural', 'media')`),
  ],
);

export const projectPlanetMappings = sqliteTable(
  "project_planet_mappings",
  {
    projectId: text("project_id")
      .primaryKey()
      .references(() => projects.id, { onDelete: "cascade" }),
    bodyKey: text("body_key", { enum: bodyKeyValues }).notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("project_planet_mappings_body_unique").on(table.bodyKey),
    check(
      "project_planet_mappings_body_key_check",
      sql`${table.bodyKey} in ('sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'ceres', 'pluto', 'solar-system-marker')`,
    ),
  ],
);

export const contactMessages = sqliteTable(
  "contact_messages",
  {
    id: text("id").primaryKey().$defaultFn(newId),
    locale: text("locale", { enum: localeValues }).notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message").notNull(),
    projectId: text("project_id").references(() => projects.id, { onDelete: "set null" }),
    status: text("status", { enum: contactStatusValues }).notNull().default("new"),
    spamScore: integer("spam_score").notNull().default(0),
    clientHash: text("client_hash").notNull(),
    sourcePath: text("source_path").notNull(),
    idempotencyKey: text("idempotency_key"),
    consentAt: integer("consent_at", { mode: "timestamp_ms" }),
    consentVersion: text("consent_version").notNull().default("2026-12-24"),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    repliedAt: integer("replied_at", { mode: "timestamp_ms" }),
    archivedAt: integer("archived_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  },
  (table) => [
    index("contact_messages_status_created_idx").on(table.status, table.createdAt),
    index("contact_messages_client_created_idx").on(table.clientHash, table.createdAt),
    uniqueIndex("contact_messages_idempotency_key_idx").on(table.idempotencyKey),
    check("contact_messages_locale_check", sql`${table.locale} in ('vi', 'en')`),
    check(
      "contact_messages_status_check",
      sql`${table.status} in ('new', 'read', 'replied', 'archived', 'spam')`,
    ),
  ],
);

export const contactRateLimits = sqliteTable(
  "contact_rate_limits",
  {
    clientHash: text("client_hash").notNull(),
    windowMinutes: integer("window_minutes").notNull(),
    windowStart: integer("window_start", { mode: "timestamp_ms" }).notNull(),
    count: integer("count").notNull().default(1),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.clientHash, table.windowMinutes, table.windowStart] })],
);

export const ephemerisRuns = sqliteTable("ephemeris_runs", {
  id: text("id").primaryKey().$defaultFn(newId),
  provider: text("provider").notNull().default("JPL Horizons"),
  status: text("status", { enum: ephemerisRunStatusValues }).notNull().default("running"),
  windowStart: integer("window_start", { mode: "timestamp_ms" }).notNull(),
  windowEnd: integer("window_end", { mode: "timestamp_ms" }).notNull(),
  queryMetadata: text("query_metadata", { mode: "json" })
    .$type<Record<string, unknown>>()
    .notNull()
    .default(sql`'{}'`),
  responseChecksum: text("response_checksum"),
  error: text("error"),
  startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull().default(nowMs),
  finishedAt: integer("finished_at", { mode: "timestamp_ms" }),
});

export const ephemerisSamples = sqliteTable(
  "ephemeris_samples",
  {
    runId: text("run_id")
      .notNull()
      .references(() => ephemerisRuns.id, { onDelete: "cascade" }),
    bodyKey: text("body_key", { enum: bodyKeyValues }).notNull(),
    originBodyKey: text("origin_body_key", { enum: bodyKeyValues }).notNull(),
    epochUtc: integer("epoch_utc", { mode: "timestamp_ms" }).notNull(),
    julianDayTdb: real("julian_day_tdb").notNull(),
    xAu: real("x_au").notNull(),
    yAu: real("y_au").notNull(),
    zAu: real("z_au").notNull(),
    vxAuPerDay: real("vx_au_per_day").notNull(),
    vyAuPerDay: real("vy_au_per_day").notNull(),
    vzAuPerDay: real("vz_au_per_day").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.bodyKey, table.epochUtc] }),
    index("ephemeris_samples_body_epoch_idx").on(table.bodyKey, table.epochUtc),
  ],
);

export type BodyKey = (typeof bodyKeyValues)[number];
export type Project = typeof projects.$inferSelect;
export type ProjectTranslation = typeof projectTranslations.$inferSelect;
export type Track = typeof tracks.$inferSelect;
export type EphemerisSample = typeof ephemerisSamples.$inferSelect;
