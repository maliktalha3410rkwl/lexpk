import { useQuery } from "@tanstack/react-query";
import { ArrowRight, FileText } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch } from "@/lib/api";

interface TemplateSummary {
  id: string;
  slug: string;
  category: string;
  title_en: string;
  title_ur: string;
  description_en: string;
  description_ur: string;
  version: number;
}

const CATEGORIES = ["all", "property", "commercial", "employment", "finance", "corporate", "notices"];

export function TemplatesPage() {
  const { i18n, t } = useTranslation();
  const isUr = i18n.language === "ur";
  const [category, setCategory] = useState("all");

  const { data: templates, isLoading } = useQuery({
    queryKey: ["templates"],
    queryFn: () => apiFetch<TemplateSummary[]>("/templates"),
  });

  const filtered =
    templates?.filter((tpl) => category === "all" || tpl.category === category) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("nav.templates")}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          14+ bilingual Pakistani legal templates with stamp-duty & registration guidance.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition-smooth ${
              category === cat
                ? "bg-brand text-white"
                : "border border-line bg-surface text-ink-muted hover:bg-subtle"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44 w-full" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <Card key={tpl.slug} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{tpl.category}</Badge>
                  <span className="text-xs text-ink-muted">v{tpl.version} · EN / اردو</span>
                </div>
                <h2 className="mt-3 flex items-start gap-2 text-base font-semibold text-ink">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>{isUr ? tpl.title_ur : tpl.title_en}</span>
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {isUr ? tpl.description_ur : tpl.description_en}
                </p>
              </div>
              <Link to={`/app/builder/${tpl.slug}`} className="mt-5 block">
                <Button variant="outline" className="w-full justify-between" size="sm">
                  <span>{t("documents.generate")}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
