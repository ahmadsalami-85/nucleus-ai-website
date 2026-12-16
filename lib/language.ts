export type Language = "en" | "de";
export const languageCookie = "nucleus-language";
export const title = "Nucleus AI – KI für das Bauwesen";
export const description =
  "Wir trainieren Nucleus AI darauf, Bauunterlagen zu verstehen und relevante Stellen in deutschen Baunormen zu finden.";
const english = {
  [title]: "Nucleus AI – AI for construction",
  [description]:
    "We’re training Nucleus AI to understand construction documents and find relevant passages in German building standards.",
  Startseite: "Home",
  "Seite nicht gefunden": "Page not found",
  "Zur Startseite": "Back to home",
  "Modell im Training": "Model in training",
  Themen: "Topics",
  Vision: "Vision",
  Bauunterlagen: "Documents",
  Baunormen: "Standards",
  "Das KI-Modell": "An AI model",
  "für den Bau.": "for construction.",
  Beispiele: "Examples",
  Anwendungsbeispiele: "Use cases",
  "Animation starten": "Play animation",
  "Animation anhalten": "Pause animation",
  Menü: "Menu",
  "In Entwicklung für": "In development for",
  Bauleitung: "Site managers",
  Architektur: "Architects",
  Ingenieurwesen: "Engineers",
  Bauunternehmen: "Contractors",
  "Unsere Vision": "Our vision",
  "Was wäre, wenn eine Frage genügt?": "What if one question were enough?",
  "Auf der Baustelle bleibt oft wenig Zeit, Berichte und Normen zu durchsuchen. Unser Ziel ist eine KI, die direkt auf Ihrem Rechner die passende Textstelle findet. Auch ohne Internet.":
    "On site, there’s rarely time to search through reports and standards. We’re building a model to find the passage you need on your own computer, even offline.",
  "Viele Akten.": "Many files.",
  "Eine Frage.": "One question.",
  "Welche Mängel sind noch offen? Nucleus AI soll die entscheidenden Einträge in Ihren Abnahmeprotokollen finden.":
    "Which defects are still unresolved? We’re training Nucleus AI to find the relevant entries in your handover reports.",
  "Beispiel ansehen": "See an example",
  "Was fehlt noch im Westflügel?": "What’s left to fix in the west wing?",
  "Ein Fenster schließt nicht richtig. Wurde der Mangel inzwischen behoben? Nucleus AI soll die erste Meldung und den letzten Vermerk zur Nachbesserung zusammenführen.":
    "A window won’t close properly. Has it been fixed? Our goal is to bring the original defect report and the latest repair note together so you can check.",
  "Die Norm.": "The standard.",
  "Die Fundstelle.": "The source.",
  "Welche Ausgabe nennt die Baubeschreibung? Nucleus AI soll Sie von einem DIN-Verweis zur passenden Passage in Ihrer Normensammlung führen.":
    "Which edition does the specification cite? We’re building a way to follow a DIN reference straight to the passage in your standards library.",
  "Welche Fassung ist gemeint?": "Which edition does the project cite?",
  "Die Ausschreibung nennt eine ältere DIN-Ausgabe. Unser Ziel ist es, den Unterschied zu Ihrer Ausgabe sichtbar zu machen, damit Sie die richtige Fassung prüfen können.":
    "A tender cites an older DIN edition. We want to flag the difference from the copy in your library so you can check the right version.",

  Teilen: "Share",
  "Projekt teilen": "Share this project",
  "Link kopieren": "Copy link",
  "Link kopiert": "Link copied",
  "Text kopieren": "Copy text",
  "Text kopiert": "Text copied",
  "Per E-Mail teilen": "Share by email",
  "Bitte den Text auswählen und kopieren.": "Select and copy the text.",
  Schließen: "Close",
};
export function translator(language: Language) {
  return (message: keyof typeof english) =>
    language === "en" ? english[message] : message;
}
