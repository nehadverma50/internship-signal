import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const candidateProfiles = sqliteTable("candidate_profiles", {
  id: text("id").primaryKey(),
  version: integer("version").notNull().default(1),
  profileJson: text("profile_json").notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const jobs = sqliteTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    provider: text("provider").notNull(),
    externalId: text("external_id").notNull(),
    company: text("company").notNull(),
    title: text("title").notNull(),
    location: text("location").notNull().default(""),
    workplace: text("workplace").notNull().default(""),
    description: text("description").notNull().default(""),
    applyUrl: text("apply_url").notNull(),
    descriptionHash: text("description_hash").notNull(),
    matchScore: integer("match_score").notNull().default(0),
    eligibility: text("eligibility").notNull().default("check"),
    eligibilityNote: text("eligibility_note").notNull().default(""),
    publishedAt: text("published_at"),
    firstSeenAt: text("first_seen_at").notNull(),
    lastSeenAt: text("last_seen_at").notNull(),
    status: text("status").notNull().default("open"),
    payloadJson: text("payload_json").notNull().default("{}"),
  },
  (table) => [
    uniqueIndex("jobs_provider_external_idx").on(table.provider, table.externalId),
    index("jobs_score_seen_idx").on(table.matchScore, table.lastSeenAt),
    index("jobs_status_idx").on(table.status),
  ],
);

export const discoveryRuns = sqliteTable("discovery_runs", {
  id: text("id").primaryKey(),
  startedAt: text("started_at").notNull(),
  completedAt: text("completed_at"),
  status: text("status").notNull(),
  sourcesChecked: integer("sources_checked").notNull().default(0),
  jobsSeen: integer("jobs_seen").notNull().default(0),
  jobsAdded: integer("jobs_added").notNull().default(0),
  errorsJson: text("errors_json").notNull().default("[]"),
});

export const tailorings = sqliteTable(
  "tailorings",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id").notNull(),
    profileVersion: integer("profile_version").notNull(),
    descriptionHash: text("description_hash").notNull(),
    promptVersion: text("prompt_version").notNull(),
    analysisJson: text("analysis_json").notNull(),
    resumeJson: text("resume_json").notNull(),
    status: text("status").notNull().default("draft"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("tailorings_cache_idx").on(table.jobId, table.profileVersion, table.descriptionHash, table.promptVersion)],
);

export const documents = sqliteTable("documents", {
  id: text("id").primaryKey(),
  tailoringId: text("tailoring_id").notNull(),
  r2Key: text("r2_key").notNull(),
  filename: text("filename").notNull(),
  contentHash: text("content_hash").notNull(),
  createdAt: text("created_at").notNull(),
});

export const applications = sqliteTable(
  "applications",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id").notNull(),
    company: text("company").notNull(),
    title: text("title").notNull(),
    applyUrl: text("apply_url").notNull(),
    status: text("status").notNull(),
    appliedAt: text("applied_at"),
    nextAction: text("next_action").notNull().default(""),
    notes: text("notes").notNull().default(""),
    resumeFilename: text("resume_filename").notNull().default(""),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("applications_job_idx").on(table.jobId), index("applications_status_idx").on(table.status)],
);

export const applicationEvents = sqliteTable("application_events", {
  id: text("id").primaryKey(),
  applicationId: text("application_id").notNull(),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  note: text("note").notNull().default(""),
  createdAt: text("created_at").notNull(),
});
