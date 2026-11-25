import {
  ArrowRight,
  Check,
  FileCheck2,
  Gavel,
  Languages,
  Moon,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { applyDocumentDirection } from "@/i18n";
import { useTheme } from "@/lib/theme";

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const [previewLang, setPreviewLang] = useState<"en" | "ur">("en");

  const toggleLanguage = () => {
    const next = i18n.language === "ur" ? "en" : "ur";
    i18n.changeLanguage(next);
    applyDocumentDirection(next);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-bold text-brand">
            <Scale className="h-6 w-6" />
            <span className="text-xl tracking-tight">LexPK</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={toggleLanguage}
              className="rounded-[8px] border border-line bg-canvas px-2.5 py-1.5 text-xs font-semibold hover:bg-subtle"
            >
              {i18n.language === "ur" ? "English" : "اردو"}
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-[8px] border border-line bg-canvas p-2 text-ink-muted hover:bg-subtle"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/auth">
              <Button variant="ghost" size="sm">
                {t("nav.signIn")}
              </Button>
            </Link>
            <Link to="/app">
              <Button size="sm">{t("landing.ctaPrimary")}</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <Badge tone="brand" className="mb-5">
            {t("landing.badge")}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl sm:leading-[1.15]">
            {t("landing.heroTitle")}
          </h1>
          <p className="mt-5 text-base text-ink-muted sm:text-lg">{t("landing.heroSubtitle")}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/app/templates">
              <Button size="lg">
                {t("landing.ctaPrimary")} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/app/ai-lawyer">
              <Button variant="outline" size="lg">
                {t("nav.aiLawyer")}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-line bg-surface/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-ink">{t("landing.featuresTitle")}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <FileCheck2 className="h-5 w-5 text-brand" />,
                title: "14+ Pakistani Templates",
                desc: "Rental, commercial lease, employment, NDA, POA, demand & termination notices with stamp-duty reminders.",
              },
              {
                icon: <Languages className="h-5 w-5 text-brand" />,
                title: "True EN & اردو RTL",
                desc: "Identical legal structure in English and Urdu with Nastaliq PDF export and PKR amounts in words.",
              },
              {
                icon: <Gavel className="h-5 w-5 text-brand" />,
                title: "Statute-Grounded AI Lawyer",
                desc: "Retrieves sections from Contract Act 1872, Stamp Act 1899, Punjab & Sindh Rent Laws before answering.",
              },
              {
                icon: <Sparkles className="h-5 w-5 text-brand" />,
                title: "Clause & Contract Review",
                desc: "Upload PDF or DOCX contracts to spot one-sided terms, missing notice periods, and unclear amounts.",
              },
            ].map((f) => (
              <Card key={f.title} className="p-5">
                <div className="mb-3 inline-flex rounded-[10px] bg-brand/10 p-2.5">{f.icon}</div>
                <h3 className="text-base font-semibold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm text-ink-muted">{f.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Sample Bilingual Document Preview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <h2 className="text-2xl font-bold text-ink">{t("landing.previewTitle")}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Toggle between English and Urdu to inspect our live Residential Rental Agreement structure.
            </p>
          </div>
          <div className="flex rounded-[10px] border border-line bg-surface p-1">
            <button
              onClick={() => setPreviewLang("en")}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-medium ${
                previewLang === "en" ? "bg-brand text-white" : "text-ink-muted"
              }`}
            >
              English (LTR)
            </button>
            <button
              onClick={() => setPreviewLang("ur")}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-medium ${
                previewLang === "ur" ? "bg-brand text-white" : "text-ink-muted"
              }`}
            >
              اردو (RTL)
            </button>
          </div>
        </div>

        <Card className="mt-6 overflow-hidden">
          <div className="border-b border-line bg-subtle px-5 py-3 text-xs font-medium text-ink-muted">
            Punjab Rented Premises Act 2009 — Sample Preview
          </div>
          {previewLang === "en" ? (
            <div className="space-y-3 p-6 text-sm leading-relaxed">
              <h3 className="text-lg font-bold text-ink">RESIDENTIAL TENANCY AGREEMENT</h3>
              <p>
                This Tenancy Agreement is made at Lahore on <strong>25 November 2026</strong> between{" "}
                <strong>Tariq Mahmood</strong> (Landlord, CNIC 35202-1234567-1) and{" "}
                <strong>Sanaullah Khan</strong> (Tenant).
              </p>
              <p>
                <strong>1. Monthly Rent:</strong> PKR 85,000 (Pakistani Rupees Eighty-Five Thousand Only),
                payable on or before the 5th day of each calendar month.
              </p>
              <p className="rounded-md bg-brand-accent/10 p-3 text-xs text-ink">
                <ShieldCheck className="me-1.5 inline h-4 w-4 text-brand-accent" />
                <strong>Stamp Duty & Registration Reminder:</strong> Under the Stamp Act 1899 (Punjab) and
                Punjab Rented Premises Act 2009, tenancy agreements must be executed on appropriate e-stamp
                paper and particulars registered with the Rent Registrar within 30 days.
              </p>
            </div>
          ) : (
            <div dir="rtl" lang="ur" className="space-y-4 p-6 font-urdu text-base leading-[2.2]">
              <h3 className="text-xl font-bold text-ink">رہائشی کرایہ نامہ</h3>
              <p>
                یہ کرایہ نامہ بمقام لاہور مورخہ <strong>25 نومبر 2026</strong> کو{" "}
                <strong>طارق محمود</strong> (مالک مکان) اور <strong>ثناء اللہ خان</strong> (کرایہ دار) کے
                درمیان طے پایا۔
              </p>
              <p>
                <strong>1. ماہانہ کرایہ:</strong> مبلغ 85,000 روپے (پچاسی ہزار روپے فقط)، جو ہر ماہ کی 5
                تاریخ سے قبل ادا کیا جائے گا۔
              </p>
              <p className="rounded-md bg-brand-accent/10 p-3 text-xs text-ink">
                <strong>اسٹامپ ڈیوٹی اور رجسٹریشن کی یاد دہانی:</strong> اسٹامپ ایکٹ 1899 اور پنجاب رینٹڈ
                پریمیسز ایکٹ 2009 کے تحت کرایہ نامہ مجوزہ ای اسٹامپ پیپر پر تحریر اور رینٹ رجسٹرار کے پاس
                رجسٹر کروانا لازم ہے۔
              </p>
            </div>
          )}
        </Card>
      </section>

      {/* Testimonials & Pricing */}
      <section className="border-t border-line bg-surface/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold text-ink">{t("landing.testimonialsTitle")}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                quote: "Drafting bilingual tenancy agreements for clients in Gulberg used to take two hours. LexPK does it in five minutes.",
                author: "Adv. Humayun Raza, Lahore High Court",
              },
              {
                quote: "The Urdu Nastaliq PDF output and PKR-in-words formatting are spot on for our Karachi operations.",
                author: "Zainab Qureshi, COO at Indus Logistics",
              },
              {
                quote: "Having Contract Act 1872 citations right inside the AI assistant saves our legal team constant lookups.",
                author: "Kamran Siddiqui, Startup Founder, Islamabad",
              },
            ].map((item) => (
              <Card key={item.author} className="p-5">
                <p className="text-sm italic text-ink-muted">“{item.quote}”</p>
                <p className="mt-3 text-xs font-semibold text-ink">{item.author}</p>
              </Card>
            ))}
          </div>

          <h2 className="mt-16 text-center text-2xl font-bold text-ink">{t("landing.pricingTitle")}</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "PKR 0",
                period: "/ month",
                features: ["5 document drafts / month", "EN & UR templates", "DOCX & PDF export"],
              },
              {
                name: "Pro Practice",
                price: "PKR 4,500",
                period: "/ month",
                features: ["Unlimited bilingual documents", "AI Lawyer & Clause Review", "Version history & audit trail"],
                featured: true,
              },
              {
                name: "Law Firm",
                price: "PKR 15,000",
                period: "/ month",
                features: ["Multi-seat team access", "Custom template publishing", "Priority advocate hand-off"],
              },
            ].map((plan) => (
              <Card
                key={plan.name}
                className={`p-6 ${plan.featured ? "border-brand ring-1 ring-brand" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-ink">{plan.name}</h3>
                  {plan.featured && <Badge tone="brand">Popular</Badge>}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-2xl font-bold text-ink">{plan.price}</span>
                  <span className="text-xs text-ink-muted">{plan.period}</span>
                </div>
                <ul className="mt-4 space-y-2 text-sm text-ink-muted">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-brand" /> {feat}
                    </li>
                  ))}
                </ul>
                <Link to="/auth" className="mt-6 block">
                  <Button variant={plan.featured ? "primary" : "outline"} className="w-full">
                    Get Started
                  </Button>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
