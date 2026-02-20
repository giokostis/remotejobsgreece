export function formatSalary(
  min: number | null,
  max: number | null,
  currency: string | null,
  period: string | null
): string | null {
  if (!min && !max) return null;

  const curr = currency || "USD";
  const fmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: curr,
    maximumFractionDigits: 0,
  });

  const periodLabel =
    period === "yearly" ? "/yr" : period === "monthly" ? "/mo" : period === "hourly" ? "/hr" : "";

  if (min && max && min !== max) {
    return `${fmt.format(min)} - ${fmt.format(max)}${periodLabel}`;
  }
  return `${fmt.format(min || max!)}${periodLabel}`;
}

export function formatRelativeTime(date: Date | null): string {
  if (!date) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "today";
  if (diffDays === 1) return "1d ago";
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

export function getJobTypeLabel(type: string | null): string {
  const labels: Record<string, string> = {
    full_time: "Full-time",
    part_time: "Part-time",
    contract: "Contract",
    freelance: "Freelance",
    internship: "Internship",
  };
  return type ? labels[type] || type : "Full-time";
}
