import { categories, type Category } from "./types";

export type Example = { label: Category; content: string };
const samples: Record<Category, string[]> = {
  Bautagesbericht: [
    "Bautagesbericht Baustelle Rohbau. Wetter sonnig. Personal Maurer. Ausgeführte Arbeiten Schalung.",
    "Tagesbericht Bauleitung Witterung trocken Arbeitsbeginn Arbeitsende Personal Geräte Vorkommnisse",
    "Bautagebuch Wetter Regen Behinderung Baufortschritt Baustelle Kolonne Betonarbeiten",
    "Bautagesbericht Personalstunden Polier Arbeitszeit Wetter Tagesleistung Geräte Arbeiten",
    "Tagesbericht Temperatur Witterung Wind Montage ausgeführte Arbeiten Mitarbeiter Baustelle",
    "Bautagesbericht Bauleiter Personal Geräte Einsatzstunden Tätigkeiten besondere Ereignisse",
    "Bautagebuch Wetter Personalstärke Maurer Arbeitsstunden Betonage Baufortschritt",
    "Tagesprotokoll Baustelle Witterung Personal Arbeiten Bauleitung Arbeitsbeginn",
  ],
  Lieferschein: [
    "Lieferschein Lieferung Baustoffe Empfänger Menge Stück Baustelle",
    "Lieferschein Nummer Lieferdatum Artikel Menge Einheit Warenannahme",
    "Warenbegleitschein Lieferung Empfänger Fahrer Kennzeichen Paletten Baustelle",
    "Lieferschein Kies Liefermenge Tonnen Fahrzeug Lieferort Empfang bestätigt",
    "Materiallieferung Beton Lieferscheinnummer Menge Werk Anlieferung Baustelle",
    "Lieferschein Baustahl Artikelnummer Stück Lieferadresse Empfänger Unterschrift",
    "Lieferschein Spedition Lieferung Bestellnummer Paletten Warenempfang",
    "Wareneingang Anlieferung Menge Einheit Artikel Empfänger Lieferdatum",
  ],
  Baurechnung: [
    "Baurechnung Rechnungsnummer Rechnungsdatum Leistung Nettobetrag Umsatzsteuer Gesamtbetrag",
    "Abschlagsrechnung Rohbau Auftrag Rechnung Summe netto Mehrwertsteuer brutto Zahlungsziel",
    "Rechnung Bauleistungen Rechnungsbetrag zahlbar Euro Bankverbindung",
    "Schlussrechnung Rechnungsnummer Leistungszeitraum Abschläge Gesamtbetrag Steuer",
    "Baurechnung Rechnungssumme Netto MwSt Brutto Betrag Überweisung Fälligkeit",
    "Rechnung Rechnungsdatum Position Einzelpreis Gesamtpreis Umsatzsteuer Zahlungsfrist",
    "Teilrechnung Aufmaß Leistung Rechnungsbetrag zu zahlen netto brutto",
    "Abschlagsrechnung Rechnung Bauleistung Zahlung Betrag Skonto Euro",
  ],
  Abnahmeprotokoll: [
    "Abnahmeprotokoll Auftraggeber Auftragnehmer Abnahme Mängel Unterschriften",
    "Bauabnahme Leistung abgenommen Restarbeiten Frist Mängelbeseitigung",
    "Abnahmeniederschrift Gewerk Teilnehmer Vorbehalte Unterschrift Auftragnehmer",
    "Abnahmeprotokoll Abnahmetermin Feststellungen Mängel Nachbesserung Frist",
    "Abnahme Bauleistung mangelfrei abgenommen Auftraggeber Auftragnehmer Unterschrift",
    "Teilabnahme Protokoll Abnahme Mängelliste Restleistungen Unterschriften",
    "Abnahmeprotokoll Bauherr Unternehmer Abnahme verweigert wesentliche Mängel",
    "Förmliche Abnahme Protokoll Mängel Fristen Vorbehalte Unterschriften",
  ],
};
export const seeds = categories.flatMap((label) =>
  samples[label].map((content) => ({ label, content })),
);

type Vector = Record<string, number>;
export type Model = {
  idf: Vector;
  centers: Record<Category, Vector>;
  examples: number;
};

function counts(text: string) {
  const v: Vector = {};
  const words =
    text
      .slice(0, 32000)
      .normalize("NFC")
      .toLowerCase()
      .match(/[a-zäöüß]{4,60}/g) || [];
  for (const word of words) {
    const key = "w:" + word;
    v[key] = (v[key] || 0) + 1;
    if (word.length >= 8) {
      const suffix = "s:" + word.slice(-6);
      v[suffix] = (v[suffix] || 0) + 1;
    }
  }
  return v;
}
function unit(v: Vector) {
  const norm = Math.sqrt(Object.values(v).reduce((a, b) => a + b * b, 0)) || 1;
  for (const k in v) v[k] /= norm;
  return v;
}
function vector(raw: Vector, idf: Vector) {
  const v: Vector = {};
  for (const k in raw)
    if (idf[k])
      v[k] = (1 + Math.log(raw[k])) * idf[k] * (k.startsWith("s:") ? 0.5 : 1);
  return unit(v);
}
export function fit(extra: Example[] = []): Model {
  const data = [...seeds, ...extra].map(({ label, content }) => ({
    label,
    raw: counts(content),
  }));
  const centers = Object.fromEntries(categories.map((c) => [c, {}])) as Record<
    Category,
    Vector
  >;
  const idf: Vector = {};
  for (const { raw } of data) for (const k in raw) idf[k] = (idf[k] || 0) + 1;
  for (const k in idf) idf[k] = 1 + Math.log((data.length + 1) / (idf[k] + 1));
  for (const { label, raw } of data) {
    const v = vector(raw, idf),
      center = centers[label];
    for (const k in v) center[k] = (center[k] || 0) + v[k];
  }
  for (const center of Object.values(centers)) unit(center);
  return { idf, centers, examples: data.length };
}
export function predict(model: Model, text: string) {
  const v = vector(counts(text), model.idf);
  const ranks = categories
    .map((label) => {
      const center = model.centers[label];
      const score = Object.keys(v).reduce(
        (s, k) => s + v[k] * (center[k] || 0),
        0,
      );
      return { label, score };
    })
    .sort((a, b) => b.score - a.score);
  const best = ranks[0],
    center = model.centers[best.label];
  const terms = Object.keys(v)
    .filter((k) => k.startsWith("w:") && center[k])
    .sort((a, b) => v[b] * center[b] - v[a] * center[a])
    .slice(0, 5)
    .map((k) => k.slice(2));
  const proposal =
    terms.length && best.score >= 0.15 && best.score - ranks[1].score >= 0.05
      ? best.label
      : null;
  return { proposal, terms };
}
