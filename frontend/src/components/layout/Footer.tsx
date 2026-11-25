import { Scale } from "lucide-react";
import { useTranslation } from "react-i18next";

export function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-line bg-surface/80 py-6 text-xs text-ink-muted">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <Scale className="h-4 w-4 text-brand" />
          <span>{t("app.name")}</span>
        </div>
        <p className="max-w-3xl leading-relaxed">{t("app.disclaimer")}</p>
        <span className="shrink-0">© {new Date().getFullYear()} LexPK</span>
      </div>
    </footer>
  );
}
