import { Scale } from "lucide-react";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { applyDocumentDirection } from "@/i18n";
import { apiFetch, AuthTokens, setSessionTokens } from "@/lib/api";

export function AuthPage() {
  const { t, i18n } = useTranslation();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"individual" | "lawyer">("individual");
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "ur">("en");
  const [resetPreview, setResetPreview] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetRequested, setResetRequested] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signin") {
        const res = await apiFetch<AuthTokens>("/auth/signin", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        setSessionTokens(res);
        i18n.changeLanguage(res.user.preferred_language);
        applyDocumentDirection(res.user.preferred_language);
        pushToast("Signed in to LexPK", "success");
        navigate("/app");
      } else if (mode === "signup") {
        const res = await apiFetch<AuthTokens>("/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
            full_name: fullName,
            role,
            preferred_language: preferredLanguage,
          }),
        });
        setSessionTokens(res);
        i18n.changeLanguage(res.user.preferred_language);
        applyDocumentDirection(res.user.preferred_language);
        pushToast("Account created successfully", "success");
        navigate("/app");
      } else if (!resetRequested) {
        const res = await apiFetch<{ message: string; reset_token_preview?: string }>(
          "/auth/password-reset/request",
          { method: "POST", body: JSON.stringify({ email }) },
        );
        setResetPreview(res.reset_token_preview || null);
        if (res.reset_token_preview) setResetToken(res.reset_token_preview);
        setResetRequested(true);
        pushToast(res.message, "info");
      } else {
        const res = await apiFetch<{ message: string }>("/auth/password-reset/confirm", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, new_password: newPassword }),
        });
        pushToast(res.message, "success");
        setResetRequested(false);
        setResetPreview(null);
        setMode("signin");
      }
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Authentication failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <Link to="/" className="mb-6 flex items-center gap-2 font-bold text-brand">
        <Scale className="h-6 w-6" />
        <span className="text-2xl">LexPK</span>
      </Link>

      <Card className="w-full max-w-md p-6 sm:p-8">
        <h1 className="text-xl font-bold text-ink">
          {mode === "signin"
            ? t("auth.signInTitle")
            : mode === "signup"
              ? t("auth.signUpTitle")
              : t("auth.forgotPassword")}
        </h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === "signup" && (
            <Input
              label={t("auth.fullName")}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Fatima Jinnah"
              required
            />
          )}

          <Input
            label={t("auth.email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@company.pk"
            required
          />

          {mode !== "reset" && (
            <Input
              label={t("auth.password")}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          )}

          {mode === "signup" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {t("auth.role")}
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as "individual" | "lawyer")}
                  className="w-full rounded-[8px] border border-line bg-surface px-3 py-2 text-sm text-ink"
                >
                  <option value="individual">{t("auth.individual")}</option>
                  <option value="lawyer">{t("auth.lawyer")}</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-ink-muted">
                  {t("auth.preferredLanguage")}
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as "en" | "ur")}
                  className="w-full rounded-[8px] border border-line bg-surface px-3 py-2 text-sm text-ink"
                >
                  <option value="en">English</option>
                  <option value="ur">اردو</option>
                </select>
              </div>
            </div>
          )}

          {resetPreview && (
            <div className="rounded-[8px] border border-brand/30 bg-brand/5 p-3 text-xs text-ink">
              Dev email stub token: <code className="break-all font-mono">{resetPreview}</code>
            </div>
          )}

          {mode === "reset" && resetRequested && (
            <>
              <Input
                label="Reset Token"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
            </>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading
              ? t("common.loading")
              : mode === "signin"
                ? t("nav.signIn")
                : mode === "signup"
                  ? t("landing.ctaPrimary")
                  : resetRequested
                    ? "Confirm New Password"
                    : "Send Reset Link"}
          </Button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
          {mode === "signin" ? (
            <>
              <button onClick={() => setMode("signup")} className="hover:text-brand">
                {t("auth.noAccount")} <span className="font-semibold text-brand">Sign up</span>
              </button>
              <button onClick={() => setMode("reset")} className="hover:text-brand">
                {t("auth.forgotPassword")}
              </button>
            </>
          ) : (
            <button onClick={() => setMode("signin")} className="hover:text-brand">
              {t("auth.hasAccount")} <span className="font-semibold text-brand">{t("nav.signIn")}</span>
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
