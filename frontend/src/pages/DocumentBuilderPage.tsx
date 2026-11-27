import { useQuery } from "@tanstack/react-query";
import { Download, History, Save, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { apiDownload, apiFetch, getAccessToken } from "@/lib/api";

interface FieldDef {
  key: string;
  step: string;
  type: string;
  required: boolean;
  label_en: string;
  label_ur: string;
  default?: string | number;
}

interface StepDef {
  id: string;
  title_en: string;
  title_ur: string;
}

interface TemplateDetail {
  slug: string;
  title_en: string;
  title_ur: string;
  definition: {
    steps: StepDef[];
    fields: FieldDef[];
    stamp_duty_reminder_en: string;
    stamp_duty_reminder_ur: string;
  };
}

interface DocumentVersion {
  id: string;
  version_number: number;
  change_note: string;
  created_at: string;
}

export function DocumentBuilderPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const docId = searchParams.get("doc");
  const { t } = useTranslation();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [docLang, setDocLang] = useState<"en" | "ur">("en");
  const [stepIdx, setStepIdx] = useState(0);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [previewText, setPreviewText] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [reminder, setReminder] = useState("");
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: template, isLoading } = useQuery({
    queryKey: ["template", slug],
    queryFn: () => apiFetch<TemplateDetail>(`/templates/${slug}`),
    enabled: Boolean(slug),
  });

  const { data: versions, refetch: refetchVersions } = useQuery({
    queryKey: ["doc-versions", docId],
    queryFn: () => apiFetch<DocumentVersion[]>(`/documents/${docId}/versions`),
    enabled: Boolean(docId && getAccessToken()),
  });

  // Load existing document if ?doc= is provided
  useEffect(() => {
    if (!docId || !getAccessToken()) return;
    apiFetch<{
      title: string;
      language: "en" | "ur";
      form_data: Record<string, unknown>;
      rendered_content: string;
    }>(`/documents/${docId}`)
      .then((doc) => {
        setTitle(doc.title);
        setDocLang(doc.language);
        setFormData(doc.form_data || {});
        setPreviewText(doc.rendered_content);
      })
      .catch(() => {});
  }, [docId]);

  // Live preview whenever formData or docLang changes
  useEffect(() => {
    if (!slug) return;
    const timer = setTimeout(() => {
      apiFetch<{
        rendered_content: string;
        validation_errors: Record<string, string>;
        stamp_duty_reminder: string;
      }>(`/templates/${slug}/preview`, {
        method: "POST",
        body: JSON.stringify({ language: docLang, form_data: formData }),
      })
        .then((res) => {
          setPreviewText(res.rendered_content);
          setValidationErrors(res.validation_errors);
          setReminder(res.stamp_duty_reminder);
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [slug, docLang, formData]);

  // Allow ChatCompanion to insert accepted AI clauses into the open document
  useEffect(() => {
    const handler = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      if (text) {
        setPreviewText((prev) => `${prev.trimEnd()}\n\n${text}`);
        pushToast("Inserted AI-generated text — please review before finalizing", "info");
      }
    };
    window.addEventListener("lexpk:insert-clause", handler);
    return () => window.removeEventListener("lexpk:insert-clause", handler);
  }, [pushToast]);

  // Autosave draft if docId already exists
  useEffect(() => {
    if (!docId || !getAccessToken()) return;
    const timer = setTimeout(() => {
      apiFetch(`/documents/${docId}`, {
        method: "PATCH",
        body: JSON.stringify({
          language: docLang,
          form_data: formData,
          rendered_content: previewText,
        }),
      }).catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [docId, docLang, formData, previewText]);

  const handleSave = async (finalize = false) => {
    if (!getAccessToken()) {
      pushToast("Please sign in to save documents", "info");
      navigate("/auth");
      return;
    }
    setSaving(true);
    try {
      const docTitle =
        title || (docLang === "ur" ? template?.title_ur : template?.title_en) || "Draft Document";
      if (!docId) {
        const created = await apiFetch<{ id: string }>("/documents", {
          method: "POST",
          body: JSON.stringify({
            template_slug: slug,
            title: docTitle,
            language: docLang,
            form_data: formData,
            rendered_content: previewText,
          }),
        });
        setSearchParams({ doc: created.id });
        pushToast("Draft created", "success");
      } else {
        await apiFetch(`/documents/${docId}`, {
          method: "PATCH",
          body: JSON.stringify({
            title: docTitle,
            language: docLang,
            status: finalize ? "final" : "draft",
            form_data: formData,
            rendered_content: previewText,
            create_version: true,
            change_note: finalize ? "Finalized version" : "Saved draft snapshot",
          }),
        });
        refetchVersions();
        pushToast(finalize ? "Document finalized" : "Draft saved", "success");
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  if (isLoading || !template) {
    return <Skeleton className="h-96 w-full" />;
  }

  const steps = template.definition.steps || [];
  const currentStep = steps[stepIdx];
  const stepFields = template.definition.fields.filter(
    (f) => !currentStep || f.step === currentStep.id,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-ink">
            {docLang === "ur" ? template.title_ur : template.title_en}
          </h1>
          <p className="text-xs text-ink-muted">Guided bilingual wizard · Live preview & autosave</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[8px] border border-line bg-surface p-0.5">
            <button
              onClick={() => setDocLang("en")}
              className={`rounded-[6px] px-2.5 py-1 text-xs font-medium ${
                docLang === "en" ? "bg-brand text-white" : "text-ink-muted"
              }`}
            >
              EN
            </button>
            <button
              onClick={() => setDocLang("ur")}
              className={`rounded-[6px] px-2.5 py-1 text-xs font-medium ${
                docLang === "ur" ? "bg-brand text-white" : "text-ink-muted"
              }`}
            >
              اردو
            </button>
          </div>
          <Button variant="outline" size="sm" onClick={() => handleSave(false)} disabled={saving}>
            <Save className="h-3.5 w-3.5" /> {t("documents.saveDraft")}
          </Button>
          <Button size="sm" onClick={() => handleSave(true)} disabled={saving}>
            {t("documents.finalize")}
          </Button>
          {docId && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => apiDownload(`/documents/${docId}/export/docx`, `${slug}.docx`)}
              >
                <Download className="h-3.5 w-3.5" /> DOCX
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  apiDownload(`/documents/${docId}/export/pdf`, `${slug}.pdf`).catch((e) =>
                    pushToast(e.message, "error"),
                  )
                }
              >
                <Download className="h-3.5 w-3.5" /> PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Guided Form */}
        <div className="space-y-4">
          <Card className="p-5">
            <Input
              label="Document Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={docLang === "ur" ? template.title_ur : template.title_en}
            />

            {steps.length > 0 && (
              <div className="mt-4 flex gap-2 border-b border-line pb-3">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    onClick={() => setStepIdx(idx)}
                    className={`rounded-[8px] px-3 py-1.5 text-xs font-medium ${
                      idx === stepIdx ? "bg-brand text-white" : "bg-subtle text-ink-muted"
                    }`}
                  >
                    {idx + 1}. {docLang === "ur" ? s.title_ur : s.title_en}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-4 space-y-4">
              {stepFields.map((field) => {
                const label = docLang === "ur" ? field.label_ur : field.label_en;
                const val = String(formData[field.key] ?? field.default ?? "");
                if (field.type === "textarea") {
                  return (
                    <div key={field.key} className="space-y-1.5">
                      <label className="block text-xs font-medium text-ink-muted">{label}</label>
                      <textarea
                        rows={3}
                        value={val}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full rounded-[8px] border border-line bg-surface p-2.5 text-sm text-ink"
                      />
                      {validationErrors[field.key] && (
                        <p className="text-xs text-status-danger">{validationErrors[field.key]}</p>
                      )}
                    </div>
                  );
                }
                return (
                  <Input
                    key={field.key}
                    label={label}
                    type={
                      field.type === "date"
                        ? "date"
                        : field.type === "number" || field.type === "currency_pkr"
                          ? "number"
                          : "text"
                    }
                    value={val}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    error={validationErrors[field.key]}
                  />
                );
              })}
            </div>

            {steps.length > 1 && (
              <div className="mt-6 flex justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                >
                  {t("common.back")}
                </Button>
                <Button
                  size="sm"
                  disabled={stepIdx >= steps.length - 1}
                  onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
                >
                  {t("common.next")}
                </Button>
              </div>
            )}
          </Card>

          {reminder && (
            <Card className="border-brand-accent/40 bg-brand-accent/5 p-4">
              <div className="flex items-start gap-2.5 text-xs text-ink">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
                <div>
                  <p className="font-semibold">{t("documents.stampDutyReminder")}</p>
                  <p className="mt-1 text-ink-muted">{reminder}</p>
                </div>
              </div>
            </Card>
          )}

          {versions && versions.length > 0 && (
            <Card className="p-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold text-ink">
                <History className="h-3.5 w-3.5 text-brand" /> {t("documents.versionHistory")}
              </h3>
              <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
                {versions.map((v) => (
                  <li key={v.id} className="flex justify-between">
                    <span>
                      v{v.version_number} — {v.change_note}
                    </span>
                    <span>{new Date(v.created_at).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Right: Live Editable Preview */}
        <Card className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-line bg-subtle px-4 py-3">
            <span className="text-xs font-semibold text-ink">{t("documents.livePreview")}</span>
            <Badge tone={docLang === "ur" ? "accent" : "brand"}>
              {docLang === "ur" ? "RTL · اردو" : "LTR · English"}
            </Badge>
          </div>
          <textarea
            dir={docLang === "ur" ? "rtl" : "ltr"}
            lang={docLang}
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            className={`min-h-[560px] w-full flex-1 resize-none bg-surface p-6 text-sm text-ink outline-none ${
              docLang === "ur" ? "font-urdu text-base leading-[2.1]" : "leading-relaxed"
            }`}
          />
        </Card>
      </div>
    </div>
  );
}
