import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { MapPin, Clock, DollarSign, Building2 } from "lucide-react";
import { formatSalary, formatRelativeTime, getJobTypeLabel } from "@/lib/utils/format";
import type { JobWithCompany } from "@/lib/db/queries";

export function JobCard({ job, locale }: { job: JobWithCompany; locale: string }) {
  const title = locale === "el" && job.titleEl ? job.titleEl : job.title;
  const salary = formatSalary(
    job.salaryMin,
    job.salaryMax,
    job.salaryCurrency,
    job.salaryPeriod
  );

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex gap-3">
          {job.company.logoUrl ? (
            <img
              src={job.company.logoUrl}
              alt={job.company.name}
              className="h-10 w-10 rounded-md object-contain shrink-0 bg-muted"
              loading="lazy"
            />
          ) : (
            <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <Link
              href={`/jobs/${job.slug}`}
              className="font-semibold text-sm hover:text-primary transition-colors line-clamp-1"
            >
              {title}
            </Link>
            <p className="text-sm text-muted-foreground mt-0.5">
              {job.company.name}
            </p>

            <div className="flex flex-wrap gap-2 mt-2">
              <Badge variant="secondary" className="text-xs">
                {getJobTypeLabel(job.jobType)}
              </Badge>

              {job.isWorldwide ? (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> Worldwide
                </span>
              ) : job.locationRaw ? (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {job.locationRaw}
                </span>
              ) : null}

              {salary && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <DollarSign className="h-3 w-3" /> {salary}
                </span>
              )}
            </div>
          </div>

          {job.postedAt && (
            <span className="text-xs text-muted-foreground shrink-0 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(job.postedAt)}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
