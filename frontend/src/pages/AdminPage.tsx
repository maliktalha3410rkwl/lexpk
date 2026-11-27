import { useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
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

interface AdminAdvocate {
  id: string;
  full_name: string;
  bar_council_id: string;
  city: string;
  province: string;
  consultation_fee_pkr: number;
  is_verified: boolean;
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

  const [advName, setAdvName] = useState("");
  const [advBarId, setAdvBarId] = useState("");
  const [advCity, setAdvCity] = useState("Lahore");
  const [advEmail, setAdvEmail] = useState("");

  const { data: metrics } = useQuery({
    queryKey: ["admin-metrics"],
    queryFn: () => apiFetch<Metrics>("/admin/metrics"),
  });

  const { data: templates } = useQuery({
    queryKey: ["admin-templates"],
    queryFn: () => apiFetch<AdminTemplate[]>("/admin/templates"),
  });

  const { data: advocates } = useQuery({
    queryKey: ["admin-advocates"],
    queryFn: () => apiFetch<AdminAdvocate[]>("/admin/advocates"),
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

  const addAdvocate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/admin/advocates", {
        method: "POST",
        body: JSON.stringify({
          full_name: advName,
          bar_council_id: advBarId,
          city: advCity,
          province: "Punjab",
          specialties: ["Civil & Contract Law"],
          languages: ["en", "ur"],
          experience_years: 7,
          bio_en: "Verified Bar Council advocate available for contract and notice review.",
          bio_ur: "لائسنس یافتہ ایڈووکیٹ برائے معاہدہ اور قانونی نوٹس نظرثانی۔",
          consultation_fee_pkr: 5000,
          contact_email: advEmail,
          is_verified: true,
        }),
      });
      setAdvName("");
      setAdvBarId("");
      setAdvEmail("");
      queryClient.invalidateQueries({ queryKey: ["admin-advocates"] });
      pushToast("Advocate added", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Failed to add advocate", "error");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Admin Console</h1>

      {metrics && (
        <>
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

          <Card className="p-5">
            <h2 className="mb-3 text-base font-semibold text-ink">AI Usage & Cost Estimates by User</h2>
            {metrics.ai_usage_by_user.length === 0 ? (
              <p className="text-xs text-ink-muted">No AI requests recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2 text-start font-medium">User</th>
                      <th className="py-2 text-start font-medium">Requests</th>
                      <th className="py-2 text-start font-medium">Total Tokens</th>
                      <th className="py-2 text-start font-medium">Est. Cost (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {metrics.ai_usage_by_user.map((row, idx) => (
                      <tr key={row.user_id || idx}>
                        <td className="py-2 text-ink">{row.email || row.user_id || "Anonymous"}</td>
                        <td className="py-2">{row.requests}</td>
                        <td className="py-2">{row.total_tokens}</td>
                        <td className="py-2">${row.estimated_cost_usd.toFixed(6)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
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

      <Card className="space-y-4 p-5">
        <h2 className="text-base font-semibold text-ink">Verified Advocates</h2>
        <div className="divide-y divide-line text-sm">
          {advocates?.map((adv) => (
            <div key={adv.id} className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium text-ink">{adv.full_name}</span>{" "}
                <span className="text-xs text-ink-muted">
                  ({adv.bar_council_id} · {adv.city})
                </span>
              </div>
              <Badge tone="success">Verified</Badge>
            </div>
          ))}
        </div>
        <form onSubmit={addAdvocate} className="grid gap-3 border-t border-line pt-4 sm:grid-cols-4">
          <Input
            placeholder="Advocate Full Name"
            value={advName}
            onChange={(e) => setAdvName(e.target.value)}
            required
          />
          <Input
            placeholder="Bar Council ID"
            value={advBarId}
            onChange={(e) => setAdvBarId(e.target.value)}
            required
          />
          <Input
            placeholder="City"
            value={advCity}
            onChange={(e) => setAdvCity(e.target.value)}
            required
          />
          <div className="flex gap-2">
            <Input
              type="email"
              placeholder="Email"
              value={advEmail}
              onChange={(e) => setAdvEmail(e.target.value)}
              required
            />
            <Button type="submit" size="sm">
              Add
            </Button>
          </div>
        </form>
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
