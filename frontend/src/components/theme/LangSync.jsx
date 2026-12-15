"use client";
import { useEffect } from "react";
import i18n from "@/lib/i18n";

// Keeps <html lang> in step with the selected locale so screen readers use the
// right voice and the Indic line-height rules (:lang(hi|te|ta)) apply.
export default function LangSync() {
  useEffect(() => {
    const apply = (lng) => {
      const code = (lng || i18n.language || "en").split("-")[0];
      document.documentElement.lang = code;
    };
    apply(i18n.language);
    i18n.on("languageChanged", apply);
    return () => i18n.off("languageChanged", apply);
  }, []);
  return null;
}
