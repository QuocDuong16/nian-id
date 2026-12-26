CREATE TABLE `about_pages` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `about_stats` (
	`id` text PRIMARY KEY NOT NULL,
	`about_page_id` text NOT NULL,
	`value` text NOT NULL,
	`label_vi` text NOT NULL,
	`label_en` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`about_page_id`) REFERENCES `about_pages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `about_translations` (
	`about_page_id` text NOT NULL,
	`locale` text NOT NULL,
	`eyebrow` text NOT NULL,
	`heading` text NOT NULL,
	`lead` text NOT NULL,
	`body_markdown` text NOT NULL,
	`quote` text NOT NULL,
	PRIMARY KEY(`about_page_id`, `locale`),
	FOREIGN KEY (`about_page_id`) REFERENCES `about_pages`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "about_translations_locale_check" CHECK("about_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `capabilities` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`kind` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`published` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "capabilities_kind_check" CHECK("capabilities"."kind" in ('skill', 'technology'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `capabilities_slug_unique` ON `capabilities` (`slug`);--> statement-breakpoint
CREATE TABLE `capability_translations` (
	`capability_id` text NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	PRIMARY KEY(`capability_id`, `locale`),
	FOREIGN KEY (`capability_id`) REFERENCES `capabilities`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "capability_translations_locale_check" CHECK("capability_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `contact_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`locale` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`message` text NOT NULL,
	`project_id` text,
	`status` text DEFAULT 'new' NOT NULL,
	`spam_score` integer DEFAULT 0 NOT NULL,
	`client_hash` text NOT NULL,
	`source_path` text NOT NULL,
	`idempotency_key` text,
	`read_at` integer,
	`replied_at` integer,
	`archived_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "contact_messages_locale_check" CHECK("contact_messages"."locale" in ('vi', 'en')),
	CONSTRAINT "contact_messages_status_check" CHECK("contact_messages"."status" in ('new', 'read', 'replied', 'archived', 'spam'))
);
--> statement-breakpoint
CREATE INDEX `contact_messages_status_created_idx` ON `contact_messages` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `contact_messages_client_created_idx` ON `contact_messages` (`client_hash`,`created_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `contact_messages_idempotency_key_idx` ON `contact_messages` (`idempotency_key`);--> statement-breakpoint
CREATE TABLE `contact_rate_limits` (
	`client_hash` text NOT NULL,
	`window_minutes` integer NOT NULL,
	`window_start` integer NOT NULL,
	`count` integer DEFAULT 1 NOT NULL,
	`expires_at` integer NOT NULL,
	PRIMARY KEY(`client_hash`, `window_minutes`, `window_start`)
);
--> statement-breakpoint
CREATE TABLE `ephemeris_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`provider` text DEFAULT 'JPL Horizons' NOT NULL,
	`status` text DEFAULT 'running' NOT NULL,
	`window_start` integer NOT NULL,
	`window_end` integer NOT NULL,
	`query_metadata` text DEFAULT '{}' NOT NULL,
	`response_checksum` text,
	`error` text,
	`started_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`finished_at` integer
);
--> statement-breakpoint
CREATE TABLE `ephemeris_samples` (
	`run_id` text NOT NULL,
	`body_key` text NOT NULL,
	`origin_body_key` text NOT NULL,
	`epoch_utc` integer NOT NULL,
	`julian_day_tdb` real NOT NULL,
	`x_au` real NOT NULL,
	`y_au` real NOT NULL,
	`z_au` real NOT NULL,
	`vx_au_per_day` real NOT NULL,
	`vy_au_per_day` real NOT NULL,
	`vz_au_per_day` real NOT NULL,
	PRIMARY KEY(`run_id`, `body_key`, `epoch_utc`),
	FOREIGN KEY (`run_id`) REFERENCES `ephemeris_runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ephemeris_samples_body_epoch_idx` ON `ephemeris_samples` (`body_key`,`epoch_utc`);--> statement-breakpoint
CREATE TABLE `media_asset_translations` (
	`media_asset_id` text NOT NULL,
	`locale` text NOT NULL,
	`alt_text` text DEFAULT '' NOT NULL,
	`caption` text DEFAULT '' NOT NULL,
	PRIMARY KEY(`media_asset_id`, `locale`),
	FOREIGN KEY (`media_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "media_asset_translations_locale_check" CHECK("media_asset_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`object_key` text NOT NULL,
	`bucket` text NOT NULL,
	`original_name` text NOT NULL,
	`mime_type` text NOT NULL,
	`byte_size` integer NOT NULL,
	`checksum_sha256` text,
	`width` integer,
	`height` integer,
	`duration_seconds` integer,
	`status` text DEFAULT 'pending' NOT NULL,
	`public_url` text,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	CONSTRAINT "media_assets_status_check" CHECK("media_assets"."status" in ('pending', 'ready', 'deleted'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_assets_object_key_unique` ON `media_assets` (`object_key`);--> statement-breakpoint
CREATE TABLE `profile_translations` (
	`profile_id` text NOT NULL,
	`locale` text NOT NULL,
	`display_name` text NOT NULL,
	`professional_title` text NOT NULL,
	`availability_label` text NOT NULL,
	`hero_eyebrow` text NOT NULL,
	`hero_title` text NOT NULL,
	`hero_accent` text NOT NULL,
	`hero_intro` text NOT NULL,
	`seo_title` text NOT NULL,
	`seo_description` text NOT NULL,
	PRIMARY KEY(`profile_id`, `locale`),
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "profile_translations_locale_check" CHECK("profile_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`location` text NOT NULL,
	`timezone` text NOT NULL,
	`avatar_asset_id` text,
	`accepting_work` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`avatar_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `project_capabilities` (
	`project_id` text NOT NULL,
	`capability_id` text NOT NULL,
	PRIMARY KEY(`project_id`, `capability_id`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`capability_id`) REFERENCES `capabilities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `project_planet_mappings` (
	`project_id` text PRIMARY KEY NOT NULL,
	`body_key` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "project_planet_mappings_body_key_check" CHECK("project_planet_mappings"."body_key" in ('sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'ceres', 'pluto', 'solar-system-marker'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `project_planet_mappings_body_unique` ON `project_planet_mappings` (`body_key`);--> statement-breakpoint
CREATE TABLE `project_section_translations` (
	`section_id` text NOT NULL,
	`locale` text NOT NULL,
	`heading` text DEFAULT '' NOT NULL,
	`body_markdown` text DEFAULT '' NOT NULL,
	`caption` text DEFAULT '' NOT NULL,
	PRIMARY KEY(`section_id`, `locale`),
	FOREIGN KEY (`section_id`) REFERENCES `project_sections`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "project_section_translations_locale_check" CHECK("project_section_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `project_sections` (
	`id` text PRIMARY KEY NOT NULL,
	`project_id` text NOT NULL,
	`kind` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`media_asset_id` text,
	`settings` text DEFAULT '{}' NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "project_sections_kind_check" CHECK("project_sections"."kind" in ('text', 'media', 'gallery', 'quote', 'metrics', 'link'))
);
--> statement-breakpoint
CREATE INDEX `project_sections_project_order_idx` ON `project_sections` (`project_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `project_translations` (
	`project_id` text NOT NULL,
	`locale` text NOT NULL,
	`title` text NOT NULL,
	`short_summary` text NOT NULL,
	`category` text NOT NULL,
	`description` text NOT NULL,
	`highlight` text NOT NULL,
	`role` text NOT NULL,
	`focus` text NOT NULL,
	`status_label` text NOT NULL,
	`orbit_label` text NOT NULL,
	`seo_title` text NOT NULL,
	`seo_description` text NOT NULL,
	PRIMARY KEY(`project_id`, `locale`),
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "project_translations_locale_check" CHECK("project_translations"."locale" in ('vi', 'en'))
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`year` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`hero_asset_id` text,
	`live_url` text,
	`repository_url` text,
	`published_at` integer,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`hero_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "projects_status_check" CHECK("projects"."status" in ('draft', 'published', 'archived'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `projects_slug_unique` ON `projects` (`slug`);--> statement-breakpoint
CREATE TABLE `social_links` (
	`id` text PRIMARY KEY NOT NULL,
	`platform` text NOT NULL,
	`label` text NOT NULL,
	`url` text NOT NULL,
	`icon_key` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`published` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tracks` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`artist` text NOT NULL,
	`source_type` text DEFAULT 'procedural' NOT NULL,
	`duration_seconds` integer NOT NULL,
	`hue` integer DEFAULT 0 NOT NULL,
	`recipe` text,
	`media_asset_id` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`published` integer DEFAULT true NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`media_asset_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "tracks_source_type_check" CHECK("tracks"."source_type" in ('procedural', 'media'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tracks_slug_unique` ON `tracks` (`slug`);