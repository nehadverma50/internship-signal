CREATE TABLE `candidate_profiles` (
  `id` text PRIMARY KEY NOT NULL,
  `version` integer DEFAULT 1 NOT NULL,
  `profile_json` text NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `jobs` (
  `id` text PRIMARY KEY NOT NULL,
  `provider` text NOT NULL,
  `external_id` text NOT NULL,
  `company` text NOT NULL,
  `title` text NOT NULL,
  `location` text DEFAULT '' NOT NULL,
  `workplace` text DEFAULT '' NOT NULL,
  `description` text DEFAULT '' NOT NULL,
  `apply_url` text NOT NULL,
  `description_hash` text NOT NULL,
  `match_score` integer DEFAULT 0 NOT NULL,
  `eligibility` text DEFAULT 'check' NOT NULL,
  `eligibility_note` text DEFAULT '' NOT NULL,
  `published_at` text,
  `first_seen_at` text NOT NULL,
  `last_seen_at` text NOT NULL,
  `status` text DEFAULT 'open' NOT NULL,
  `payload_json` text DEFAULT '{}' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jobs_provider_external_idx` ON `jobs` (`provider`,`external_id`);
--> statement-breakpoint
CREATE INDEX `jobs_score_seen_idx` ON `jobs` (`match_score`,`last_seen_at`);
--> statement-breakpoint
CREATE INDEX `jobs_status_idx` ON `jobs` (`status`);
--> statement-breakpoint
CREATE TABLE `discovery_runs` (
  `id` text PRIMARY KEY NOT NULL,
  `started_at` text NOT NULL,
  `completed_at` text,
  `status` text NOT NULL,
  `sources_checked` integer DEFAULT 0 NOT NULL,
  `jobs_seen` integer DEFAULT 0 NOT NULL,
  `jobs_added` integer DEFAULT 0 NOT NULL,
  `errors_json` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tailorings` (
  `id` text PRIMARY KEY NOT NULL,
  `job_id` text NOT NULL,
  `profile_version` integer NOT NULL,
  `description_hash` text NOT NULL,
  `prompt_version` text NOT NULL,
  `analysis_json` text NOT NULL,
  `resume_json` text NOT NULL,
  `status` text DEFAULT 'draft' NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tailorings_cache_idx` ON `tailorings` (`job_id`,`profile_version`,`description_hash`,`prompt_version`);
--> statement-breakpoint
CREATE TABLE `documents` (
  `id` text PRIMARY KEY NOT NULL,
  `tailoring_id` text NOT NULL,
  `r2_key` text NOT NULL,
  `filename` text NOT NULL,
  `content_hash` text NOT NULL,
  `created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `applications` (
  `id` text PRIMARY KEY NOT NULL,
  `job_id` text NOT NULL,
  `company` text NOT NULL,
  `title` text NOT NULL,
  `apply_url` text NOT NULL,
  `status` text NOT NULL,
  `applied_at` text,
  `next_action` text DEFAULT '' NOT NULL,
  `notes` text DEFAULT '' NOT NULL,
  `resume_filename` text DEFAULT '' NOT NULL,
  `created_at` text NOT NULL,
  `updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `applications_job_idx` ON `applications` (`job_id`);
--> statement-breakpoint
CREATE INDEX `applications_status_idx` ON `applications` (`status`);
--> statement-breakpoint
CREATE TABLE `application_events` (
  `id` text PRIMARY KEY NOT NULL,
  `application_id` text NOT NULL,
  `from_status` text,
  `to_status` text NOT NULL,
  `note` text DEFAULT '' NOT NULL,
  `created_at` text NOT NULL
);
