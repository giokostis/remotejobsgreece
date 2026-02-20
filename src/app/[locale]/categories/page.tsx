import { getTranslations } from "next-intl/server";
import { getCategories } from "@/lib/db/queries";
import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return {
    title: t("categories"),
    alternates: {
      languages: { en: "/en/categories", el: "/el/categories" },
    },
  };
}

export default async function CategoriesPage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const cats = await getCategories();

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">{t("topCategories")}</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cats.map((category) => (
          <Link
            key={category.id}
            href={`/categories/${category.slug}`}
            className="group p-6 rounded-lg border hover:border-primary hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-lg group-hover:text-primary transition-colors">
                  {locale === "el" ? category.nameEl : category.nameEn}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {tc("jobsCount", { count: category.jobCount })}
                </p>
              </div>
              <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
