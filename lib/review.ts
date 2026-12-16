import type { Category, Source, Hit, Reference } from "./types";

const patterns: Record<Category, [string, RegExp][]> = {
  Bautagesbericht: [
    ["Wetter", /wetter|witterung|temperatur/i],
    ["Personal", /personal|mitarbeiter|kolonne/i],
    ["Arbeiten", /arbeiten|tätigkeiten|baufortschritt/i],
  ],
  Lieferschein: [
    ["Menge", /menge|\d\s*(?:kg|m³|stück|paletten)/i],
    ["Empfänger", /empfänger|warenannahme|warenempfang/i],
  ],
  Baurechnung: [
    ["Rechnungsnummer", /rechnungs?(nummer|[- .]*nr)|rechnung\s+\d/i],
    ["Betrag", /\d\s*(?:€|EUR)/i],
  ],
  Abnahmeprotokoll: [
    ["Vertragsparteien", /auftraggeber|bauherr/i],
    ["Auftragnehmer", /auftragnehmer|unternehmer/i],
    ["Mängel", /mängel|mangelfrei/i],
    ["Unterschrift", /unterschrift|unterzeichnet/i],
  ],
};
export function missing(content: string, label: Category | null) {
  const common: [string, RegExp][] = [
    ["Datum", /\b(?:\d{1,2}\.\d{1,2}\.\d{4}|\d{4}-\d\d-\d\d)\b/],
    ["Bauvorhaben", /projekt|bauvorhaben|baustelle/i],
  ];
  return [...common, ...(label ? patterns[label] : [])]
    .filter(([, re]) => !re.test(content))
    .map(([name]) => name);
}
export function normalize(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/\s+/g, "")
    .replace(/–/g, "-");
}
export function references(
  content: string,
  sources: Source[],
  hasSection?: (id: number, section: string) => boolean,
) {
  const refs = new Map<string, Reference>();
  const format =
    /(?:(§\s*\d+[a-z]?)\s+)?\b(DIN(?:\s+EN)?(?:\s+ISO)?\s*\d+(?:[-–]\d+)*|EN\s+\d+(?:[-–]\d+)*|VOB\s*\/\s*[ABC]|GEG|BauGB|BauO\s+NRW|BayBO|BauNVO)\b(?:\s*:\s*(\d{4}(?:-\d{2})?))?(?:\s+(§\s*\d+[a-z]?))?/gi;
  for (const match of content.matchAll(format)) {
    const [, before, reference, edition = "", after] = match;
    const section = (before || after || "").replace(/§\s*/, "§ ");
    const local = sources.filter(
      (s) => normalize(s.name) === normalize(reference),
    );
    const selected = edition
      ? local.filter((s) => s.edition === edition)
      : local;
    const sourceId = selected.length === 1 ? selected[0].id : 0;
    let info = !local.length
      ? "Quelle fehlt"
      : !edition
        ? "Ausgabe im Dokument offen"
        : local.some((s) => s.edition === edition)
          ? "Kennung und Ausgabe gefunden"
          : "Ausgabe weicht ab";
    if (selected.length > 1) info += " · mehrere Quellen";
    if (section && sourceId && hasSection)
      info += hasSection(sourceId, section)
        ? " · Paragraf im Text erwähnt"
        : " · Paragraf nicht gefunden";
    refs.set(JSON.stringify([reference, edition, section]), {
      reference,
      edition,
      section,
      sourceId,
      info,
    });
    if (refs.size >= 50) break;
  }
  return Array.from(refs.values());
}

export function mentions(text: string, section: string) {
  const token = section.match(/^§\s*(\d+[a-z]?)$/i)?.[1];
  return !!token && new RegExp("§\\s*" + token + "\\b", "i").test(text);
}
export function passages(pages: string[]) {
  return pages.flatMap((text, i) => {
    const result: { page: number; paragraph: number; passage: string }[] = [];
    const clean = text.trim();
    for (let start = 0; start < clean.length; start += 750) {
      result.push({
        page: i + 1,
        paragraph: result.length + 1,
        passage: clean.slice(start, start + 900),
      });
      if (start + 900 >= clean.length) break;
    }
    return result;
  });
}
export function search(hits: Hit[], query: string) {
  const section = query.match(/§\s*\d+[a-z]?/i)?.[0] || "";
  const words =
    query
      .replace(section, "")
      .toLowerCase()
      .match(/[a-zäöüß0-9]+/g) || [];
  if (!section && !words.length) return [];
  return hits
    .map((h) => {
      const body = h.passage.toLowerCase();
      if (section && !mentions(body, section)) return null;
      const metadata = (h.name + " " + h.title + " " + h.edition).toLowerCase();
      const match = (v: string, w: string) =>
        /^\d+$/.test(w)
          ? new RegExp("(^|\\D)" + w + "(\\D|$)").test(v)
          : v.includes(w);
      if (!words.every((w) => match(body, w) || match(metadata, w)))
        return null;
      return {
        hit: h,
        score:
          words.filter((w) => match(body, w)).length +
          (body.includes(query.toLowerCase()) ? 2 : 0),
      };
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30)
    .map((x) => x.hit);
}
