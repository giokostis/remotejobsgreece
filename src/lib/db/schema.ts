import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  boolean,
  timestamp,
  jsonb,
  numeric,
  index,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

// ============ COMPANIES ============
export const companies = pgTable(
  "companies",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 500 }).notNull(),
    nameLower: varchar("name_lower", { length: 500 }).notNull(),
    slug: varchar("slug", { length: 500 }).notNull(),
    logoUrl: text("logo_url"),
    websiteUrl: text("website_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("companies_slug_idx").on(t.slug),
    uniqueIndex("companies_name_lower_idx").on(t.nameLower),
  ]
);

// ============ CATEGORIES ============
export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    nameEn: varchar("name_en", { length: 200 }).notNull(),
    nameEl: varchar("name_el", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull(),
    parentId: integer("parent_id"),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [uniqueIndex("categories_slug_idx").on(t.slug)]
);

// ============ TAGS ============
export const tags = pgTable(
  "tags",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 200 }).notNull(),
  },
  (t) => [uniqueIndex("tags_slug_idx").on(t.slug)]
);

// ============ JOBS ============
export const jobs = pgTable(
  "jobs",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 600 }).notNull(),
    dedupHash: varchar("dedup_hash", { length: 32 }).notNull(),
    title: varchar("title", { length: 500 }).notNull(),
    titleEl: varchar("title_el", { length: 500 }),
    descriptionHtml: text("description_html"),
    descriptionText: text("description_text"),
    descriptionHtmlEl: text("description_html_el"),
    descriptionTextEl: text("description_text_el"),
    companyId: integer("company_id")
      .references(() => companies.id)
      .notNull(),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: varchar("salary_currency", { length: 10 }),
    salaryPeriod: varchar("salary_period", { length: 20 }),
    locationRaw: text("location_raw"),
    isWorldwide: boolean("is_worldwide").default(false).notNull(),
    locationRequirements: text("location_requirements").array(),
    timezoneRequirements: text("timezone_requirements"),
    jobType: varchar("job_type", { length: 50 }),
    experienceLevel: varchar("experience_level", { length: 50 }),
    applyUrl: text("apply_url").notNull(),
    status: varchar("status", { length: 20 }).default("active").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("jobs_slug_idx").on(t.slug),
    uniqueIndex("jobs_dedup_hash_idx").on(t.dedupHash),
    index("jobs_status_posted_idx").on(t.status, t.postedAt),
    index("jobs_company_id_idx").on(t.companyId),
    index("jobs_last_seen_idx").on(t.lastSeenAt),
  ]
);

// ============ JOB_CATEGORIES ============
export const jobCategories = pgTable(
  "job_categories",
  {
    jobId: integer("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    categoryId: integer("category_id")
      .references(() => categories.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.jobId, t.categoryId] }),
    index("job_categories_category_idx").on(t.categoryId),
  ]
);

// ============ JOB_TAGS ============
export const jobTags = pgTable(
  "job_tags",
  {
    jobId: integer("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    tagId: integer("tag_id")
      .references(() => tags.id, { onDelete: "cascade" })
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.jobId, t.tagId] }),
    index("job_tags_tag_idx").on(t.tagId),
  ]
);

// ============ JOB_SOURCES ============
export const jobSources = pgTable(
  "job_sources",
  {
    id: serial("id").primaryKey(),
    jobId: integer("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    sourceName: varchar("source_name", { length: 100 }).notNull(),
    sourceUrl: text("source_url"),
    sourceJobId: varchar("source_job_id", { length: 200 }),
    rawData: jsonb("raw_data"),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    isActive: boolean("is_active").default(true).notNull(),
  },
  (t) => [
    index("job_sources_job_id_idx").on(t.jobId),
    uniqueIndex("job_sources_source_unique_idx").on(t.sourceName, t.sourceJobId),
  ]
);

// ============ SCRAPER_RUNS ============
export const scraperRuns = pgTable(
  "scraper_runs",
  {
    id: serial("id").primaryKey(),
    sourceName: varchar("source_name", { length: 100 }).notNull(),
    status: varchar("status", { length: 20 }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    jobsFound: integer("jobs_found").default(0).notNull(),
    jobsNew: integer("jobs_new").default(0).notNull(),
    jobsUpdated: integer("jobs_updated").default(0).notNull(),
    jobsFailed: integer("jobs_failed").default(0).notNull(),
    errorMessage: text("error_message"),
    metadata: jsonb("metadata"),
  },
  (t) => [
    index("scraper_runs_source_started_idx").on(t.sourceName, t.startedAt),
  ]
);

// ============ RELATIONS ============
export const companiesRelations = relations(companies, ({ many }) => ({
  jobs: many(jobs),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  jobCategories: many(jobCategories),
  jobTags: many(jobTags),
  jobSources: many(jobSources),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  jobCategories: many(jobCategories),
}));

export const jobCategoriesRelations = relations(jobCategories, ({ one }) => ({
  job: one(jobs, {
    fields: [jobCategories.jobId],
    references: [jobs.id],
  }),
  category: one(categories, {
    fields: [jobCategories.categoryId],
    references: [categories.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  jobTags: many(jobTags),
}));

export const jobTagsRelations = relations(jobTags, ({ one }) => ({
  job: one(jobs, {
    fields: [jobTags.jobId],
    references: [jobs.id],
  }),
  tag: one(tags, {
    fields: [jobTags.tagId],
    references: [tags.id],
  }),
}));

export const jobSourcesRelations = relations(jobSources, ({ one }) => ({
  job: one(jobs, {
    fields: [jobSources.jobId],
    references: [jobs.id],
  }),
}));
