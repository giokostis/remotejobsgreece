"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  function switchLocale(newLocale: string) {
    router.replace(pathname, { locale: newLocale });
  }

  return (
    <div className="flex items-center gap-1 text-sm">
      <button
        onClick={() => switchLocale("en")}
        className={`px-2 py-1 rounded transition-colors ${
          locale === "en"
            ? "bg-primary text-primary-foreground font-medium"
            : "hover:bg-muted text-muted-foreground"
        }`}
      >
        EN
      </button>
      <button
        onClick={() => switchLocale("el")}
        className={`px-2 py-1 rounded transition-colors ${
          locale === "el"
            ? "bg-primary text-primary-foreground font-medium"
            : "hover:bg-muted text-muted-foreground"
        }`}
      >
        EL
      </button>
    </div>
  );
}
