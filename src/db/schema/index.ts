import {
  bigint,
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const localeEnum = pgEnum("locale", ["vi", "en"]);
export const publicationStatusEnum = pgEnum("publication_status", [
  "draft",
  "published",
  "archived",
]);
export const capabilityKindEnum = pgEnum("capability_kind", ["skill", "technology"]);
export const sectionKindEnum = pgEnum("project_section_kind", [
  "text",
  "media",
  "gallery",
  "quote",
  "metrics",
  "link",
]);
export const trackSourceEnum = pgEnum("track_source", ["procedural", "media"]);
export const mediaStatusEnum = pgEnum("media_status", ["pending", "ready", "deleted"]);
export const contactStatusEnum = pgEnum("contact_status", [
  "new",
  "read",
  "replied",
  "archived",
  "spam",
]);
export const ephemerisRunStatusEnum = pgEnum("ephemeris_run_status", [
  "running",
  "succeeded",
  "failed",
]);
export const bodyKeyEnum = pgEnum("celestial_body_key", [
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
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    objectKey: text("object_key").notNull(),
    bucket: text("bucket").notNull(),
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: bigint("byte_size", { mode: "number" }).notNull(),
    checksumSha256: text("checksum_sha256"),
    width: integer("width"),
    height: integer("height"),
    durationSeconds: integer("duration_seconds"),
    status: mediaStatusEnum("status").notNull().default("pending"),
    publicUrl: text("public_url"),
    ...timestamps,
  },
  (table) => [uniqueIndex("media_assets_object_key_unique").on(table.objectKey)],
);

export const mediaAssetTranslations = pgTable(
  "media_asset_translations",
  {
    mediaAssetId: uuid("media_asset_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    altText: text("alt_text").notNull().default(""),
    caption: text("caption").notNull().default(""),
  },
  (table) => [primaryKey({ columns: [table.mediaAssetId, table.locale] })],
);

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  location: text("location").notNull(),
  timezone: text("timezone").notNull(),
  avatarAssetId: uuid("avatar_asset_id").references(() => mediaAssets.id, {
    onDelete: "set null",
  }),
  acceptingWork: boolean("accepting_work").notNull().default(true),
  ...timestamps,
});

