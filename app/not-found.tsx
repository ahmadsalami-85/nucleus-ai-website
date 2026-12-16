"use client";
import { useLanguage, LanguageSwitch } from "./language";
import { Brand } from "./brand";
export default function NotFound() {
  const { t } = useLanguage();
  return (
    <>
      <header className="mast">
        <div className="wrap bar">
          <Brand />
          <LanguageSwitch />
        </div>
      </header>
      <main className="wrap missing">
        <h1>{t("Seite nicht gefunden")}</h1>
        <div>
          <a href="/" className="home-link">
            {t("Zur Startseite")}
          </a>
        </div>
      </main>
    </>
  );
}
