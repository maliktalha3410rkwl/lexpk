import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api";

interface Metrics {
  total_users: number;
  total_documents: number;
  total_templates: number;
  total_ai_requests: number;
  total_ai_tokens: number;
  total_estimated_cost_usd: number;
  ai_usage_by_user: Array<{
    user_id: string | null;
    email: string | null;
    requests: number;
    total_tokens: number;
    estimated_cost_usd: number;
  }>;
}

interface AdminTemplate {
  slug: string;
  title_en: string;
  version: number;
  is_published: boolean;
}

interface AuditEntry {
  id: string;
  action: string;
  resource_type: string;
  resource_id: string | null;
  created_at: string;
}

export function AdminPage() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  const { data: metrics } = useQuery({
    queryKey: ["admin-metrics"],
    queryFn: () => apiFetch<Metrics>("/admin/metrics"),
  });

  const { data: templates } = useQuery({
    queryKey: ["admin-templates"],
    queryFn: () => apiFetch<AdminTemplate[]>("/admin/templates"),
  });

  const { data: audits } = useQuery({
    queryKey: ["admin-audits"],
    queryFn: () => apiFetch<AuditEntry[]>("/admin/audit-logs?limit=20"),
  });

  const togglePublish = async (tpl: AdminTemplate) => {
    await apiFetch(`/admin/templates/${tpl.slug}`, {
      method: "PATCH",
      body: JSON.stringify({ is_published: !tpl.is_published, bump_version: true }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-templates"] });
    pushToast(`Updated ${tpl.slug}`, "success");
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Admin Console</h1>

      {metrics && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Users</p>
            <p className="mt-1 text-2xl font-bold">{metrics.total_users}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Documents</p>
            <p className="mt-1 text-2xl font-bold">{metrics.total_documents}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">AI Requests / Tokens</p>
            <p className="mt-1 text-2xl font-bold">
              {metrics.total_ai_requests} / {metrics.total_ai_tokens}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-ink-muted">Est. Groq Spend</p>
            <p className="mt-1 text-2xl font-bold">${metrics.total_estimated_cost_usd.toFixed(4)}</p>
          </Card>
        </div>
      )}

      <Card className="p-5">
        <h2 className="mb-3 text-base font-semibold text-ink">Template Management</h2>
        <div className="divide-y divide-line">
          {templates?.map((tpl) => (
            <div key={tpl.slug} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <span className="font-medium text-ink">{tpl.title_en}</span>{" "}
                <span className="text-xs text-ink-muted">v{tpl.version}</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={tpl.is_published ? "success" : "warning"}>
                  {tpl.is_published ? "Published" : "Unpublished"}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => togglePublish(tpl)}>
                  {tpl.is_published ? "Unpublish" : "Publish"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-base font-semibold text-ink">Recent Audit Log</h2>
        <div className="space-y-2 text-xs text-ink-muted">
          {audits?.map((a) => (
            <div key={a.id} className="flex justify-between border-b border-line pb-1.5">
              <span>
                <strong className="text-ink">{a.action}</strong> ({a.resource_type})
              </span>
              <span>{new Date(a.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
