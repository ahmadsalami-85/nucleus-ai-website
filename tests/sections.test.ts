import test from "node:test";
import assert from "node:assert/strict";
import { openStore } from "../lib/store";
import { references } from "../lib/review";
import { seeds } from "../lib/model";
const file = (content: string) => ({
  filename: "Probe.txt",
  bytes: Buffer.from(content),
  content,
  pages: [content],
});

test("Paragrafen vor und nach der Kennung genau abgleichen", () => {
  const db = openStore(":memory:");
  db.addSource(
    file("Nur ein Test. § 12 Musterverfahren."),
    "VOB/B",
    "Muster",
    "Keine Vorschrift",
  );
  const doc = db.addDocument(file("VOB/B § 1 sowie § 12 VOB/B"), "Test");
  const refs = db.detail(doc.id).refs;
  assert.match(refs[0].info, /nicht gefunden/);
  assert.match(refs[1].info, /im Text erwähnt/);
  assert.equal(db.find("§1", 0).length, 0);
  assert.equal(db.find("§ 12", 0).length, 1);
  assert.equal(
    references("DIN 1045-2", [
      { id: 1, name: "DIN 10452", title: "", edition: "", hash: "" },
    ])[0].info,
    "Quelle fehlt",
  );
  db.close();
});

test("Kontrolltexte dürfen keine Trainingskopien sein", () => {
  const db = openStore(":memory:");
  assert.throws(() => db.evaluationModel(seeds));
  const unique = {
    content: "Baurechnung Anderes Prüfprojekt",
    label: "Baurechnung" as const,
  };
  assert.equal(db.evaluationModel([unique]).version, 1);
  assert.throws(() => db.evaluationModel([unique, unique]));
  db.close();
});
