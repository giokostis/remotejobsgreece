import { db } from "@/lib/db";
import {
  companies,
  jobs,
  jobSources,
  jobCategories,
  tags,
  jobTags,
  categories,
  scraperRuns,
} from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { generateDedupHash } from "@/lib/utils/dedup";
import { generateSlug, generateJobSlug } from "@/lib/utils/slug";
import { mapCategory } from "@/lib/utils/category-mapper";
import { RemoteOkScraper } from "./remoteok";
import { RemotiveScraper } from "./remotive";
import { HimalayasScraper } from "./himalayas";
import { ArbeitnowScraper } from "./arbeitnow";
import { JobicyScraper } from "./jobicy";
import type { RawJob, ScraperResult } from "./types";

const SCRAPERS = [
  new RemoteOkScraper(),
  new RemotiveScraper(),
  new HimalayasScraper(),
  new ArbeitnowScraper(),
  new JobicyScraper(),
];

export async function runAllScrapers(): Promise<{
  results: { source: string; status: string; found: number; new: number; updated: number; failed: number }[];
}> {
  const summary: { source: string; status: string; found: number; new: number; updated: number; failed: number }[] = [];

  // Run all scrapers concurrently with individual timeouts
  const results = await Promise.allSettled(
    SCRAPERS.map((scraper) =>
      Promise.race([
        scraper.scrape(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`${scraper.sourceName} timed out after 15s`)),
            15000
          )
        ),
      ])
    )
  );

  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const sourceName = SCRAPERS[i].sourceName;

    if (result.status === "rejected") {
      console.error(`Scraper ${sourceName} failed:`, result.reason);
      await logScraperRun(sourceName, "failed", 0, 0, 0, 0, String(result.reason));
      summary.push({ source: sourceName, status: "failed", found: 0, new: 0, updated: 0, failed: 0 });
      continue;
    }

    try {
      const stats = await processScraperResult(result.value);
      await logScraperRun(
        sourceName,
        "completed",
        stats.found,
        stats.new,
        stats.updated,
        stats.failed
      );
      summary.push({ source: sourceName, status: "completed", ...stats });
    } catch (e) {
      console.error(`Failed to process ${sourceName} results:`, e);
      await logScraperRun(sourceName, "failed", 0, 0, 0, 0, String(e));
      summary.push({ source: sourceName, status: "failed", found: 0, new: 0, updated: 0, failed: 0 });
    }
  }

  // Expire old jobs not seen in 30 days
  await db
    .update(jobs)
    .set({ status: "expired", updatedAt: new Date() })
    .where(
      and(
        eq(jobs.status, "active"),
        sql`${jobs.lastSeenAt} < NOW() - INTERVAL '30 days'`
      )
    );

  return { results: summary };
}

