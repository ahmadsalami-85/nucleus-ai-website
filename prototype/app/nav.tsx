"use client";
import { useLanguage, LanguageSwitch } from "./language";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Brand } from "./brand";
export function Nav() {
  const { t } = useLanguage();
  const [open, set] = useState(false);
  return (
    <header className="mast">
      <div className="wrap bar">
        <Brand />
        <nav
          id="menu"
          className={open ? "links show" : "links"}
          aria-label={t("Hauptmenü")}
          onClick={() => set(false)}
        >
          <a href="#funktionen">{t("Funktionen")}</a>
          <a href="#ablauf">{t("So funktioniert’s")}</a>
          <a href="#datenschutz">{t("Datenschutz")}</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="nav-tools">
          <LanguageSwitch />
          <a className="btn gold small" href="/arbeitsbereich">
            {t("App öffnen")} <ArrowUpRight size={18} />
          </a>
        </div>
        <button
          className="burger"
          aria-label={t("Menü")}
          aria-controls="menu"
          aria-expanded={open}
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
