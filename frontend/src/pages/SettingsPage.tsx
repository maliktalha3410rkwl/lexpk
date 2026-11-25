import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { applyDocumentDirection } from "@/i18n";
import { apiFetch, getStoredUser, setSessionTokens, getAccessToken, getRefreshToken, User } from "@/lib/api";

export function SettingsPage() {
  const { i18n, t } = useTranslation();
  const { pushToast } = useToast();
  const stored = getStoredUser();
  const [fullName, setFullName] = useState(stored?.full_name || "");
  const [lang, setLang] = useState<"en" | "ur">(stored?.preferred_language || "en");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updated = await apiFetch<User>("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({ full_name: fullName, preferred_language: lang }),
      });
      const access = getAccessToken();
      const refresh = getRefreshToken();
      if (access && refresh) {
        setSessionTokens({
          access_token: access,
          refresh_token: refresh,
          token_type: "bearer",
          expires_in: 900,
          user: updated,
        });
      }
      i18n.changeLanguage(lang);
      applyDocumentDirection(lang);
      pushToast("Profile updated", "success");
    } catch (err) {
      pushToast(err instanceof Error ? err.message : "Update failed", "error");
    }
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-ink">{t("nav.settings")}</h1>
      <Card className="p-6">
        <form onSubmit={save} className="space-y-4">
          <Input label={t("auth.fullName")} value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              {t("auth.preferredLanguage")}
            </label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as "en" | "ur")}
              className="w-full rounded-[8px] border border-line bg-surface px-3 py-2 text-sm"
            >
              <option value="en">English (LTR)</option>
              <option value="ur">اردو (RTL)</option>
            </select>
          </div>
          <Button type="submit">{t("common.save")}</Button>
        </form>
      </Card>
    </div>
  );
}
