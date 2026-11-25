import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { apiDownload, apiFetch, getAccessToken } from "@/lib/api";

interface DocItem {
  id: string;
  title: string;
  template_slug: string;
  language: string;
  status: string;
  current_version: number;
  updated_at: string;
}

export function DocumentsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { pushToast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<DocItem | null>(null);
  const isAuthed = Boolean(getAccessToken());

  const { data: docs, isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () => apiFetch<DocItem[]>("/documents"),
    enabled: isAuthed,
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await apiFetch(`/documents/${deleteTarget.id}`, { method: "DELETE" });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      pushToast("Document deleted", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Delete failed", "error");
    }
  };

  if (!isAuthed) {
    return (
      <EmptyState
        title="Sign in to manage your documents"
        description="Access saved drafts, version history, and PDF/DOCX exports."
        actionLabel={t("nav.signIn")}
        onAction={() => navigate("/auth")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">{t("nav.documents")}</h1>
        <Link to="/app/templates">
          <Button size="sm">{t("documents.generate")}</Button>
        </Link>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : !docs || docs.length === 0 ? (
        <EmptyState
          title={t("documents.emptyTitle")}
          description={t("documents.emptyDesc")}
          actionLabel={t("nav.templates")}
          onAction={() => navigate("/app/templates")}
        />
      ) : (
        <div className="space-y-3">
          {docs.map((doc) => (
            <Card key={doc.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
              <div>
                <Link
                  to={`/app/builder/${doc.template_slug}?doc=${doc.id}`}
                  className="text-sm font-semibold text-ink hover:text-brand"
                >
                  {doc.title}
                </Link>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {doc.template_slug} · v{doc.current_version} ·{" "}
                  {new Date(doc.updated_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={doc.language === "ur" ? "accent" : "neutral"}>
                  {doc.language.toUpperCase()}
                </Badge>
                <Badge tone={doc.status === "final" ? "success" : "warning"}>{doc.status}</Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    apiDownload(`/documents/${doc.id}/export/docx`, `${doc.template_slug}.docx`)
                  }
                >
                  <Download className="h-3.5 w-3.5" /> DOCX
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Delete document"
                  onClick={() => setDeleteTarget(doc)}
                >
                  <Trash2 className="h-4 w-4 text-status-danger" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Document?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel={t("common.delete")}
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}
