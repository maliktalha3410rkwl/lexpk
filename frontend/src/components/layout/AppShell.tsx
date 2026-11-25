import {
  Bell,
  FileText,
  Gavel,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { applyDocumentDirection } from "@/i18n";
import { clearSessionTokens, getStoredUser } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { Footer } from "./Footer";

export function AppShell({ companionSlot }: { companionSlot?: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const user = getStoredUser();

  const toggleLanguage = () => {
    const next = i18n.language === "ur" ? "en" : "ur";
    i18n.changeLanguage(next);
    applyDocumentDirection(next);
  };

  const handleSignOut = () => {
    clearSessionTokens();
    navigate("/auth");
  };

  const navItems = [
    { to: "/app", label: t("nav.dashboard"), icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: "/app/templates", label: t("nav.templates"), icon: <FileText className="h-4 w-4" /> },
    { to: "/app/documents", label: t("nav.documents"), icon: <FileText className="h-4 w-4" /> },
    { to: "/app/ai-lawyer", label: t("nav.aiLawyer"), icon: <Gavel className="h-4 w-4" /> },
    { to: "/app/ai-tools", label: t("nav.aiTools"), icon: <Sparkles className="h-4 w-4" /> },
    { to: "/app/advocates", label: t("nav.advocates"), icon: <Users className="h-4 w-4" /> },
    { to: "/app/settings", label: t("nav.settings"), icon: <Settings className="h-4 w-4" /> },
  ];
  if (user?.role === "admin") {
    navItems.push({ to: "/app/admin", label: t("nav.admin"), icon: <Shield className="h-4 w-4" /> });
  }

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-e border-line bg-surface transition-smooth lg:flex lg:flex-col",
          collapsed ? "w-16" : "w-64",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-brand">
            <Scale className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="text-lg tracking-tight">LexPK</span>}
          </Link>
          <button
            aria-label="Toggle sidebar"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-md p-1.5 text-ink-muted hover:bg-subtle hover:text-ink"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium transition-smooth",
                  isActive
                    ? "bg-brand text-white shadow-sm"
                    : "text-ink-muted hover:bg-subtle hover:text-ink",
                )
              }
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {!collapsed && (
          <div className="m-3 rounded-[10px] border border-line bg-subtle/70 p-3 text-xs text-ink-muted">
            <p className="font-semibold text-ink">{t("app.notLegalAdvice")}</p>
            <p className="mt-1">Review drafts with a licensed Pakistani advocate.</p>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-64 flex-col bg-surface p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2 font-bold text-brand">
                <Scale className="h-5 w-5" /> LexPK
              </span>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-3 rounded-[10px] px-3 py-2 text-sm font-medium",
                      isActive ? "bg-brand text-white" : "text-ink-muted hover:bg-subtle",
                    )
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2">
            <button
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-2 text-ink-muted hover:bg-subtle lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={() => setPaletteOpen(true)}
              className="flex w-52 items-center justify-between rounded-[8px] border border-line bg-canvas px-3 py-1.5 text-xs text-ink-muted hover:border-brand/40 sm:w-72"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t("nav.searchPlaceholder")}</span>
              </span>
              <kbd className="hidden rounded bg-subtle px-1.5 py-0.5 text-[10px] sm:inline">Ctrl+K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleLanguage}
              className="rounded-[8px] border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-subtle"
              aria-label="Switch language between English and Urdu"
            >
              {i18n.language === "ur" ? "English" : "اردو"}
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-[8px] border border-line bg-canvas p-2 text-ink-muted hover:bg-subtle hover:text-ink"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-[8px] border border-line bg-canvas p-2 text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute end-1.5 top-1.5 h-2 w-2 rounded-full bg-brand-accent" />
              </button>
              {notifOpen && (
                <div className="absolute end-0 mt-2 w-72 rounded-[12px] border border-line bg-surface p-3 shadow-[var(--shadow-md)]">
                  <p className="text-xs font-semibold text-ink">Notifications</p>
                  <p className="mt-2 text-xs text-ink-muted">
                    Stamp duty & registration reminders are active on all property and lease templates.
                  </p>
                </div>
              )}
            </div>

            {user ? (
              <div className="flex items-center gap-2 border-s border-line ps-2">
                <span className="hidden text-xs font-medium text-ink sm:inline">{user.full_name}</span>
                <button
                  onClick={handleSignOut}
                  aria-label={t("nav.signOut")}
                  className="rounded-[8px] p-2 text-ink-muted hover:bg-subtle hover:text-status-danger"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="rounded-[8px] bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-hover"
              >
                {t("nav.signIn")}
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>

        <Footer />
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      {companionSlot}
    </div>
  );
}
