export interface RawJob {
  sourceId: string;
  title: string;
  companyName: string;
  companyLogo?: string;
  description?: string;
  descriptionIsHtml: boolean;
  applyUrl: string;
  sourceUrl?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  salaryPeriod?: string;
  locationRaw?: string;
  isWorldwide?: boolean;
  locationRequirements?: string[];
  timezoneRequirements?: string;
  jobType?: string;
  experienceLevel?: string;
  tags?: string[];
  category?: string;
  postedAt?: Date;
  rawData: Record<string, unknown>;
}

export interface ScraperResult {
  sourceName: string;
  jobs: RawJob[];
  errors: string[];
}

export interface Scraper {
  readonly sourceName: string;
  scrape(): Promise<ScraperResult>;
}
