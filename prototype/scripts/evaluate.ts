import { readFileSync } from "node:fs";
import { categories, type Category } from "../lib/types";
import { predict } from "../lib/model";
import { localStore } from "../lib/store";

const path = process.argv[2];
if (!path)
  throw new Error("Bitte übergeben Sie den Pfad zur lokalen JSONL-Prüfdatei.");
const validation = readFileSync(path, "utf8")
  .replace(/^\uFEFF/, "")
  .split(/\r?\n/)
  .filter((line) => line.trim())
  .map((line, i) => {
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      throw new Error("Kein JSON in Zeile " + (i + 1));
    }
    if (
      !categories.includes(row?.label) ||
      typeof row?.content !== "string" ||
      !row.content.trim()
    )
      throw new Error("Ungültiger Prüfdatensatz in Zeile " + (i + 1));
    return row as { label: Category; content: string };
  });
if (!validation.length) throw new Error("Keine Prüfdaten.");
const store = localStore();
try {
  const { version, weights } = store.evaluationModel(validation);
  const results = validation.map((row) => ({
    actual: row.label,
    guess: predict(weights, row.content).proposal,
  }));
  const rows = categories.map((c) => {
    const total = results.filter((r) => r.actual === c).length;
    const guessed = results.filter((r) => r.guess === c).length;
    const correct = results.filter(
      (r) => r.guess === c && r.actual === c,
    ).length;
    return {
      Art: c,
      Anzahl: total,
      Richtig: correct,
      Offen: results.filter((r) => r.actual === c && !r.guess).length,
      Präzision: guessed ? correct / guessed : null,
      Trefferquote: total ? correct / total : null,
      F1: total ? (2 * correct) / (total + guessed) : null,
    };
  });
  console.log("Modell v" + version + " · " + results.length + " Kontrolltexte");
  console.table(rows);
  console.log(
    "Makro-F1",
    rows.every((r) => r.Anzahl)
      ? rows.reduce((n, r) => n + r.F1!, 0) / rows.length
      : "nicht berechenbar, Klassen fehlen",
  );
} finally {
  store.close();
}