async function processScraperResult(result: ScraperResult) {
  let jobsNew = 0;
  let jobsUpdated = 0;
  let jobsFailed = 0;

  // Pre-fetch all categories for mapping
  const allCategories = await db
    .select({ id: categories.id, slug: categories.slug })
    .from(categories);
  const categoryMap = new Map(allCategories.map((c) => [c.slug, c.id]));

  for (const rawJob of result.jobs) {
    try {
      if (!rawJob.title || !rawJob.companyName || !rawJob.applyUrl) {
        jobsFailed++;
        continue;
      }

      // 1. Upsert company
      const companySlug = generateSlug(rawJob.companyName);
      const companyNameLower = rawJob.companyName.toLowerCase().trim();

      let companyId: number;
      const existingCompany = await db
        .select({ id: companies.id })
        .from(companies)
        .where(eq(companies.nameLower, companyNameLower))
        .limit(1);

      if (existingCompany.length > 0) {
        companyId = existingCompany[0].id;
        if (rawJob.companyLogo) {
          await db
            .update(companies)
            .set({ logoUrl: rawJob.companyLogo, updatedAt: new Date() })
            .where(eq(companies.id, companyId));
        }
      } else {
        const [newCompany] = await db
          .insert(companies)
          .values({
            name: rawJob.companyName.trim(),
            nameLower: companyNameLower,
            slug: companySlug,
            logoUrl: rawJob.companyLogo,
          })
          .returning({ id: companies.id });
        companyId = newCompany.id;
      }

      // 2. Check dedup
      const dedupHash = generateDedupHash(rawJob.companyName, rawJob.title);
      const existing = await db
        .select({ id: jobs.id })
        .from(jobs)
        .where(eq(jobs.dedupHash, dedupHash))
        .limit(1);

      if (existing.length > 0) {
        // Update lastSeenAt
        await db
          .update(jobs)
          .set({ lastSeenAt: new Date(), updatedAt: new Date(), status: "active" })
          .where(eq(jobs.id, existing[0].id));

        // Upsert job_source
        await upsertJobSource(existing[0].id, result.sourceName, rawJob);
        jobsUpdated++;
      } else {
        // 3. Insert new job
        const descriptionText =
          rawJob.descriptionIsHtml && rawJob.description
            ? rawJob.description
                .replace(/<[^>]*>/g, " ")
                .replace(/&nbsp;/g, " ")
                .replace(/&amp;/g, "&")
                .replace(/\s+/g, " ")
                .trim()
            : rawJob.description;

        const [newJob] = await db
          .insert(jobs)
          .values({
            slug: "temp-" + dedupHash.slice(0, 8),
            dedupHash,
            title: rawJob.title.slice(0, 500),
            descriptionHtml: rawJob.descriptionIsHtml
              ? rawJob.description
              : undefined,
            descriptionText: descriptionText?.slice(0, 50000),
            companyId,
            salaryMin: rawJob.salaryMin,
            salaryMax: rawJob.salaryMax,
            salaryCurrency: rawJob.salaryCurrency,
            salaryPeriod: rawJob.salaryPeriod,
            locationRaw: rawJob.locationRaw,
            isWorldwide: rawJob.isWorldwide ?? false,
            locationRequirements: rawJob.locationRequirements,
            timezoneRequirements: rawJob.timezoneRequirements,
            jobType: rawJob.jobType,
            experienceLevel: rawJob.experienceLevel,
            applyUrl: rawJob.applyUrl,
            status: "active",
            postedAt: rawJob.postedAt,
            firstSeenAt: new Date(),
            lastSeenAt: new Date(),
          })
          .returning({ id: jobs.id });

        // Update slug with actual ID
        const jobSlug = generateJobSlug(
          rawJob.companyName,
          rawJob.title,
          newJob.id
        );
        await db
          .update(jobs)
          .set({ slug: jobSlug })
          .where(eq(jobs.id, newJob.id));

        // 4. Insert job_source
        await upsertJobSource(newJob.id, result.sourceName, rawJob);

        // 5. Map and insert categories
        const categorySlug = rawJob.category
          ? mapCategory(rawJob.category)
          : rawJob.tags && rawJob.tags.length > 0
            ? mapCategory(rawJob.tags[0])
            : null;

        if (categorySlug && categoryMap.has(categorySlug)) {
          await db
            .insert(jobCategories)
            .values({
              jobId: newJob.id,
              categoryId: categoryMap.get(categorySlug)!,
            })
            .onConflictDoNothing();
        }

        // 6. Insert tags (max 10)
        if (rawJob.tags && rawJob.tags.length > 0) {
          for (const tagName of rawJob.tags.slice(0, 10)) {
            try {
              const tagSlug = generateSlug(tagName);
              if (!tagSlug) continue;

              // Upsert tag
              let tagId: number;
              const existingTag = await db
                .select({ id: tags.id })
                .from(tags)
                .where(eq(tags.slug, tagSlug))
                .limit(1);

              if (existingTag.length > 0) {
                tagId = existingTag[0].id;
              } else {
                const [newTag] = await db
                  .insert(tags)
                  .values({ name: tagName.slice(0, 200), slug: tagSlug })
                  .returning({ id: tags.id });
                tagId = newTag.id;
              }

              await db
                .insert(jobTags)
                .values({ jobId: newJob.id, tagId })
                .onConflictDoNothing();
            } catch {
              // Tag insertion failures are non-critical
            }
          }
        }

        jobsNew++;
      }
    } catch (e) {
      jobsFailed++;
      console.error(`Failed to process job "${rawJob.title}":`, e);
    }
  }

  return {
    found: result.jobs.length,
    new: jobsNew,
    updated: jobsUpdated,
    failed: jobsFailed,
  };
}

async function upsertJobSource(
  jobId: number,
  sourceName: string,
  rawJob: RawJob
) {
  const existing = await db
    .select({ id: jobSources.id })
    .from(jobSources)
    .where(
      and(
        eq(jobSources.sourceName, sourceName),
        eq(jobSources.sourceJobId, rawJob.sourceId)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(jobSources)
      .set({ lastSeenAt: new Date(), isActive: true })
      .where(eq(jobSources.id, existing[0].id));
  } else {
    await db.insert(jobSources).values({
      jobId,
      sourceName,
      sourceUrl: rawJob.sourceUrl,
      sourceJobId: rawJob.sourceId,
      rawData: rawJob.rawData,
      firstSeenAt: new Date(),
      lastSeenAt: new Date(),
      isActive: true,
    });
  }
}

async function logScraperRun(
  sourceName: string,
  status: string,
  found: number,
  jobsNew: number,
  updated: number,
  failed: number,
  errorMessage?: string
) {
  await db.insert(scraperRuns).values({
    sourceName,
    status,
    startedAt: new Date(),
    completedAt: new Date(),
    jobsFound: found,
    jobsNew,
    jobsUpdated: updated,
    jobsFailed: failed,
    errorMessage,
  });
}
