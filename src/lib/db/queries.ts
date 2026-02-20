import { db } from "./index";
import {
  companies,
  jobs,
  categories,
  jobCategories,
  jobSources,
  jobTags,
  tags,
} from "./schema";
import { eq, and, desc, sql, count, ilike, or } from "drizzle-orm";
import type { Locale } from "@/i18n/routing";

export type JobWithCompany = {
  id: number;
  slug: string;
  title: string;
  titleEl: string | null;
  descriptionHtml: string | null;
  descriptionText: string | null;
  descriptionHtmlEl: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryPeriod: string | null;
  locationRaw: string | null;
  isWorldwide: boolean;
  jobType: string | null;
  experienceLevel: string | null;
  applyUrl: string;
  postedAt: Date | null;
  company: {
    id: number;
    name: string;
    slug: string;
    logoUrl: string | null;
  };
};

export type JobFilters = {
  categorySlug?: string;
  jobType?: string;
  experienceLevel?: string;
};

export async function getLatestJobs(
  limit = 20,
  offset = 0,
  filters?: JobFilters
): Promise<JobWithCompany[]> {
  const conditions = [eq(jobs.status, "active")];

  if (filters?.jobType) {
    conditions.push(eq(jobs.jobType, filters.jobType));
  }
  if (filters?.experienceLevel) {
    conditions.push(eq(jobs.experienceLevel, filters.experienceLevel));
  }

  let query = db
    .select({
      id: jobs.id,
      slug: jobs.slug,
      title: jobs.title,
      titleEl: jobs.titleEl,
      descriptionHtml: jobs.descriptionHtml,
      descriptionText: jobs.descriptionText,
      descriptionHtmlEl: jobs.descriptionHtmlEl,
      salaryMin: jobs.salaryMin,
      salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency,
      salaryPeriod: jobs.salaryPeriod,
      locationRaw: jobs.locationRaw,
      isWorldwide: jobs.isWorldwide,
      jobType: jobs.jobType,
      experienceLevel: jobs.experienceLevel,
      applyUrl: jobs.applyUrl,
      postedAt: jobs.postedAt,
      company: {
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        logoUrl: companies.logoUrl,
      },
    })
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(...conditions))
    .orderBy(desc(jobs.postedAt), desc(jobs.createdAt))
    .limit(limit)
    .offset(offset);

  if (filters?.categorySlug) {
    query = db
      .select({
        id: jobs.id,
        slug: jobs.slug,
        title: jobs.title,
        titleEl: jobs.titleEl,
        descriptionHtml: jobs.descriptionHtml,
        descriptionText: jobs.descriptionText,
        descriptionHtmlEl: jobs.descriptionHtmlEl,
        salaryMin: jobs.salaryMin,
        salaryMax: jobs.salaryMax,
        salaryCurrency: jobs.salaryCurrency,
        salaryPeriod: jobs.salaryPeriod,
        locationRaw: jobs.locationRaw,
        isWorldwide: jobs.isWorldwide,
        jobType: jobs.jobType,
        experienceLevel: jobs.experienceLevel,
        applyUrl: jobs.applyUrl,
        postedAt: jobs.postedAt,
        company: {
          id: companies.id,
          name: companies.name,
          slug: companies.slug,
          logoUrl: companies.logoUrl,
        },
      })
      .from(jobs)
      .innerJoin(companies, eq(jobs.companyId, companies.id))
      .innerJoin(jobCategories, eq(jobs.id, jobCategories.jobId))
      .innerJoin(categories, eq(jobCategories.categoryId, categories.id))
      .where(
        and(eq(categories.slug, filters.categorySlug), ...conditions)
      )
      .orderBy(desc(jobs.postedAt), desc(jobs.createdAt))
      .limit(limit)
      .offset(offset);
  }

  return query;
}

