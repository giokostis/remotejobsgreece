import { getTranslations } from "next-intl/server";

const JOB_SOURCES = [
  { name: "Remote OK", url: "https://remoteok.com" },
  { name: "Remotive", url: "https://remotive.com" },
  { name: "Himalayas", url: "https://himalayas.app" },
  { name: "Arbeitnow", url: "https://www.arbeitnow.com" },
  { name: "Jobicy", url: "https://jobicy.com" },
];

export async function Footer() {
  const t = await getTranslations("footer");
  const year = new Date().getFullYear();

  return (
    <footer className="border-t bg-muted/50">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-semibold mb-2">RemoteJobsGreece</h3>
            <p className="text-sm text-muted-foreground">{t("description")}</p>
          </div>

          <div>
            <h3 className="font-semibold mb-2">{t("sources")}</h3>
            <ul className="space-y-1">
              {JOB_SOURCES.map((source) => (
                <li key={source.name}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener"
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {source.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">{t("legal")}</h3>
            <ul className="space-y-1">
              <li>
                <span className="text-sm text-muted-foreground">
                  {t("privacy")}
                </span>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">
                  {t("terms")}
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-4 border-t text-center text-sm text-muted-foreground">
          {t("copyright", { year })}
        </div>
      </div>
    </footer>
  );
}
