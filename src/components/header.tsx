import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { Briefcase } from "lucide-react";

export async function Header() {
  const t = await getTranslations("nav");

  const navItems = [
    { href: "/", label: t("home") },
    { href: "/jobs", label: t("jobs") },
    { href: "/categories", label: t("categories") },
  ] as const;

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg">
          <Briefcase className="h-5 w-5 text-primary" />
          <span>RemoteJobsGreece</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <LocaleSwitcher />
          <MobileNav navItems={navItems.map((n) => ({ href: n.href, label: n.label }))} />
        </div>
      </div>
    </header>
  );
}
