import { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { jobs, categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://remotejobs.gr";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Static pages
  const staticPages = ["", "/jobs", "/categories"].flatMap((path) => [
    {
      url: `${BASE_URL}/en${path}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: path === "" ? 1.0 : 0.8,
    },
    {
      url: `${BASE_URL}/el${path}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: path === "" ? 1.0 : 0.8,
    },
  ]);

  // Active job pages
  const activeJobs = await db
    .select({ slug: jobs.slug, updatedAt: jobs.updatedAt })
    .from(jobs)
    .where(eq(jobs.status, "active"));

  const jobPages = activeJobs.flatMap((job) => [
    {
      url: `${BASE_URL}/en/jobs/${job.slug}`,
      lastModified: job.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/el/jobs/${job.slug}`,
      lastModified: job.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    },
  ]);

  // Category pages
  const allCategories = await db
    .select({ slug: categories.slug })
    .from(categories);

  const categoryPages = allCategories.flatMap((cat) => [
    {
      url: `${BASE_URL}/en/categories/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/el/categories/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    },
  ]);

  return [...staticPages, ...jobPages, ...categoryPages];
}
