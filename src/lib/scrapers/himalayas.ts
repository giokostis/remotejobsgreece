import { BaseScraper } from "./base";
import type { RawJob, ScraperResult } from "./types";

export class HimalayasScraper extends BaseScraper {
  readonly sourceName = "himalayas";

  async scrape(): Promise<ScraperResult> {
    const allJobs: RawJob[] = [];
    const errors: string[] = [];
    let offset = 0;
    const limit = 20;

    // Paginate up to 5 pages (100 jobs) to stay within time budget
    while (offset < 100) {
      try {
        const data = await this.fetchJson<Record<string, unknown>[]>(
          `https://himalayas.app/jobs/api?limit=${limit}&offset=${offset}`
        );

        if (!Array.isArray(data) || data.length === 0) break;

        for (const item of data) {
          try {
            const title = String(item.title || "");
            const companyName = String(item.companyName || "");
            if (!title || !companyName) continue;

            const categories = Array.isArray(item.categories)
              ? (item.categories as string[])
              : Array.isArray(item.category)
                ? (item.category as string[])
                : [];

            allJobs.push({
              sourceId: String(
                item.id || `himalayas-${offset}-${title.slice(0, 20)}`
              ),
              title,
              companyName,
              companyLogo: item.companyLogo
                ? String(item.companyLogo)
                : undefined,
              description: String(item.description || item.excerpt || ""),
              descriptionIsHtml: true,
              applyUrl: String(
                item.applicationUrl ||
                  item.url ||
                  `https://himalayas.app/jobs/${item.slug || ""}`
              ),
              sourceUrl: item.slug
                ? `https://himalayas.app/jobs/${item.slug}`
                : undefined,
              salaryMin: item.minSalary ? Number(item.minSalary) : undefined,
              salaryMax: item.maxSalary ? Number(item.maxSalary) : undefined,
              salaryCurrency: item.currency
                ? String(item.currency)
                : item.minSalary
                  ? "USD"
                  : undefined,
              salaryPeriod: item.minSalary ? "yearly" : undefined,
              locationRaw: Array.isArray(item.locationRestrictions)
                ? (item.locationRestrictions as string[]).join(", ")
                : undefined,
              isWorldwide:
                !item.locationRestrictions ||
                (Array.isArray(item.locationRestrictions) &&
                  (item.locationRestrictions as string[]).length === 0),
              tags: categories,
              category: categories[0],
              jobType: this.normalizeJobType(
                item.employmentType
                  ? String(item.employmentType)
                  : undefined
              ),
              rawData: item,
            });
          } catch (e) {
            errors.push(`Failed to parse himalayas job: ${e}`);
          }
        }

        offset += limit;
        // Small delay between pagination requests
        await new Promise((r) => setTimeout(r, 500));
      } catch (e) {
        errors.push(`Failed to fetch himalayas page offset=${offset}: ${e}`);
        break;
      }
    }

    return { sourceName: this.sourceName, jobs: allJobs, errors };
  }
}
