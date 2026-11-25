import { Sparkles, Upload } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { apiFetch, getAccessToken, getApiBase } from "@/lib/api";

export function AiToolsPage() {
  const { t } = useTranslation();
  const { pushToast } = useToast();
  const [tab, setTab] = useState<"draft" | "explain" | "review" | "translate">("draft");

  // Draft Clause state
  const [desc, setDesc] = useState("");
  const [draftResult, setDraftResult] = useState<{ clause_en: string; clause_ur: string } | null>(null);

  // Explain state
  const [clauseInput, setClauseInput] = useState("");
  const [explainLang, setExplainLang] = useState<"en" | "ur">("ur");
  const [explainOut, setExplainOut] = useState("");

  // Review state
  const [reviewOut, setReviewOut] = useState<{
    summary: string;
    issues: Array<{ severity: string; issue: string; suggested_fix: string }>;
  } | null>(null);

  // Translate state
  const [translateIn, setTranslateIn] = useState("");
  const [translateTarget, setTranslateTarget] = useState<"ur" | "en">("ur");
  const [translateOut, setTranslateOut] = useState<{
    translated_text: string;
    glossary_terms_used: Record<string, string>;
  } | null>(null);

  const [busy, setBusy] = useState(false);

  const runDraft = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ clause_en: string; clause_ur: string }>("/ai/tools/draft-clause", {
        method: "POST",
        body: JSON.stringify({ description: desc, document_type: "contract" }),
      });
      setDraftResult(res);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const runExplain = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{ explanation: string }>("/ai/tools/explain", {
        method: "POST",
        body: JSON.stringify({ clause_text: clauseInput, target_language: explainLang }),
      });
      setExplainOut(res.explanation);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const runReview = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("language", "en");
      const res = await fetch(`${getApiBase()}/ai/tools/review`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getAccessToken()}` },
        body: fd,
      });
      if (!res.ok) throw new Error("Review failed");
      setReviewOut(await res.json());
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Review failed", "error");
    } finally {
      setBusy(false);
    }
  };

  const runTranslate = async () => {
    setBusy(true);
    try {
      const res = await apiFetch<{
        translated_text: string;
        glossary_terms_used: Record<string, string>;
      }>("/ai/tools/translate", {
        method: "POST",
        body: JSON.stringify({
          text: translateIn,
          source_language: translateTarget === "ur" ? "en" : "ur",
          target_language: translateTarget,
        }),
      });
      setTranslateOut(res);
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("nav.aiTools")}</h1>
        <p className="text-sm text-ink-muted">
          Groq-powered clause drafting, plain-language explanation, PDF/DOCX contract review, and glossary translation.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "draft", label: "Draft Clause (EN/UR)" },
          { id: "explain", label: "Plain Language Explainer" },
          { id: "review", label: "Contract Risk Review" },
          { id: "translate", label: "Glossary Translate" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-[10px] px-4 py-2 text-xs font-medium ${
              tab === item.id ? "bg-brand text-white" : "border border-line bg-surface text-ink-muted"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "draft" && (
        <Card className="space-y-4 p-6">
          <textarea
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Describe the clause you need (e.g., 30-day termination notice with full utility bill clearance)..."
            className="w-full rounded-[8px] border border-line bg-canvas p-3 text-sm"
          />
          <Button onClick={runDraft} disabled={busy || !desc.trim()}>
            <Sparkles className="h-4 w-4" /> Draft Bilingual Clause
          </Button>
          {draftResult && (
            <div className="space-y-3 rounded-[10px] border border-line bg-canvas p-4">
              <Badge tone="warning">{t("ai.aiGeneratedLabel")}</Badge>
              <div>
                <p className="text-xs font-semibold text-ink-muted">English</p>
                <textarea
                  rows={3}
                  value={draftResult.clause_en}
                  onChange={(e) => setDraftResult({ ...draftResult, clause_en: e.target.value })}
                  className="mt-1 w-full rounded border border-line bg-surface p-2 text-sm"
                />
              </div>
              <div dir="rtl">
                <p className="text-xs font-semibold text-ink-muted">اردو</p>
                <textarea
                  rows={3}
                  value={draftResult.clause_ur}
                  onChange={(e) => setDraftResult({ ...draftResult, clause_ur: e.target.value })}
                  className="mt-1 w-full rounded border border-line bg-surface p-2 font-urdu text-sm"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      {tab === "explain" && (
        <Card className="space-y-4 p-6">
          <textarea
            rows={4}
            value={clauseInput}
            onChange={(e) => setClauseInput(e.target.value)}
            placeholder="Paste a complex legal clause..."
            className="w-full rounded-[8px] border border-line bg-canvas p-3 text-sm"
          />
          <div className="flex items-center gap-3">
            <select
              value={explainLang}
              onChange={(e) => setExplainLang(e.target.value as "en" | "ur")}
              className="rounded-[8px] border border-line bg-surface px-3 py-2 text-sm"
            >
              <option value="ur">Explain in Simple Urdu</option>
              <option value="en">Explain in Plain English</option>
            </select>
            <Button onClick={runExplain} disabled={busy || !clauseInput.trim()}>
              Explain Clause
            </Button>
          </div>
          {explainOut && (
            <div className="space-y-2 rounded-[10px] border border-line bg-canvas p-4 text-sm">
              <Badge tone="warning">{t("ai.aiGeneratedLabel")}</Badge>
              <p dir={explainLang === "ur" ? "rtl" : "ltr"} className="whitespace-pre-wrap">
                {explainOut}
              </p>
            </div>
          )}
        </Card>
      )}

      {tab === "review" && (
        <Card className="space-y-4 p-6">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed border-line bg-canvas p-8 text-center hover:border-brand">
            <Upload className="mb-2 h-6 w-6 text-brand" />
            <span className="text-sm font-medium text-ink">Upload Contract (.pdf, .docx, .txt)</span>
            <span className="mt-1 text-xs text-ink-muted">
              Checks missing clauses, one-sided terms, and unclear PKR amounts or dates
            </span>
            <input type="file" accept=".pdf,.docx,.txt" onChange={runReview} className="hidden" />
          </label>
          {reviewOut && (
            <div className="space-y-3">
              <Badge tone="warning">{t("ai.aiGeneratedLabel")}</Badge>
              <p className="text-sm font-medium text-ink">{reviewOut.summary}</p>
              {reviewOut.issues.map((issue, idx) => (
                <div key={idx} className="rounded-[10px] border border-line bg-canvas p-3 text-xs">
                  <Badge tone={issue.severity === "high" ? "danger" : "warning"}>{issue.severity}</Badge>
                  <p className="mt-1.5 font-semibold text-ink">{issue.issue}</p>
                  <p className="mt-1 text-ink-muted">Suggested fix: {issue.suggested_fix}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === "translate" && (
        <Card className="space-y-4 p-6">
          <textarea
            rows={4}
            value={translateIn}
            onChange={(e) => setTranslateIn(e.target.value)}
            placeholder="Paste legal text to translate with consistent EN/UR terminology..."
            className="w-full rounded-[8px] border border-line bg-canvas p-3 text-sm"
          />
          <div className="flex items-center gap-3">
            <select
              value={translateTarget}
              onChange={(e) => setTranslateTarget(e.target.value as "ur" | "en")}
              className="rounded-[8px] border border-line bg-surface px-3 py-2 text-sm"
            >
              <option value="ur">English → Urdu (اردو)</option>
              <option value="en">Urdu → English</option>
            </select>
            <Button onClick={runTranslate} disabled={busy || !translateIn.trim()}>
              Translate
            </Button>
          </div>
          {translateOut && (
            <div className="space-y-2 rounded-[10px] border border-line bg-canvas p-4 text-sm">
              <Badge tone="warning">{t("ai.aiGeneratedLabel")}</Badge>
              <p dir={translateTarget === "ur" ? "rtl" : "ltr"} className="whitespace-pre-wrap">
                {translateOut.translated_text}
              </p>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
