import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Globe, Clock, Search } from "lucide-react";
import { getLatestJobs, getCategories, getTotalActiveJobCount } from "@/lib/db/queries";
import { JobCard } from "@/components/job-card";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("home");
  const tc = await getTranslations("common");

  const [latestJobs, cats, totalCount] = await Promise.all([
    getLatestJobs(12),
    getCategories(),
    getTotalActiveJobCount(),
  ]);

  return (
    <div className="container mx-auto px-4">
      {/* Hero */}
      <section className="py-16 md:py-24 text-center">
        <Badge variant="secondary" className="mb-4">
          {tc("jobsCount", { count: totalCount })} available
        </Badge>
        <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight max-w-4xl mx-auto">
          {t("hero")}
        </h1>
        <p className="mt-4 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          {t("heroSubtitle")}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg">
            <Link href="/jobs">
              {t("viewAll")}
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="text-center p-6 rounded-lg border">
          <Globe className="h-10 w-10 mx-auto mb-4 text-primary" />
          <h3 className="font-semibold text-lg mb-2">5 Job Boards</h3>
          <p className="text-sm text-muted-foreground">
            Aggregated from Remote OK, Remotive, Himalayas, Arbeitnow & Jobicy
          </p>
        </div>
        <div className="text-center p-6 rounded-lg border">
          <Clock className="h-10 w-10 mx-auto mb-4 text-primary" />
          <h3 className="font-semibold text-lg mb-2">Updated Daily</h3>
          <p className="text-sm text-muted-foreground">
            Fresh remote jobs scraped and deduplicated every day
          </p>
        </div>
        <div className="text-center p-6 rounded-lg border">
          <Search className="h-10 w-10 mx-auto mb-4 text-primary" />
          <h3 className="font-semibold text-lg mb-2">100% {tc("remote")}</h3>
          <p className="text-sm text-muted-foreground">
            Every listing is remote — work from Greece or anywhere
          </p>
        </div>
      </section>

      {/* Latest Jobs */}
      <section className="py-12">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold">{t("latestJobs")}</h2>
          <Link
            href="/jobs"
            className="text-sm text-primary hover:underline flex items-center gap-1"
          >
            {t("viewAll")}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {latestJobs.map((job) => (
            <JobCard key={job.id} job={job} locale={locale} />
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="py-12">
        <h2 className="text-2xl font-semibold mb-6">{t("topCategories")}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {cats
            .filter((c) => c.jobCount > 0)
            .map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="p-4 rounded-lg border hover:border-primary hover:shadow-sm transition-all"
              >
                <h3 className="font-medium text-sm">
                  {locale === "el" ? category.nameEl : category.nameEn}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {tc("jobsCount", { count: category.jobCount })}
                </p>
              </Link>
            ))}
        </div>
      </section>
    </div>
  );
}