export async function searchJobs(
  query: string,
  locale: Locale,
  filters: JobFilters,
  limit = 20,
  offset = 0
): Promise<JobWithCompany[]> {
  const tsConfig = locale === "el" ? "simple" : "english";
  const searchColumn =
    locale === "el" ? "search_vector_el" : "search_vector_en";

  const conditions = [
    eq(jobs.status, "active"),
    sql`${sql.raw(searchColumn)} @@ plainto_tsquery(${tsConfig}, ${query})`,
  ];

  if (filters.jobType) {
    conditions.push(eq(jobs.jobType, filters.jobType));
  }
  if (filters.experienceLevel) {
    conditions.push(eq(jobs.experienceLevel, filters.experienceLevel));
  }

  const baseQuery = db
    .select({
      id: jobs.id,
      slug: jobs.slug,
      title: jobs.title,
      titleEl: jobs.titleEl,
      descriptionHtml: jobs.descriptionHtml,
      descriptionText: jobs.descriptionText,
      descriptionHtmlEl: jobs.descriptionHtmlEl,
      salaryMin: jobs.salaryMin,
      salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency,
      salaryPeriod: jobs.salaryPeriod,
      locationRaw: jobs.locationRaw,
      isWorldwide: jobs.isWorldwide,
      jobType: jobs.jobType,
      experienceLevel: jobs.experienceLevel,
      applyUrl: jobs.applyUrl,
      postedAt: jobs.postedAt,
      company: {
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        logoUrl: companies.logoUrl,
      },
    })
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(and(...conditions))
    .orderBy(
      sql`ts_rank(${sql.raw(searchColumn)}, plainto_tsquery(${tsConfig}, ${query})) DESC`
    )
    .limit(limit)
    .offset(offset);

  return baseQuery;
}

export async function getJobBySlug(slug: string) {
  const result = await db
    .select({
      id: jobs.id,
      slug: jobs.slug,
      title: jobs.title,
      titleEl: jobs.titleEl,
      descriptionHtml: jobs.descriptionHtml,
      descriptionText: jobs.descriptionText,
      descriptionHtmlEl: jobs.descriptionHtmlEl,
      salaryMin: jobs.salaryMin,
      salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency,
      salaryPeriod: jobs.salaryPeriod,
      locationRaw: jobs.locationRaw,
      isWorldwide: jobs.isWorldwide,
      jobType: jobs.jobType,
      experienceLevel: jobs.experienceLevel,
      applyUrl: jobs.applyUrl,
      status: jobs.status,
      postedAt: jobs.postedAt,
      company: {
        id: companies.id,
        name: companies.name,
        slug: companies.slug,
        logoUrl: companies.logoUrl,
        websiteUrl: companies.websiteUrl,
      },
    })
    .from(jobs)
    .innerJoin(companies, eq(jobs.companyId, companies.id))
    .where(eq(jobs.slug, slug))
    .limit(1);

  if (result.length === 0) return null;

  const job = result[0];

  // Fetch sources
  const sources = await db
    .select({
      sourceName: jobSources.sourceName,
      sourceUrl: jobSources.sourceUrl,
    })
    .from(jobSources)
    .where(eq(jobSources.jobId, job.id));

  // Fetch categories
  const jobCats = await db
    .select({
      nameEn: categories.nameEn,
      nameEl: categories.nameEl,
      slug: categories.slug,
    })
    .from(jobCategories)
    .innerJoin(categories, eq(jobCategories.categoryId, categories.id))
    .where(eq(jobCategories.jobId, job.id));

  // Fetch tags
  const jobTagsList = await db
    .select({ name: tags.name, slug: tags.slug })
    .from(jobTags)
    .innerJoin(tags, eq(jobTags.tagId, tags.id))
    .where(eq(jobTags.jobId, job.id));

  return { ...job, sources, categories: jobCats, tags: jobTagsList };
}

export async function getCategories() {
  const result = await db
    .select({
      id: categories.id,
      nameEn: categories.nameEn,
      nameEl: categories.nameEl,
      slug: categories.slug,
      sortOrder: categories.sortOrder,
      jobCount: count(jobCategories.jobId),
    })
    .from(categories)
    .leftJoin(jobCategories, eq(categories.id, jobCategories.categoryId))
    .leftJoin(
      jobs,
      and(eq(jobCategories.jobId, jobs.id), eq(jobs.status, "active"))
    )
    .groupBy(categories.id)
    .orderBy(categories.sortOrder);

  return result;
}

export async function getTotalActiveJobCount(): Promise<number> {
  const result = await db
    .select({ count: count() })
    .from(jobs)
    .where(eq(jobs.status, "active"));
  return result[0].count;
}
