import { BaseScraper } from "./base";
import type { RawJob, ScraperResult } from "./types";

interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  companyLogo: string;
  jobIndustry: string[];
  jobType: string;
  jobGeo: string;
  jobLevel: string;
  jobExcerpt: string;
  jobDescription: string;
  pubDate: string;
  annualSalaryMin: number | null;
  annualSalaryMax: number | null;
  salaryCurrency: string | null;
}

export class JobicyScraper extends BaseScraper {
  readonly sourceName = "jobicy";

  async scrape(): Promise<ScraperResult> {
    const data = await this.fetchJson<{ jobs: JobicyJob[] }>(
      "https://jobicy.com/api/v2/remote-jobs?count=50"
    );

    const errors: string[] = [];
    const jobs: RawJob[] = [];

    const jobList = data.jobs || [];

    for (const item of jobList) {
      try {
        // Clean industry tags (they sometimes contain HTML)
        const industry = Array.isArray(item.jobIndustry)
          ? item.jobIndustry.map((i) =>
              typeof i === "string" ? i.replace(/<[^>]*>/g, "") : String(i)
            )
          : [];

        jobs.push({
          sourceId: String(item.id),
          title: item.jobTitle,
          companyName: item.companyName,
          companyLogo: item.companyLogo || undefined,
          description: item.jobDescription || item.jobExcerpt,
          descriptionIsHtml: true,
          applyUrl: item.url,
          sourceUrl: item.url,
          salaryMin: item.annualSalaryMin
            ? Number(item.annualSalaryMin)
            : undefined,
          salaryMax: item.annualSalaryMax
            ? Number(item.annualSalaryMax)
            : undefined,
          salaryCurrency: item.salaryCurrency || undefined,
          salaryPeriod: item.annualSalaryMin ? "yearly" : undefined,
          locationRaw: item.jobGeo || undefined,
          isWorldwide:
            !item.jobGeo ||
            item.jobGeo.toLowerCase() === "anywhere",
          category: industry[0],
          experienceLevel: item.jobLevel !== "Any" ? item.jobLevel : undefined,
          jobType: this.normalizeJobType(item.jobType),
          postedAt: item.pubDate ? new Date(item.pubDate) : undefined,
          rawData: item as unknown as Record<string, unknown>,
        });
      } catch (e) {
        errors.push(`Failed to parse jobicy job ${item.id}: ${e}`);
      }
    }

    return { sourceName: this.sourceName, jobs, errors };
  }
}
