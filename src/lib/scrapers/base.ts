import type { Scraper, ScraperResult } from "./types";

export abstract class BaseScraper implements Scraper {
  abstract readonly sourceName: string;
  abstract scrape(): Promise<ScraperResult>;

  protected async fetchJson<T>(
    url: string,
    headers?: Record<string, string>
  ): Promise<T> {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "RemoteJobsGreece/1.0 (job-aggregator)",
        Accept: "application/json",
        ...headers,
      },
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`${this.sourceName}: HTTP ${response.status} from ${url}`);
    }
    return response.json();
  }

  protected normalizeJobType(raw?: string): string | undefined {
    if (!raw) return undefined;
    const normalized = raw.toLowerCase().replace(/[\s-_]+/g, "_");
    const mapping: Record<string, string> = {
      full_time: "full_time",
      fulltime: "full_time",
      full: "full_time",
      "full time": "full_time",
      part_time: "part_time",
      parttime: "part_time",
      "part time": "part_time",
      contract: "contract",
      contractor: "contract",
      freelance: "freelance",
      internship: "internship",
      intern: "internship",
      temporary: "contract",
      volunteer: "freelance",
    };
    return mapping[normalized] ?? "full_time";
  }

  protected stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }
}
