import {
  ArrowRight,
  CirclePlay,
  FileCheck2,
  LibraryBig,
  FolderOpen,
  ShieldCheck,
  Plus,
  WifiOff,
  HardDrive,
  ChevronRight,
} from "lucide-react";
import { Nav } from "./nav";
import { Brand } from "./brand";

const features = [
  {
    Icon: FileCheck2,
    title: "Dokumentenprüfung",
    text: "Bautagesberichte, Lieferscheine, Rechnungen und Abnahmen einordnen und auf fehlende Angaben prüfen.",
    url: "eingang",
  },
  {
    Icon: LibraryBig,
    title: "Normenrecherche",
    text: "DIN-Verweise und Ausgaben abgleichen und Fundstellen in Ihren eigenen Regelwerken nachlesen.",
    url: "normen",
  },
  {
    Icon: FolderOpen,
    title: "Projektarchiv",
    text: "Geprüfte Originale nach Bauvorhaben ablegen, wiederfinden und per Prüfsumme vergleichen.",
    url: "archiv",
  },
];
const questions = [
  [
    "Funktioniert Nucleus AI ohne Internet?",
    "Ja. Nach der Installation laufen Textextraktion, Klassifikation und Suche auf Ihrem Rechner. Für den Betrieb brauchen Sie weder ein Cloud-Konto noch einen API-Schlüssel.",
  ],
  [
    "Welche Dateien kann ich prüfen?",
    "PDF-Dateien mit Textschicht und UTF-8-Textdateien bis 8 MB. Bei reinen Bildscans ist vorab eine lokale Texterkennung nötig. Pläne und Zeichnungen wertet das Modell nicht aus.",
  ],
  [
    "Welche Normen sind enthalten?",
    "Die Bibliothek ist anfangs leer. Importieren Sie nur Regelwerke und Bauvorschriften, die Sie lokal speichern und durchsuchen dürfen. Sie pflegen Ausgaben und Geltungsbereich selbst.",
  ],
  [
    "Was bedeutet eine erfolgreiche Prüfung?",
    "Das System sucht nach typischen Begriffen und formalen Verweisen. Es bestätigt weder die Echtheit einer Unterschrift noch die technische oder rechtliche Zulässigkeit eines Bauvorhabens. Die fachliche Entscheidung bleibt bei Ihnen.",
  ],
  [
    "Wie lernt das Modell dazu?",
    "Das Startmodell lernt aus 32 fiktiven Kurztexten. Nach der fachlichen Prüfung können Sie einzelne Dokumente für das Training freigeben und unter „Modell“ eine neue Version berechnen lassen.",
  ],
];

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <section className="hero">
          <div className="wrap">
            <div className="eyebrow">Offline-KI für das Bauwesen</div>
            <h1>
              Bauakten prüfen.
              <br />
              <span>Normen finden.</span>
            </h1>
            <p>
              Mit Nucleus AI prüfen Sie Bauunterlagen, durchsuchen Ihre
              Regelwerke und legen Dokumente projektweise ab. Direkt auf Ihrem
              Rechner.
            </p>
            <div className="actions">
              <a className="btn gold" href="/arbeitsbereich">
                Dokument prüfen <ArrowRight size={20} />
              </a>
              <a className="btn outline" href="/arbeitsbereich#beispiel">
                <CirclePlay size={20} /> Demo ansehen
              </a>
            </div>
            <div className="claims">
              <span>
                <WifiOff /> Offline nutzbar
              </span>
              <span>
                <HardDrive /> Lokale Datenhaltung
              </span>
              <span>
                <ShieldCheck /> Ohne Cloud
              </span>
            </div>
          </div>
        </section>
        <section
          id="funktionen"
          aria-label="Funktionen"
          className="features wrap"
        >
          {features.map(({ Icon, title, text, url }) => (
            <a key={url} href={"/arbeitsbereich#" + url}>
              <div className="feature-icon">
                <Icon size={32} strokeWidth={1.75} />
                <ArrowRight size={22} />
              </div>
              <h2>{title}</h2>
              <p>{text}</p>
            </a>
          ))}
        </section>
        <section className="flow" id="ablauf">
          <div className="wrap split">
            <div>
              <div className="eyebrow">So funktioniert’s</div>
              <h2>
                Vom Baustellenbericht
                <br />
                zur Projektakte.
              </h2>
              <a className="textlink" href="/arbeitsbereich#beispiel">
                Musterbericht öffnen <ChevronRight size={18} />
              </a>
            </div>
            <ol>
              <li>
                <h3>Projekt wählen und Datei einlesen</h3>
                <p>
                  Legen Sie das Bauvorhaben fest und öffnen Sie eine Textdatei
                  oder ein PDF mit Textschicht.
                </p>
              </li>
              <li>
                <h3>Vorschlag und Verweise prüfen</h3>
                <p>
                  Kontrollieren Sie Dokumentart, fehlende Angaben und zitierte
                  Ausgaben anhand Ihrer lokalen Quellen.
                </p>
              </li>
              <li>
                <h3>Ablage bestätigen</h3>
                <p>
                  Geben Sie das Original für die Projektakte frei. Sie
                  entscheiden separat, ob das Modell daraus lernen darf.
                </p>
              </li>
            </ol>
          </div>
        </section>
        <section id="datenschutz" className="privacy">
          <div className="wrap split">
            <div>
              <div className="eyebrow">Datenschutz</div>
              <h2>
                Ihre Bauakte bleibt
                <br />
                auf Ihrem Rechner.
              </h2>
            </div>
            <div>
              <p>
                Sie arbeiten im Browser an einem lokalen Einzelplatz. Die
                Anwendung speichert Originale, Textauszüge und Modellparameter
                in einer lokalen Datenbank.
              </p>
              <p>
                Schützen Sie das Benutzerkonto und verschlüsseln Sie Laufwerk
                und Sicherungen. Für den ersten Test empfehlen wir den fiktiven
                Musterbericht.
              </p>
            </div>
          </div>
        </section>
        <section className="wrap split questions" id="faq">
          <div>
            <div className="eyebrow">FAQ</div>
            <h2>Häufige Fragen</h2>
          </div>
          <div>
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={20} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <div className="wrap bar">
          <Brand />
          <a href="#datenschutz">Datenschutz</a>
          <a href="/arbeitsbereich">Zum Arbeitsbereich →</a>
        </div>
      </footer>
    </>
  );
}
