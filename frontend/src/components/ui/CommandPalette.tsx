import * as DialogPrimitive from "@radix-ui/react-dialog";
import { FileText, Gavel, LayoutDashboard, Search, Sparkles, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

interface CommandItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  keywords: string;
}

const COMMANDS: CommandItem[] = [
  { label: "Dashboard", path: "/app", icon: <LayoutDashboard className="h-4 w-4" />, keywords: "home overview stats" },
  { label: "Template Library", path: "/app/templates", icon: <FileText className="h-4 w-4" />, keywords: "rental lease contract notice" },
  { label: "My Documents", path: "/app/documents", icon: <FileText className="h-4 w-4" />, keywords: "drafts pdf docx" },
  { label: "AI Lawyer Assistant", path: "/app/ai-lawyer", icon: <Gavel className="h-4 w-4" />, keywords: "statute law question" },
  { label: "AI Document Tools", path: "/app/ai-tools", icon: <Sparkles className="h-4 w-4" />, keywords: "draft clause review translate" },
  { label: "Ask a Licensed Advocate", path: "/app/advocates", icon: <Users className="h-4 w-4" />, keywords: "lawyer advocate bar council" },
];

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onOpenChange]);

  const filtered = COMMANDS.filter(
    (c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.keywords.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs" />
        <DialogPrimitive.Content className="fixed start-1/2 top-[18%] z-50 w-[92vw] max-w-lg -translate-x-1/2 rounded-[14px] border border-line bg-surface shadow-[var(--shadow-lg)]">
          <DialogPrimitive.Title className="sr-only">Command Palette</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <Search className="h-4 w-4 text-ink-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to templates, documents, AI Lawyer..."
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
            />
            <kbd className="rounded bg-subtle px-1.5 py-0.5 text-[10px] text-ink-muted">ESC</kbd>
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-ink-muted">No matching commands</p>
            ) : (
              filtered.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    navigate(item.path);
                    onOpenChange(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-start text-sm text-ink hover:bg-subtle"
                >
                  <span className="text-brand">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
