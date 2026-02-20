import { BaseScraper } from "./base";
import type { RawJob, ScraperResult } from "./types";

interface ArbeitnowJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags: string[];
  job_types: string[];
  location: string;
  created_at: number;
}

export class ArbeitnowScraper extends BaseScraper {
  readonly sourceName = "arbeitnow";

  async scrape(): Promise<ScraperResult> {
    const allJobs: RawJob[] = [];
    const errors: string[] = [];

    for (let page = 1; page <= 2; page++) {
      try {
        const data = await this.fetchJson<{ data: ArbeitnowJob[] }>(
          `https://www.arbeitnow.com/api/job-board-api?page=${page}`
        );

        if (!data.data || data.data.length === 0) break;

        for (const item of data.data) {
          try {
            if (!item.remote) continue;

            allJobs.push({
              sourceId: item.slug,
              title: item.title,
              companyName: item.company_name,
              description: item.description,
              descriptionIsHtml: true,
              applyUrl: item.url,
              sourceUrl: item.url,
              locationRaw: item.location || undefined,
              isWorldwide: false,
              tags: item.tags || [],
              jobType: this.normalizeJobType(item.job_types?.[0]),
              postedAt: item.created_at
                ? new Date(item.created_at * 1000)
                : undefined,
              rawData: item as unknown as Record<string, unknown>,
            });
          } catch (e) {
            errors.push(`Failed to parse arbeitnow job ${item.slug}: ${e}`);
          }
        }

        await new Promise((r) => setTimeout(r, 500));
      } catch (e) {
        errors.push(`Failed to fetch arbeitnow page ${page}: ${e}`);
        break;
      }
    }

    return { sourceName: this.sourceName, jobs: allJobs, errors };
  }
}
