import { Check, Copy, Gavel, History, MessageSquare, PlusCircle, Send, X } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router-dom";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MarkdownText } from "@/components/ui/MarkdownText";
import { apiFetch, getAccessToken, getApiBase } from "@/lib/api";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
  citations?: Array<{ act: string; section: string; title: string }>;
}

interface SessionSummary {
  id: string;
  title: string;
}

export function ChatCompanion() {
  const { t } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const activeDocId = searchParams.get("doc") || undefined;
  const isOnBuilder = location.pathname.startsWith("/app/builder/");

  const [open, setOpen] = useState(false);
  const [chatLang, setChatLang] = useState<"en" | "ur">("en");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && getAccessToken()) {
      apiFetch<SessionSummary[]>("/ai/sessions")
        .then(setSessions)
        .catch(() => {});
    }
  }, [open]);

  const loadSession = async (id: string) => {
    try {
      const msgs = await apiFetch<ChatMsg[]>(`/ai/sessions/${id}/messages`);
      setSessionId(id);
      setMessages(msgs);
      setShowHistory(false);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || streaming) return;
    const token = getAccessToken();
    if (!token) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Please sign in first to use the AI Companion." },
      ]);
      return;
    }

    const userText = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userText }, { role: "assistant", content: "" }]);
    setStreaming(true);

    try {
      const res = await fetch(`${getApiBase()}/ai/lawyer/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: userText,
          session_id: sessionId,
          language: chatLang,
          context_page: location.pathname,
          context_document_id: activeDocId,
        }),
      });

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("Stream unavailable");

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const payload = JSON.parse(line.slice(5).trim());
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
    } catch {
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = {
          role: "assistant",
          content: "Unable to reach AI service right now. Please try again.",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  };

  const copyText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={t("ai.companionTitle")}
        className="fixed bottom-5 end-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-brand p-3.5 text-white shadow-[var(--shadow-lg)] transition-smooth hover:bg-brand-hover"
      >
        {open ? <X className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
      </button>

      {open && (
        <section
          aria-label={t("ai.companionTitle")}
          className="fixed bottom-20 end-4 z-40 flex h-[500px] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-[14px] border border-line bg-surface shadow-[var(--shadow-lg)] sm:end-5"
        >
          <div className="flex items-center justify-between border-b border-line bg-brand px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Gavel className="h-4 w-4" />
              <span className="text-sm font-semibold">{t("ai.companionTitle")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowHistory((h) => !h)}
                aria-label="Conversation history"
                className="rounded bg-white/15 p-1 hover:bg-white/25"
              >
                <History className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setChatLang((l) => (l === "en" ? "ur" : "en"))}
                className="rounded bg-white/15 px-2 py-0.5 text-xs font-medium hover:bg-white/25"
              >
                {chatLang === "en" ? "اردو" : "EN"}
              </button>
            </div>
          </div>

          <div className="border-b border-line bg-brand-accent/10 px-3 py-1.5 text-[11px] text-ink-muted">
            {t("app.notLegalAdvice")} {activeDocId ? "· Linked to active document" : ""}
          </div>

          {showHistory && (
            <div className="max-h-36 overflow-y-auto border-b border-line bg-subtle/60 p-2 text-xs">
              <button
                onClick={() => {
                  setSessionId(null);
                  setMessages([]);
                  setShowHistory(false);
                }}
                className="mb-1 w-full rounded px-2 py-1 text-start font-semibold text-brand hover:bg-surface"
              >
                + New Conversation
              </button>
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => loadSession(s.id)}
                  className="block w-full truncate rounded px-2 py-1 text-start text-ink-muted hover:bg-surface hover:text-ink"
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}

          <div
            dir={chatLang === "ur" ? "rtl" : "ltr"}
            className="flex-1 space-y-3 overflow-y-auto p-4 text-sm"
          >
            {messages.length === 0 && (
              <p className="text-xs text-ink-muted">
                Ask about the current document, missing clauses, or Pakistani statutes (Contract Act 1872, Stamp Act 1899, Rent Laws).
              </p>
            )}
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-[10px] p-3 ${
                  m.role === "user"
                    ? "ms-8 bg-brand text-white"
                    : "me-4 border border-line bg-canvas text-ink"
                }`}
              >
                {m.role === "assistant" ? (
                  <MarkdownText content={m.content || "..."} />
                ) : (
                  <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                )}
                {m.citations && m.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.citations.map((c) => (
                      <Badge key={`${c.act}-${c.section}`} tone="brand">
                        {c.act} · {c.section}
                      </Badge>
                    ))}
                  </div>
                )}
                {m.role === "assistant" && m.content && (
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      onClick={() => copyText(m.content, idx)}
                      className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink"
                    >
                      {copiedIdx === idx ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedIdx === idx ? t("ai.copied") : t("ai.copy")}
                    </button>
                    {isOnBuilder && (
                      <button
                        onClick={() =>
                          window.dispatchEvent(
                            new CustomEvent("lexpk:insert-clause", { detail: m.content }),
                          )
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-brand hover:underline"
                      >
                        <PlusCircle className="h-3 w-3" /> {t("ai.acceptAndInsert")}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 border-t border-line p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("ai.askPlaceholder")}
              className="flex-1 rounded-[8px] border border-line bg-canvas px-3 py-2 text-xs text-ink outline-none"
            />
            <Button type="submit" size="sm" disabled={streaming}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </section>
      )}
    </>
  );
}
