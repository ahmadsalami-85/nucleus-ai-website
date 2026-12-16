import english from "./en.json";

export type Language = "en" | "de";
export type Message = keyof typeof english;
export const languageCookie = "nucleus-language";
export const title: Message = "Nucleus AI – Offline-KI für das Bauwesen";
export const description: Message =
  "Bauunterlagen lokal prüfen, Normen im eigenen Bestand recherchieren und Dokumente projektweise ablegen.";

export function translator(language: Language) {
  return (message: Message, values?: Record<string, string | number>) => {
    const template = language === "en" ? english[message] : message;
    return values
      ? template.replace(/\{(\w+)\}/g, (token, key) =>
          String(values[key] ?? token),
        )
      : template;
  };
}

// API diagnostics and review rules use German identifiers, independently of the UI.
export function systemMessage(language: Language, raw: string) {
  if (language === "de" || !raw) return raw;
  const t = translator(language);
  const page = raw.match(/^Seite (\d+) hat keine Textschicht\./);
  if (page)
    return t(
      "Seite {number} hat keine Textschicht. Bitte prüfen Sie leere Seiten oder nutzen Sie vorab eine lokale Texterkennung.",
      { number: page[1] },
    );
  return raw
    .split(" · ")
    .map((part) => (Object.hasOwn(english, part) ? t(part as Message) : part))
    .join(" · ");
}
