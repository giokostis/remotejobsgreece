import { getTranslations } from "next-intl/server";
import {
  getLatestJobs,
  searchJobs,
  getCategories,
  getTotalActiveJobCount,
} from "@/lib/db/queries";
import { JobCard } from "@/components/job-card";
import { SearchBar } from "@/components/search-bar";
import { JobFilters } from "@/components/job-filters";
import { Pagination } from "@/components/pagination";
import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";

const JOBS_PER_PAGE = 20;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    q?: string;
    category?: string;
    type?: string;
    level?: string;
    page?: string;
  }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return {
    title: t("jobs"),
    alternates: {
      languages: {
        en: "/en/jobs",
        el: "/el/jobs",
      },
    },
  };
}

export default async function JobsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations("filters");
  const page = Math.max(1, parseInt(sp.page || "1", 10));
  const offset = (page - 1) * JOBS_PER_PAGE;

  const filters = {
    categorySlug: sp.category,
    jobType: sp.type,
    experienceLevel: sp.level,
  };

  const [jobsResult, cats, totalCount] = await Promise.all([
    sp.q
      ? searchJobs(sp.q, locale as Locale, filters, JOBS_PER_PAGE, offset)
      : getLatestJobs(JOBS_PER_PAGE, offset, filters),
    getCategories(),
    getTotalActiveJobCount(),
  ]);

  const totalPages = Math.ceil(totalCount / JOBS_PER_PAGE);

  // Build searchParams for pagination links
  const paginationParams: Record<string, string> = {};
  if (sp.q) paginationParams.q = sp.q;
  if (sp.category) paginationParams.category = sp.category;
  if (sp.type) paginationParams.type = sp.type;
  if (sp.level) paginationParams.level = sp.level;

  return (
    <div className="container mx-auto px-4 py-8">
      <SearchBar />

      <div className="flex flex-col md:flex-row gap-8 mt-6">
        <aside className="w-full md:w-56 shrink-0">
          <JobFilters categories={cats} locale={locale} />
        </aside>

        <div className="flex-1">
          <p className="text-sm text-muted-foreground mb-4">
            {t("results", { count: jobsResult.length })}
            {sp.q && (
              <span>
                {" "}
                for &ldquo;<strong>{sp.q}</strong>&rdquo;
              </span>
            )}
          </p>

          {jobsResult.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground border rounded-lg border-dashed">
              No jobs found matching your criteria.
            </div>
          ) : (
            <div className="space-y-3">
              {jobsResult.map((job) => (
                <JobCard key={job.id} job={job} locale={locale} />
              ))}
            </div>
          )}

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            baseUrl="/jobs"
            searchParams={paginationParams}
          />
        </div>
      </div>
    </div>
  );
}
