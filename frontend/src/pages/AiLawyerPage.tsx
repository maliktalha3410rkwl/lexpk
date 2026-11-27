import { useQuery } from "@tanstack/react-query";
import { Gavel, Send, ShieldAlert } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MarkdownText } from "@/components/ui/MarkdownText";
import { getAccessToken, getApiBase } from "@/lib/api";

interface ChatSession {
  id: string;
  title: string;
  language: string;
  updated_at: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ act: string; section: string; title: string }>;
}

export function AiLawyerPage() {
  const { t } = useTranslation();
  const [lang, setLang] = useState<"en" | "ur">("en");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);

  const { data: sessions } = useQuery({
    queryKey: ["ai-sessions"],
    queryFn: async () => {
      const res = await fetch(`${getApiBase()}/ai/sessions`, {
        headers: { Authorization: `Bearer ${getAccessToken()}` },
      });
      return (await res.json()) as ChatSession[];
    },
    enabled: Boolean(getAccessToken()),
  });

  const loadSession = async (id: string) => {
    setSessionId(id);
    const res = await fetch(`${getApiBase()}/ai/sessions/${id}/messages`, {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
    });
    const data = (await res.json()) as Message[];
    setMessages(data);
  };

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    const token = getAccessToken();
    if (!token) {
      setMessages([{ role: "assistant", content: "Please sign in to consult the AI Lawyer." }]);
      return;
    }

    const q = prompt.trim();
    setPrompt("");
    setMessages((prev) => [...prev, { role: "user", content: q }, { role: "assistant", content: "" }]);
    setLoading(true);

    try {
      const res = await fetch(`${getApiBase()}/ai/lawyer/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: q, session_id: sessionId, language: lang, context_page: "/app/ai-lawyer" }),
      });
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (reader) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() || "";
        for (const p of parts) {
          if (!p.startsWith("data:")) continue;
          const payload = JSON.parse(p.slice(5).trim());
          if (payload.type === "meta") {
            setSessionId(payload.session_id);
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                citations: payload.citations,
              };
              return copy;
            });
          } else if (payload.type === "delta") {
            setMessages((prev) => {
              const copy = [...prev];
              copy[copy.length - 1] = {
                ...copy[copy.length - 1],
                content: copy[copy.length - 1].content + payload.content,
              };
              return copy;
            });
          }
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <Card className="p-4 lg:col-span-1">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Consultations</h2>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSessionId(null);
              setMessages([]);
            }}
          >
            New
          </Button>
        </div>
        <div className="mt-3 space-y-1.5">
          {sessions?.map((s) => (
            <button
              key={s.id}
              onClick={() => loadSession(s.id)}
              className={`w-full truncate rounded-[8px] px-3 py-2 text-start text-xs ${
                sessionId === s.id ? "bg-brand text-white" : "text-ink-muted hover:bg-subtle"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex h-[620px] flex-col overflow-hidden lg:col-span-3">
        <div className="flex items-center justify-between border-b border-line bg-subtle px-5 py-3">
          <div className="flex items-center gap-2">
            <Gavel className="h-4 w-4 text-brand" />
            <span className="text-sm font-semibold text-ink">{t("nav.aiLawyer")}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang((l) => (l === "en" ? "ur" : "en"))}
              className="rounded-[8px] border border-line bg-surface px-2.5 py-1 text-xs font-medium"
            >
              {lang === "en" ? "اردو" : "English"}
            </button>
            <Link to="/app/advocates">
              <Button variant="outline" size="sm">
                {t("ai.connectAdvocate")}
              </Button>
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-line bg-brand-accent/10 px-5 py-2 text-xs text-ink">
          <ShieldAlert className="h-4 w-4 text-brand-accent" />
          <span>{t("app.notLegalAdvice")}</span>
        </div>

        <div dir={lang === "ur" ? "rtl" : "ltr"} className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {messages.length === 0 && (
            <div className="space-y-2 text-xs text-ink-muted">
              <p className="font-semibold text-ink">Try asking about Pakistani statutes:</p>
              <p>• What does Section 5 of the Punjab Rented Premises Act 2009 require?</p>
              <p>• When is lease registration compulsory under the Registration Act 1908?</p>
              <p>• معاہدہ ایکٹ 1872 کی دفعہ 10 کے تحت معاہدے کی شرائط کیا ہیں؟</p>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-[12px] p-4 ${
                m.role === "user"
                  ? "ms-12 bg-brand text-white"
                  : "me-8 border border-line bg-canvas text-ink"
              }`}
            >
              {m.role === "assistant" ? (
                <MarkdownText content={m.content || "..."} />
              ) : (
                <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              )}
              {m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {m.citations.map((c) => (
                    <Badge key={`${c.act}-${c.section}`} tone="brand">
                      {c.act} · {c.section}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={ask} className="flex gap-2 border-t border-line p-4">
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t("ai.askPlaceholder")}
            className="flex-1 rounded-[10px] border border-line bg-canvas px-4 py-2.5 text-sm text-ink outline-none"
          />
          <Button type="submit" disabled={loading}>
            <Send className="h-4 w-4" /> {t("ai.send")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
