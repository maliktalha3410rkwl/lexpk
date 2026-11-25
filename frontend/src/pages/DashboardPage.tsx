import { useQuery } from "@tanstack/react-query";
import { FilePlus2, FileText, Gavel, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { apiFetch, getAccessToken } from "@/lib/api";

interface DocumentSummary {
  id: string;
  title: string;
  template_slug: string;
  language: string;
  status: string;
  current_version: number;
  updated_at: string;
}

export function DashboardPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isAuthed = Boolean(getAccessToken());

  const { data: docs, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => apiFetch<DocumentSummary[]>("/documents"),
    enabled: isAuthed,
  });

  const totalDocs = docs?.length ?? 0;
  const draftCount = docs?.filter((d) => d.status === "draft").length ?? 0;
  const finalCount = docs?.filter((d) => d.status === "final").length ?? 0;
  const urduCount = docs?.filter((d) => d.language === "ur").length ?? 0;

  const chartData = [
    { label: "Drafts", value: draftCount, max: Math.max(totalDocs, 1) },
    { label: "Finalized", value: finalCount, max: Math.max(totalDocs, 1) },
    { label: "Urdu (RTL)", value: urduCount, max: Math.max(totalDocs, 1) },
    { label: "English", value: totalDocs - urduCount, max: Math.max(totalDocs, 1) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t("nav.dashboard")}</h1>
          <p className="text-sm text-ink-muted">{t("app.tagline")}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/app/templates">
            <Button>
              <FilePlus2 className="h-4 w-4" /> {t("documents.generate")}
            </Button>
          </Link>
          <Link to="/app/ai-lawyer">
            <Button variant="outline">
              <Gavel className="h-4 w-4" /> {t("nav.aiLawyer")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Documents", value: totalDocs },
          { label: t("documents.drafts"), value: draftCount },
          { label: t("documents.final"), value: finalCount },
          { label: "Urdu Documents", value: urduCount },
        ].map((stat) => (
          <Card key={stat.label} className="p-5">
            <p className="text-xs font-medium text-ink-muted">{stat.label}</p>
            <p className="mt-2 text-2xl font-bold text-ink">{stat.value}</p>
          </Card>
        ))}
      </div>

      {/* Quick Actions + Real Usage Chart */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Document Portfolio Breakdown</h2>
            <Badge tone="brand">Live Data</Badge>
          </div>
          <div className="mt-6 space-y-4">
            {chartData.map((bar) => {
              const pct = Math.round((bar.value / bar.max) * 100);
              return (
                <div key={bar.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-ink">{bar.label}</span>
                    <span className="text-ink-muted">{bar.value}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                    <div
                      className="h-full rounded-full bg-brand transition-smooth"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold text-ink">Quick Actions</h2>
          <Link
            to="/app/templates"
            className="flex items-center gap-3 rounded-[10px] border border-line p-3 text-sm hover:bg-subtle"
          >
            <FileText className="h-4 w-4 text-brand" />
            <span>Create Rental / Lease Agreement</span>
          </Link>
          <Link
            to="/app/ai-tools"
            className="flex items-center gap-3 rounded-[10px] border border-line p-3 text-sm hover:bg-subtle"
          >
            <Sparkles className="h-4 w-4 text-brand" />
            <span>Review Contract PDF / DOCX</span>
          </Link>
          <Link
            to="/app/advocates"
            className="flex items-center gap-3 rounded-[10px] border border-line p-3 text-sm hover:bg-subtle"
          >
            <Gavel className="h-4 w-4 text-brand" />
            <span>{t("ai.connectAdvocate")}</span>
          </Link>
        </Card>
      </div>

      {/* Recent Documents */}
      <Card className="p-5">
        <h2 className="mb-4 text-base font-semibold text-ink">Recent Documents</h2>
        {!isAuthed ? (
          <EmptyState
            title="Sign in to view your documents"
            description="Save drafts, track version history, and export PDF/DOCX files."
            actionLabel={t("nav.signIn")}
            onAction={() => navigate("/auth")}
          />
        ) : isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : !docs || docs.length === 0 ? (
          <EmptyState
            title={t("documents.emptyTitle")}
            description={t("documents.emptyDesc")}
            actionLabel={t("nav.templates")}
            onAction={() => navigate("/app/templates")}
          />
        ) : (
          <div className="divide-y divide-line">
            {docs.slice(0, 6).map((doc) => (
              <Link
                key={doc.id}
                to={`/app/builder/${doc.template_slug}?doc=${doc.id}`}
                className="flex items-center justify-between py-3 hover:bg-subtle/40"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{doc.title}</p>
                  <p className="text-xs text-ink-muted">
                    {doc.template_slug} · v{doc.current_version}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={doc.language === "ur" ? "accent" : "neutral"}>
                    {doc.language.toUpperCase()}
                  </Badge>
                  <Badge tone={doc.status === "final" ? "success" : "warning"}>{doc.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
