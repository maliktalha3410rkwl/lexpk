import { useQuery } from "@tanstack/react-query";
import { MapPin, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api";
import { formatPKR } from "@/lib/utils";

interface Advocate {
  id: string;
  full_name: string;
  bar_council_id: string;
  city: string;
  province: string;
  specialties: string[];
  experience_years: number;
  bio_en: string;
  bio_ur: string;
  consultation_fee_pkr: number;
}

export function AdvocatesPage() {
  const { i18n, t } = useTranslation();
  const { pushToast } = useToast();
  const [selected, setSelected] = useState<Advocate | null>(null);
  const [summary, setSummary] = useState("");

  const { data: advocates } = useQuery({
    queryKey: ["advocates"],
    queryFn: () => apiFetch<Advocate[]>("/advocates"),
  });

  const submitHandoff = async () => {
    if (!selected || !summary.trim()) return;
    try {
      const res = await apiFetch<{ message: string }>("/advocates/handoff", {
        method: "POST",
        body: JSON.stringify({ advocate_id: selected.id, summary }),
      });
      pushToast(res.message, "success");
      setSelected(null);
      setSummary("");
    } catch (e) {
      pushToast(e instanceof Error ? e.message : "Sign in required", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">{t("nav.advocates")}</h1>
        <p className="text-sm text-ink-muted">
          Connect with verified Pakistani Bar Council advocates for formal legal advice and document review.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {advocates?.map((adv) => (
          <Card key={adv.id} className="flex flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between">
                <Badge tone="success">
                  <ShieldCheck className="h-3 w-3" /> Verified
                </Badge>
                <span className="text-xs text-ink-muted">{adv.bar_council_id}</span>
              </div>
              <h2 className="mt-3 text-base font-semibold text-ink">{adv.full_name}</h2>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                <MapPin className="h-3.5 w-3.5" /> {adv.city}, {adv.province} · {adv.experience_years} yrs
              </p>
              <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                {i18n.language === "ur" ? adv.bio_ur : adv.bio_en}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {adv.specialties.map((s) => (
                  <Badge key={s}>{s}</Badge>
                ))}
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
              <span className="text-xs font-semibold text-ink">
                {formatPKR(adv.consultation_fee_pkr)}
              </span>
              <Button size="sm" onClick={() => setSelected(adv)}>
                Request Review
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {selected && (
        <Card className="border-brand p-5">
          <h3 className="text-sm font-semibold text-ink">
            Request Consultation with {selected.full_name}
          </h3>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Briefly describe your contract or legal matter..."
            className="mt-3 w-full rounded-[8px] border border-line bg-canvas p-3 text-sm"
          />
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelected(null)}>
              {t("common.cancel")}
            </Button>
            <Button size="sm" onClick={submitHandoff}>
              Submit Handoff
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
