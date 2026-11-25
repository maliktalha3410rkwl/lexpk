import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./en.json";
import ur from "./ur.json";

const savedLang =
  typeof window !== "undefined" && typeof window.localStorage?.getItem === "function"
    ? window.localStorage.getItem("lexpk_lang") || "en"
    : "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ur: { translation: ur },
  },
  lng: savedLang,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export function applyDocumentDirection(lang: string) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  }
  if (typeof window !== "undefined" && typeof window.localStorage?.setItem === "function") {
    window.localStorage.setItem("lexpk_lang", lang);
  }
}

applyDocumentDirection(savedLang);

export default i18n;
