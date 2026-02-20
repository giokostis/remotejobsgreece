import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getLatestJobs, getCategories } from "@/lib/db/queries";
import { JobCard } from "@/components/job-card";
import { Pagination } from "@/components/pagination";
import { Link } from "@/i18n/navigation";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";

const JOBS_PER_PAGE = 20;

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const cats = await getCategories();
  const category = cats.find((c) => c.slug === slug);
  if (!category) return {};

  const name = locale === "el" ? category.nameEl : category.nameEn;
  return {
    title: name,
    alternates: {
      languages: {
        en: `/en/categories/${slug}`,
        el: `/el/categories/${slug}`,
      },
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const sp = await searchParams;

  const cats = await getCategories();
  const category = cats.find((c) => c.slug === slug);
  if (!category) notFound();

  const page = Math.max(1, parseInt(sp.page || "1", 10));
  const offset = (page - 1) * JOBS_PER_PAGE;

  const tc = await getTranslations("common");
  const tn = await getTranslations("nav");

  const jobs = await getLatestJobs(JOBS_PER_PAGE, offset, {
    categorySlug: slug,
  });

  const categoryName =
    locale === "el" ? category.nameEl : category.nameEn;
  const totalPages = Math.ceil(category.jobCount / JOBS_PER_PAGE);

  return (
    <div className="container mx-auto px-4 py-8">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-3 w-3" />
        {tn("categories")}
      </Link>

      <h1 className="text-3xl font-bold mb-2">{categoryName}</h1>
      <p className="text-muted-foreground mb-8">
        {tc("jobsCount", { count: category.jobCount })}
      </p>

      {jobs.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground border rounded-lg border-dashed">
          {tc("noResults")}
        </div>
      ) : (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} locale={locale} />
          ))}
        </div>
      )}

      <Pagination
        currentPage={page}
        totalPages={totalPages}
        baseUrl={`/categories/${slug}`}
      />
    </div>
  );
}
