export const categories = [
  "Bautagesbericht",
  "Lieferschein",
  "Baurechnung",
  "Abnahmeprotokoll",
] as const;
export type Category = (typeof categories)[number];
export type Source = {
  id: number;
  name: string;
  edition: string;
  title: string;
  hash: string;
};
export type Hit = Source & { page: number; passage: string; paragraph: number };
export type Entry = {
  id: number;
  filename: string;
  project: string;
  created: string;
  hash: string;
  proposal: Category | null;
  label: Category | null;
  train: number;
  version: number;
};
export type Reference = {
  reference: string;
  edition: string;
  info: string;
  section: string;
  sourceId: number;
};
export type Detail = Entry & {
  content: string;
  terms: string[];
  intact: boolean;
  checks: string[];
  refs: Reference[];
};
export type Summary = {
  entries: Entry[];
  sources: Source[];
  model: {
    version: number;
    examples: number;
    approved: number;
    pending: boolean;
  };
};
export const demo = `Bautagesbericht – Neubau Westflügel
Baustelle: Musterstraße 8, Projekt Westring
Datum: 12.05.2026
Wetter: trocken, 17 °C
Personal: 4 Betonbauer, 1 Polier
Ausgeführte Arbeiten: Schalung für die Decke im Erdgeschoss montiert.
Offene Frage: Bezug auf DIN 1045-2:2023-08 mit der Bauleitung klären.
Bauleitung: Musterteam`;
