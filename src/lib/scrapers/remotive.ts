import { BaseScraper } from "./base";
import type { RawJob, ScraperResult } from "./types";

interface RemotiveJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  company_logo: string;
  category: string;
  job_type: string;
  publication_date: string;
  candidate_required_location: string;
  salary: string;
  description: string;
}

export class RemotiveScraper extends BaseScraper {
  readonly sourceName = "remotive";

  async scrape(): Promise<ScraperResult> {
    const data = await this.fetchJson<{ jobs: RemotiveJob[] }>(
      "https://remotive.com/api/remote-jobs?limit=100"
    );

    const errors: string[] = [];
    const jobs: RawJob[] = [];

    for (const item of data.jobs) {
      try {
        const salary = this.parseSalary(item.salary);

        jobs.push({
          sourceId: String(item.id),
          title: item.title,
          companyName: item.company_name,
          companyLogo: item.company_logo || undefined,
          description: item.description,
          descriptionIsHtml: true,
          applyUrl: item.url,
          sourceUrl: item.url,
          salaryMin: salary?.min,
          salaryMax: salary?.max,
          salaryCurrency: salary ? "USD" : undefined,
          salaryPeriod: salary ? "yearly" : undefined,
          locationRaw: item.candidate_required_location,
          isWorldwide:
            !item.candidate_required_location ||
            item.candidate_required_location.toLowerCase() === "anywhere",
          category: item.category,
          jobType: this.normalizeJobType(item.job_type),
          postedAt: new Date(item.publication_date),
          rawData: item as unknown as Record<string, unknown>,
        });
      } catch (e) {
        errors.push(`Failed to parse remotive job ${item.id}: ${e}`);
      }
    }

    return { sourceName: this.sourceName, jobs, errors };
  }

  private parseSalary(
    salary?: string
  ): { min?: number; max?: number } | undefined {
    if (!salary) return undefined;
    const numbers = salary
      .match(/[\d,]+/g)
      ?.map((n) => parseInt(n.replace(/,/g, ""), 10))
      .filter((n) => !isNaN(n) && n > 1000);
    if (!numbers || numbers.length === 0) return undefined;
    return { min: numbers[0], max: numbers[1] ?? numbers[0] };
  }
}
