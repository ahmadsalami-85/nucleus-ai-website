"use client";
import { useRef, useState, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowDown,
  Globe,
  Share2,
  Check,
  Copy,
  Mail,
  X,
  Menu,
  Sparkle,
  HardHat,
  DraftingCompass,
  Building2,
  Ruler,
} from "lucide-react";
import { Structure } from "./structure";
import { Brand } from "./brand";
import { LanguageSwitch, useLanguage } from "./language";
import { description, title } from "@/lib/language";

const subjects = [
  {
    image: "structure",
    topic: "Vision",
    line: "Das KI-Modell",
    accent: "für den Bau.",
    intro: description,
    heading: "Was wäre, wenn eine Frage genügt?",
    detail:
      "Auf der Baustelle bleibt oft wenig Zeit, Berichte und Normen zu durchsuchen. Unser Ziel ist eine KI, die direkt auf Ihrem Rechner die passende Textstelle findet. Auch ohne Internet.",
  },
  {
    image: "plans",
    topic: "Bauunterlagen",
    line: "Viele Akten.",
    accent: "Eine Frage.",
    intro:
      "Welche Mängel sind noch offen? Nucleus AI soll die entscheidenden Einträge in Ihren Abnahmeprotokollen finden.",
    heading: "Was fehlt noch im Westflügel?",
    detail:
      "Ein Fenster schließt nicht richtig. Wurde der Mangel inzwischen behoben? Nucleus AI soll die erste Meldung und den letzten Vermerk zur Nachbesserung zusammenführen.",
  },
  {
    image: "facade",
    topic: "Baunormen",
    line: "Die Norm.",
    accent: "Die Fundstelle.",
    intro:
      "Welche Ausgabe nennt die Baubeschreibung? Nucleus AI soll Sie von einem DIN-Verweis zur passenden Passage in Ihrer Normensammlung führen.",
    heading: "Welche Fassung ist gemeint?",
    detail:
      "Die Ausschreibung nennt eine ältere DIN-Ausgabe. Unser Ziel ist es, den Unterschied zu Ihrer Ausgabe sichtbar zu machen, damit Sie die richtige Fassung prüfen können.",
  },
] as const;
const audience = [
  [HardHat, "Bauleitung"],
  [DraftingCompass, "Architektur"],
  [Ruler, "Ingenieurwesen"],
  [Building2, "Bauunternehmen"],
] as const;
const motionTokens = { rise: 0.8, ease: [0.22, 1, 0.36, 1] as const };
export default function Home() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState<"ok" | "manual" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [hidden, hide] = useState(false);
  const reduced = useReducedMotion();
  const slide = subjects[index];
  useEffect(() => {
    let prev = window.scrollY;
    function scroll() {
      const delta = window.scrollY - prev;
      if (Math.abs(delta) < 6) return;
      hide(delta > 0 && window.scrollY > 130);
      prev = window.scrollY;
    }
    function closeMenu(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", closeMenu);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("keydown", closeMenu);
    };
  }, []);
  function open(share: boolean, topic = 0) {
    setIndex(topic);
    setMenu(false);
    setCopied(null);
    setSharing(share);
    const here = new URL("/", location.href);
    setUrl(
      ["localhost", "127.0.0.1", "[::1]"].includes(here.hostname)
        ? ""
        : here.href,
    );
    if (!dialog.current?.open) dialog.current?.showModal();
  }
  const message =
    t(title) + "\n\n" + t(description) + (url ? "\n\n" + url : "");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url || message);
      setCopied("ok");
    } catch {
      setCopied("manual");
    }
  }
  return (
    <div className="campaign" data-paused={paused}>
      <header className={hidden && !menu ? "mast hidden" : "mast"}>
        <div className="wrap bar">
          <Brand />
          <nav
            id="topics"
            className={menu ? "expanded" : ""}
            aria-label={t("Themen")}
          >
            {subjects.map((s, i) => (
              <button key={s.image} onClick={() => open(false, i)}>
                {t(s.topic)}
              </button>
            ))}
          </nav>
          <div className="tools">
            <Globe size={16} aria-hidden="true" />
            <LanguageSwitch />
            <button className="share" onClick={() => open(true)}>
              {t("Teilen")}
              <Share2 size={15} />
            </button>
            <button
              className="menu"
              aria-label={t("Menü")}
              aria-controls="topics"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>
      <main onClick={() => setMenu(false)}>
        <section className="hero">
          <div className="halo" aria-hidden="true" />
          <div className="story">
            <button className="status" onClick={() => open(false)}>
              <Sparkle fill="currentColor" size={15} />
              {t("Modell im Training")}
              <ArrowRight size={15} />
            </button>
            <h1>
              {t(subjects[0].line)}
              <br />
              <span>{t(subjects[0].accent)}</span>
            </h1>
            <p>{t(description)}</p>
            <div className="actions">
              <button className="primary" onClick={() => open(false)}>
                {t("Unsere Vision")}
                <ArrowRight size={17} />
              </button>
              <a href="#examples" className="secondary">
                {t("Beispiele")}
                <ArrowDown size={16} />
              </a>
            </div>
          </div>
          <Structure paused={paused} toggle={() => setPaused(!paused)} />
          <div className="audience">
            <p>{t("In Entwicklung für")}</p>
            <div className="audience-list">
              {audience.map(([Icon, name]) => (
                <span key={name}>
                  <Icon strokeWidth={1.8} />
                  {t(name)}
                </span>
              ))}
            </div>
          </div>
        </section>
        <section id="examples" className="examples">
          <div className="wrap">
            <h2>{t("Anwendungsbeispiele")}</h2>
            <div className="cases">
              {subjects.slice(1).map((s, i) => (
                <motion.article
                  key={s.image}
                  initial={false}
                  whileInView={reduced ? {} : { opacity: [0, 1], y: [18, 0] }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: motionTokens.rise,
                    delay: i * 0.1,
                    ease: motionTokens.ease,
                  }}
                >
                  <div className="topic">{t(s.topic)}</div>
                  <h3>
                    {t(s.line)} <span>{t(s.accent)}</span>
                  </h3>
                  <p>{t(s.intro)}</p>
                  <button
                    className="secondary"
                    onClick={() => open(false, i + 1)}
                  >
                    {t("Beispiel ansehen")}
                    <ArrowRight size={16} />
                  </button>
                </motion.article>
              ))}
            </div>
          </div>
        </section>
      </main>
      <dialog
        ref={dialog}
        aria-labelledby="dialog-heading"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="sheet">
          <button
            className="close"
            aria-label={t("Schließen")}
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
          <div className="status">{t("Modell im Training")}</div>
          <h2 id="dialog-heading">
            {t(sharing ? "Projekt teilen" : slide.heading)}
          </h2>
          <p>{t(sharing ? description : slide.detail)}</p>
          {sharing ? (
            <>
              <div className="options">
                <button className="primary" onClick={copy}>
                  {copied === "ok" ? <Check size={18} /> : <Copy size={18} />}
                  <span role="status">
                    {copied === "ok"
                      ? t(url ? "Link kopiert" : "Text kopiert")
                      : t(url ? "Link kopieren" : "Text kopieren")}
                  </span>
                </button>
                <a
                  href={
                    "mailto:?subject=" +
                    encodeURIComponent(t(title)) +
                    "&body=" +
                    encodeURIComponent(message)
                  }
                >
                  <Mail size={18} />
                  {t("Per E-Mail teilen")}
                </a>
              </div>
              {copied === "manual" && (
                <label>
                  {t("Bitte den Text auswählen und kopieren.")}
                  <textarea
                    readOnly
                    onFocus={(e) => e.currentTarget.select()}
                    value={url || message}
                  />
                </label>
              )}
            </>
          ) : (
            <button className="primary" onClick={() => open(true)}>
              {t("Projekt teilen")}
              <Share2 size={18} />
            </button>
          )}
        </div>
      </dialog>
    </div>
  );
}
