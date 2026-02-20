import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getJobBySlug } from "@/lib/db/queries";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  ExternalLink,
  MapPin,
  DollarSign,
  Briefcase,
  Building2,
  Clock,
} from "lucide-react";
import { formatSalary, getJobTypeLabel } from "@/lib/utils/format";
import sanitizeHtml from "sanitize-html";
import type { Metadata } from "next";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) return {};

  const title = locale === "el" && job.titleEl ? job.titleEl : job.title;
  const description = job.descriptionText?.slice(0, 160) || "";

  return {
    title: `${title} at ${job.company.name}`,
    description,
    alternates: {
      languages: {
        en: `/en/jobs/${slug}`,
        el: `/el/jobs/${slug}`,
      },
    },
    openGraph: {
      title: `${title} at ${job.company.name}`,
      description,
      type: "website",
      images: job.company.logoUrl ? [job.company.logoUrl] : [],
    },
  };
}

export default async function JobPage({ params }: Props) {
  const { locale, slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) notFound();

  const t = await getTranslations("job");
  const title = locale === "el" && job.titleEl ? job.titleEl : job.title;
  const descriptionHtml =
    locale === "el" && job.descriptionHtmlEl
      ? job.descriptionHtmlEl
      : job.descriptionHtml;

  const salary = formatSalary(
    job.salaryMin,
    job.salaryMax,
    job.salaryCurrency,
    job.salaryPeriod
  );

  const sanitizedHtml = descriptionHtml
    ? sanitizeHtml(descriptionHtml, {
        allowedTags: [
          "p", "br", "strong", "em", "b", "i", "u", "ul", "ol", "li",
          "a", "h1", "h2", "h3", "h4", "h5", "h6", "code", "pre",
          "blockquote", "hr", "span", "div",
        ],
        allowedAttributes: {
          a: ["href", "target", "rel"],
        },
      })
    : null;

  const sourceName =
    job.sources[0]?.sourceName
      ? job.sources[0].sourceName.charAt(0).toUpperCase() +
        job.sources[0].sourceName.slice(1)
      : "Source";

  // JSON-LD structured data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.descriptionText?.slice(0, 5000),
    datePosted: job.postedAt?.toISOString(),
    employmentType: mapJobTypeToSchema(job.jobType),
    hiringOrganization: {
      "@type": "Organization",
      name: job.company.name,
      logo: job.company.logoUrl,
      sameAs: job.company.websiteUrl,
    },
    jobLocationType: "TELECOMMUTE",
    ...(job.locationRaw &&
      !job.isWorldwide && {
        applicantLocationRequirements: {
          "@type": "Country",
          name: job.locationRaw,
        },
      }),
    ...(job.salaryMin && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: job.salaryCurrency || "USD",
        value: {
          "@type": "QuantitativeValue",
          minValue: job.salaryMin,
          maxValue: job.salaryMax || job.salaryMin,
          unitText:
            job.salaryPeriod === "yearly"
              ? "YEAR"
              : job.salaryPeriod === "monthly"
                ? "MONTH"
                : "HOUR",
        },
      },
    }),
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href="/jobs"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6"
      >
        <ArrowLeft className="h-3 w-3" />
        {t("backToJobs")}
      </Link>

      {/* Header */}
      <div className="flex gap-4 mb-6">
        {job.company.logoUrl ? (
          <img
            src={job.company.logoUrl}
            alt={job.company.name}
            className="h-16 w-16 rounded-lg object-contain bg-muted shrink-0"
          />
        ) : (
          <div className="h-16 w-16 rounded-lg bg-muted flex items-center justify-center shrink-0">
            <Building2 className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{title}</h1>
          <p className="text-lg text-muted-foreground mt-1">
            {job.company.name}
          </p>
        </div>
      </div>

      {/* Meta badges */}
      <div className="flex flex-wrap gap-3 mb-6">
        <Badge variant="secondary" className="gap-1">
          <Briefcase className="h-3 w-3" />
          {getJobTypeLabel(job.jobType)}
        </Badge>
        {job.isWorldwide ? (
          <Badge variant="outline" className="gap-1">
            <MapPin className="h-3 w-3" />
            Worldwide
          </Badge>
        ) : job.locationRaw ? (
          <Badge variant="outline" className="gap-1">
            <MapPin className="h-3 w-3" />
            {job.locationRaw}
          </Badge>
        ) : null}
        {salary && (
          <Badge variant="outline" className="gap-1">
            <DollarSign className="h-3 w-3" />
            {salary}
          </Badge>
        )}
        {job.postedAt && (
          <Badge variant="outline" className="gap-1">
            <Clock className="h-3 w-3" />
            {t("postedOn", {
              date: job.postedAt.toLocaleDateString(
                locale === "el" ? "el-GR" : "en-US",
                { year: "numeric", month: "long", day: "numeric" }
              ),
            })}
          </Badge>
        )}
      </div>

      {/* Apply button */}
      <Button asChild size="lg" className="mb-8">
        <a href={job.applyUrl} target="_blank" rel="noopener">
          {t("applyExternal", { source: sourceName })}
          <ExternalLink className="ml-2 h-4 w-4" />
        </a>
      </Button>

      <Separator className="mb-8" />

      {/* Categories & Tags */}
      {(job.categories.length > 0 || job.tags.length > 0) && (
        <div className="flex flex-wrap gap-2 mb-6">
          {job.categories.map((cat) => (
            <Link key={cat.slug} href={`/categories/${cat.slug}`}>
              <Badge variant="secondary">
                {locale === "el" ? cat.nameEl : cat.nameEn}
              </Badge>
            </Link>
          ))}
          {job.tags.map((tag) => (
            <Badge key={tag.slug} variant="outline">
              {tag.name}
            </Badge>
          ))}
        </div>
      )}

      {/* Description */}
      <div>
        <h2 className="text-xl font-semibold mb-4">{t("description")}</h2>
        {sanitizedHtml ? (
          <div
            className="prose prose-sm max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : (
          <p className="text-muted-foreground whitespace-pre-wrap">
            {job.descriptionText || "No description available."}
          </p>
        )}
      </div>

      <Separator className="my-8" />

      {/* Source attribution */}
      <div className="text-sm text-muted-foreground">
        {job.sources.map((source) => (
          <span key={source.sourceName} className="mr-4">
            {t("sourceAttribution", {
              source: source.sourceName.charAt(0).toUpperCase() + source.sourceName.slice(1),
            })}
            {source.sourceUrl && (
              <>
                {" — "}
                <a
                  href={source.sourceUrl}
                  target="_blank"
                  rel="noopener"
                  className="text-primary hover:underline"
                >
                  View original
                </a>
              </>
            )}
          </span>
        ))}
      </div>

      {/* Apply button (bottom) */}
      <div className="mt-8">
        <Button asChild size="lg">
          <a href={job.applyUrl} target="_blank" rel="noopener">
            {t("applyExternal", { source: sourceName })}
            <ExternalLink className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}

function mapJobTypeToSchema(jobType: string | null): string {
  const mapping: Record<string, string> = {
    full_time: "FULL_TIME",
    part_time: "PART_TIME",
    contract: "CONTRACTOR",
    freelance: "CONTRACTOR",
    internship: "INTERN",
  };
  return jobType ? mapping[jobType] || "FULL_TIME" : "FULL_TIME";
}
