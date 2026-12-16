import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { predict, fit } from "../lib/model";
import { demo, type Category } from "../lib/types";
import { extract } from "../lib/import";
import { openStore } from "../lib/store";
import { missing, references } from "../lib/review";
import { POST } from "../app/api/lokal/route";

const file = (content: string) => ({
  filename: "Test.txt",
  content,
  bytes: Buffer.from(content),
  pages: [content],
});
test("Klassifikation mit unabhängigen fiktiven Kontrolltexten", () => {
  const model = fit();
  const controls: [Category, string][] = [
    ["Bautagesbericht", demo],
    [
      "Bautagesbericht",
      "Personal vor Ort, Wetter bedeckt, besondere Vorkommnisse am Bau",
    ],
    ["Lieferschein", "Zement Lieferung an Empfänger Weber, 2 Paletten"],
    [
      "Lieferschein",
      "Lieferdatum 12.07.2026, Menge 14 Stück, Artikel Dachlatten",
    ],
    [
      "Baurechnung",
      "Rechnung Nr. 827 für Gerüstbau, bitte Gesamtbetrag überweisen",
    ],
    [
      "Baurechnung",
      "Umsatzsteuer 154 EUR, netto 810 EUR, Zahlungsziel 14 Tage",
    ],
    [
      "Abnahmeprotokoll",
      "Abnahme der Außenanlagen. Mängel am Zaun, Restarbeiten bis Juli",
    ],
    [
      "Abnahmeprotokoll",
      "Auftraggeber und Auftragnehmer bestätigen durch Unterschrift die Abnahme",
    ],
  ];
  for (const [label, text] of controls)
    assert.equal(predict(model, text).proposal, label);
  assert.equal(predict(model, "Sommertage auf der Terrasse").proposal, null);
});
test("Prüfregeln und Ausgabenabgleich", () => {
  assert.deepEqual(missing(demo, "Bautagesbericht"), []);
  assert.ok(missing("Rechnung", "Baurechnung").includes("Betrag"));
  const source = {
    name: "DIN 1045-2",
    title: "Muster",
    edition: "2024-01",
    id: 1,
    hash: "",
  };
  assert.equal(references(demo, [source])[0].info, "Ausgabe weicht ab");
  assert.equal(
    references("DIN 1045-2", [source])[0].info,
    "Ausgabe im Dokument offen",
  );
  assert.equal(references("VOB/B § 12", [])[0].info, "Quelle fehlt");
});
test("Archiv, Duplikate, Freigabe, Neutraining und Widerruf", () => {
  const db = openStore(":memory:");
  const { id } = db.addDocument(file("Schalungskontrollbogen"), "Test");
  assert.equal(
    db.addDocument(file("Schalungskontrollbogen"), "Zwei").duplicate,
    true,
  );
  assert.equal(db.detail(id).proposal, null);
  db.archive(id, "Bautagesbericht", "Test", false);
  assert.equal(db.summary().model.pending, false);
  db.archive(id, "Bautagesbericht", "Test", true);
  assert.equal(db.summary().model.pending, true);
  db.train();
  assert.equal(db.summary().model.examples, 33);
  const learned = db.addDocument(file("Schalungskontrollbogen 2"), "Test");
  assert.equal(db.detail(learned.id).proposal, "Bautagesbericht");
  db.archive(id, "Bautagesbericht", "Test", false);
  assert.equal(db.summary().model.examples, 32);
  assert.equal(
    db.detail(db.addDocument(file("Schalungskontrollbogen 3"), "Test").id)
      .proposal,
    null,
  );
  assert.equal(
    Buffer.from(db.download(id)).toString(),
    "Schalungskontrollbogen",
  );
  db.remove(id);
  assert.throws(() => db.download(id));
  db.close();
});
test("Persistenz und Sperre bei beschädigtem Original", () => {
  const dir = mkdtempSync(join(tmpdir(), "bau-test-"));
  const path = join(dir, "test.sqlite");
  const db = openStore(path);
  const { id } = db.addDocument(file(demo), "Test");
  db.close();
  const other = new DatabaseSync(path);
  other
    .prepare("UPDATE docs SET bytes=? WHERE id=?")
    .run(Buffer.from("geändert"), id);
  other.close();
  const check = openStore(path);
  assert.equal(check.detail(id).intact, false);
  assert.throws(() => check.download(id));
  assert.throws(() => check.archive(id, "Bautagesbericht", "Test", false));
  check.close();
  rmSync(dir, { recursive: true });
});
test("Quellen und Fundstellen mit Seitenbezug", () => {
  const db = openStore(":memory:");
  const doc = db.addDocument(file(demo), "Test");
  const source = {
    ...file("Nur Übung"),
    pages: ["Einführung", "Mustertext zur Betondeckung"],
  };
  db.addSource(source, "DIN 1045-2", "2023-08", "Fiktiver Test");
  assert.equal(db.detail(doc.id).refs[0].info, "Kennung und Ausgabe gefunden");
  assert.throws(() => db.addSource(source, "Test", "2026", "Kopie"));
  assert.equal(db.find("Betondeckung", 0)[0].page, 2);
  assert.equal(db.find("unbekannt", 0).length, 0);
  db.removeSource(db.summary().sources[0].id);
  assert.equal(db.find("Betondeckung", 0).length, 0);
  db.close();
});
test("Falsche Dateitypen und Größen ablehnen", async () => {
  for (const bytes of [
    Buffer.from([255]),
    Buffer.from(""),
    Buffer.alloc(8000001),
  ])
    await assert.rejects(extract("x.txt", bytes));
  await assert.rejects(extract("x.pdf", Buffer.from("%PDF-abc")));
  await assert.rejects(extract("x.exe", Buffer.from("foo")));
});
test("Fremde Ursprünge und fehlende Kennzeichnung abweisen", async () => {
  for (const headers of [
    { host: "localhost", origin: "https://example.org", "x-nucleus": "lokal" },
    { host: "localhost", origin: "http://localhost", "x-nucleus": "" },
    { host: "example.org", origin: "http://example.org", "x-nucleus": "lokal" },
  ]) {
    assert.equal(
      (
        await POST(
          new Request("http://localhost/api/lokal", {
            method: "POST",
            headers,
          }),
        )
      ).status,
      403,
    );
  }
});
