import { BaseScraper } from "./base";
import type { RawJob, ScraperResult } from "./types";

export class RemoteOkScraper extends BaseScraper {
  readonly sourceName = "remoteok";

  async scrape(): Promise<ScraperResult> {
    const data = await this.fetchJson<Record<string, unknown>[]>(
      "https://remoteok.com/api"
    );

    const errors: string[] = [];
    const jobs: RawJob[] = [];

    // First element is a legal notice, skip it
    for (let i = 1; i < data.length; i++) {
      try {
        const item = data[i];
        if (!item.position || !item.company) continue;

        jobs.push({
          sourceId: String(item.id),
          title: String(item.position),
          companyName: String(item.company),
          companyLogo: item.company_logo ? String(item.company_logo) : undefined,
          description: item.description ? String(item.description) : undefined,
          descriptionIsHtml: true,
          applyUrl: String(item.apply_url || item.url || ""),
          sourceUrl: item.url ? String(item.url) : undefined,
          salaryMin: item.salary_min ? Number(item.salary_min) : undefined,
          salaryMax: item.salary_max ? Number(item.salary_max) : undefined,
          salaryCurrency: item.salary_min ? "USD" : undefined,
          salaryPeriod: item.salary_min ? "yearly" : undefined,
          locationRaw: item.location ? String(item.location) : undefined,
          isWorldwide:
            !item.location ||
            String(item.location).toLowerCase().includes("worldwide"),
          tags: Array.isArray(item.tags)
            ? (item.tags as string[])
            : undefined,
          postedAt: item.date
            ? new Date(String(item.date))
            : item.epoch
              ? new Date(Number(item.epoch) * 1000)
              : undefined,
          rawData: item,
        });
      } catch (e) {
        errors.push(`Failed to parse job at index ${i}: ${e}`);
      }
    }

    return { sourceName: this.sourceName, jobs, errors };
  }
}
