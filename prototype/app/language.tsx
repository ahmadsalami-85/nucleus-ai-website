"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  type Language,
  translator,
  systemMessage,
  title,
  description,
  languageCookie,
} from "@/lib/language";

const Locale = createContext<{
  language: Language;
  change: (value: Language) => void;
} | null>(null);
export function LanguageProvider({
  initial,
  children,
}: {
  initial: Language;
  children: ReactNode;
}) {
  const [language, setLanguage] = useState(initial);
  function change(value: Language) {
    document.cookie =
      languageCookie + "=" + value + "; Max-Age=31536000; Path=/; SameSite=Lax";
    setLanguage(value);
  }
  useEffect(() => {
    const t = translator(language);
    document.documentElement.lang = language;
    document.title = t(title);
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", t(description));
  }, [language]);
  return (
    <Locale.Provider value={{ language, change }}>{children}</Locale.Provider>
  );
}
export function useLanguage() {
  const context = useContext(Locale);
  if (!context) throw new Error("Missing LanguageProvider");
  return {
    ...context,
    t: translator(context.language),
    system: (message: string) => systemMessage(context.language, message),
  };
}
export function LanguageSwitch() {
  const { language, change } = useLanguage();
  return (
    <div
      className="language"
      role="group"
      aria-label={language === "en" ? "Language" : "Sprache"}
    >
      {(["de", "en"] as const).map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={language === code}
          title={code === "de" ? "Deutsch" : "English"}
          aria-label={code === "de" ? "DE – Deutsch" : "EN – English"}
          onClick={() => change(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