export const profileTranslations = pgTable(
  "profile_translations",
  {
    profileId: uuid("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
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
  (table) => [primaryKey({ columns: [table.profileId, table.locale] })],
);

export const aboutPages = pgTable("about_pages", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  ...timestamps,
});

export const aboutTranslations = pgTable(
  "about_translations",
  {
    aboutPageId: uuid("about_page_id")
      .notNull()
      .references(() => aboutPages.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    eyebrow: text("eyebrow").notNull(),
    heading: text("heading").notNull(),
    lead: text("lead").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    quote: text("quote").notNull(),
  },
  (table) => [primaryKey({ columns: [table.aboutPageId, table.locale] })],
);

export const aboutStats = pgTable("about_stats", {
  id: uuid("id").primaryKey().defaultRandom(),
  aboutPageId: uuid("about_page_id")
    .notNull()
    .references(() => aboutPages.id, { onDelete: "cascade" }),
  value: text("value").notNull(),
  labelVi: text("label_vi").notNull(),
  labelEn: text("label_en").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const capabilities = pgTable(
  "capabilities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    kind: capabilityKindEnum("kind").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(true),
    ...timestamps,
  },
  (table) => [uniqueIndex("capabilities_slug_unique").on(table.slug)],
);

export const capabilityTranslations = pgTable(
  "capability_translations",
  {
    capabilityId: uuid("capability_id")
      .notNull()
      .references(() => capabilities.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
  },
  (table) => [primaryKey({ columns: [table.capabilityId, table.locale] })],
);

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    status: publicationStatusEnum("status").notNull().default("draft"),
    year: text("year").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    featured: boolean("featured").notNull().default(false),
    heroAssetId: uuid("hero_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    liveUrl: text("live_url"),
    repositoryUrl: text("repository_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [uniqueIndex("projects_slug_unique").on(table.slug)],
);

export const projectTranslations = pgTable(
  "project_translations",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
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
  (table) => [primaryKey({ columns: [table.projectId, table.locale] })],
);

export const projectSections = pgTable(
  "project_sections",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    kind: sectionKindEnum("kind").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
    ...timestamps,
  },
  (table) => [index("project_sections_project_order_idx").on(table.projectId, table.sortOrder)],
);

export const projectSectionTranslations = pgTable(
  "project_section_translations",
  {
    sectionId: uuid("section_id")
      .notNull()
      .references(() => projectSections.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    heading: text("heading").notNull().default(""),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    caption: text("caption").notNull().default(""),
  },
  (table) => [primaryKey({ columns: [table.sectionId, table.locale] })],
);

export const projectCapabilities = pgTable(
  "project_capabilities",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    capabilityId: uuid("capability_id")
      .notNull()
      .references(() => capabilities.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.projectId, table.capabilityId] })],
);

export const socialLinks = pgTable("social_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  platform: text("platform").notNull(),
  label: text("label").notNull(),
  url: text("url").notNull(),
  iconKey: text("icon_key").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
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

export const tracks = pgTable(
  "tracks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    sourceType: trackSourceEnum("source_type").notNull().default("procedural"),
    durationSeconds: integer("duration_seconds").notNull(),
    hue: integer("hue").notNull().default(0),
    recipe: jsonb("recipe").$type<ProceduralTrackRecipe>(),
    mediaAssetId: uuid("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    published: boolean("published").notNull().default(true),
    ...timestamps,
  },
  (table) => [uniqueIndex("tracks_slug_unique").on(table.slug)],
);

export const projectPlanetMappings = pgTable(
  "project_planet_mappings",
  {
    projectId: uuid("project_id")
      .primaryKey()
      .references(() => projects.id, { onDelete: "cascade" }),
    bodyKey: bodyKeyEnum("body_key").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [uniqueIndex("project_planet_mappings_body_unique").on(table.bodyKey)],
);

export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    locale: localeEnum("locale").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    message: text("message").notNull(),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "set null" }),
    status: contactStatusEnum("status").notNull().default("new"),
    spamScore: integer("spam_score").notNull().default(0),
    clientHash: text("client_hash").notNull(),
    sourcePath: text("source_path").notNull(),
    idempotencyKey: text("idempotency_key"),
    readAt: timestamp("read_at", { withTimezone: true }),
    repliedAt: timestamp("replied_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("contact_messages_status_created_idx").on(table.status, table.createdAt),
    index("contact_messages_client_created_idx").on(table.clientHash, table.createdAt),
    uniqueIndex("contact_messages_idempotency_key_idx").on(table.idempotencyKey),
  ],
);

export const contactRateLimits = pgTable(
  "contact_rate_limits",
  {
    clientHash: text("client_hash").notNull(),
    windowMinutes: integer("window_minutes").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").notNull().default(1),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.clientHash, table.windowMinutes, table.windowStart] })],
);

export const ephemerisRuns = pgTable("ephemeris_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull().default("JPL Horizons"),
  status: ephemerisRunStatusEnum("status").notNull().default("running"),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  windowEnd: timestamp("window_end", { withTimezone: true }).notNull(),
  queryMetadata: jsonb("query_metadata").$type<Record<string, unknown>>().notNull().default({}),
  responseChecksum: text("response_checksum"),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const ephemerisSamples = pgTable(
  "ephemeris_samples",
  {
    runId: uuid("run_id")
      .notNull()
      .references(() => ephemerisRuns.id, { onDelete: "cascade" }),
    bodyKey: bodyKeyEnum("body_key").notNull(),
    originBodyKey: bodyKeyEnum("origin_body_key").notNull(),
    epochUtc: timestamp("epoch_utc", { withTimezone: true }).notNull(),
    julianDayTdb: doublePrecision("julian_day_tdb").notNull(),
    xAu: doublePrecision("x_au").notNull(),
    yAu: doublePrecision("y_au").notNull(),
    zAu: doublePrecision("z_au").notNull(),
    vxAuPerDay: doublePrecision("vx_au_per_day").notNull(),
    vyAuPerDay: doublePrecision("vy_au_per_day").notNull(),
    vzAuPerDay: doublePrecision("vz_au_per_day").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.bodyKey, table.epochUtc] }),
    index("ephemeris_samples_body_epoch_idx").on(table.bodyKey, table.epochUtc),
  ],
);

export type BodyKey = (typeof bodyKeyEnum.enumValues)[number];
export type Project = typeof projects.$inferSelect;
export type ProjectTranslation = typeof projectTranslations.$inferSelect;
export type Track = typeof tracks.$inferSelect;
export type EphemerisSample = typeof ephemerisSamples.$inferSelect;
