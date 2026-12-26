ALTER TABLE `contact_messages` ADD `consent_at` integer;--> statement-breakpoint
ALTER TABLE `contact_messages` ADD `consent_version` text DEFAULT '2026-12-24' NOT NULL;