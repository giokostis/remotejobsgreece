"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type Category = {
  slug: string;
  nameEn: string;
  nameEl: string;
  jobCount: number;
};

export function JobFilters({
  categories,
  locale,
}: {
  categories: Category[];
  locale: string;
}) {
  const t = useTranslations("filters");
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get("category") || "";
  const currentType = searchParams.get("type") || "";

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/jobs?${params.toString()}`);
  }

  function clearAll() {
    router.push("/jobs");
  }

  const hasFilters = currentCategory || currentType || searchParams.get("q");

  const jobTypes = [
    { value: "full_time", label: t("fullTime") },
    { value: "part_time", label: t("partTime") },
    { value: "contract", label: t("contract") },
    { value: "freelance", label: t("freelance") },
    { value: "internship", label: t("internship") },
  ];

  return (
    <div className="space-y-6">
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={clearAll}
          className="text-muted-foreground"
        >
          <X className="h-3 w-3 mr-1" />
          {t("clearAll")}
        </Button>
      )}

      {/* Categories */}
      <div>
        <h3 className="font-semibold text-sm mb-3">{t("category")}</h3>
        <div className="space-y-1">
          <button
            onClick={() => setFilter("category", "")}
            className={`block w-full text-left text-sm px-2 py-1.5 rounded transition-colors ${
              !currentCategory
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-muted-foreground"
            }`}
          >
            {useTranslations("common")("allCategories")}
          </button>
          {categories
            .filter((c) => c.jobCount > 0)
            .map((category) => (
              <button
                key={category.slug}
                onClick={() => setFilter("category", category.slug)}
                className={`block w-full text-left text-sm px-2 py-1.5 rounded transition-colors ${
                  currentCategory === category.slug
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted text-muted-foreground"
                }`}
              >
                {locale === "el" ? category.nameEl : category.nameEn}
                <span className="ml-1 opacity-60">({category.jobCount})</span>
              </button>
            ))}
        </div>
      </div>

      {/* Job Type */}
      <div>
        <h3 className="font-semibold text-sm mb-3">{t("jobType")}</h3>
        <div className="space-y-1">
          <button
            onClick={() => setFilter("type", "")}
            className={`block w-full text-left text-sm px-2 py-1.5 rounded transition-colors ${
              !currentType
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted text-muted-foreground"
            }`}
          >
            {useTranslations("common")("allTypes")}
          </button>
          {jobTypes.map((type) => (
            <button
              key={type.value}
              onClick={() => setFilter("type", type.value)}
              className={`block w-full text-left text-sm px-2 py-1.5 rounded transition-colors ${
                currentType === type.value
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-muted text-muted-foreground"
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
