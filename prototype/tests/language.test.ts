import test from "node:test";
import assert from "node:assert/strict";
import messages from "../lib/en.json";
import { translator, systemMessage } from "../lib/language";
import { categories } from "../lib/types";
import { missing, references } from "../lib/review";
import { extract } from "../lib/import";

test("English templates keep each German placeholder", () => {
  const placeholders = (s: string) =>
    Array.from(s.matchAll(/\{\w+\}/g), (m) => m[0]).sort();
  for (const [key, value] of Object.entries(messages)) {
    assert.ok(value.trim(), key);
    assert.deepEqual(placeholders(value), placeholders(key), key);
  }
  const project = "Bau € $& {count}";
  assert.ok(
    translator("en")(
      "Datei bereits vorhanden. Sie sehen den bestehenden Eintrag im Projekt „{project}“.",
      { project },
    ).includes(project),
  );
});
test("Localise classification and missing fields without changing identifiers", () => {
  for (const c of categories) {
    assert.equal(translator("de")(c), c);
    assert.notEqual(translator("en")(c), c);
    for (const item of missing("", c))
      assert.notEqual(systemMessage("en", item), item);
  }
  const [ref] = references(
    "VOB/B § 12",
    [{ id: 1, name: "VOB/B", edition: "2025", hash: "", title: "Test" }],
    () => false,
  );
  assert.equal(
    systemMessage("en", ref.info),
    "Edition unspecified in document · section not found",
  );
  assert.equal(systemMessage("de", ref.info), ref.info);
});
test("Localise API and page-specific errors", async () => {
  await assert.rejects(
    extract("x.txt", new Uint8Array()),
    (error: Error) =>
      systemMessage("en", error.message) ===
      "Choose a non-empty file up to 8 MB.",
  );
  assert.match(
    systemMessage(
      "en",
      "Seite 17 hat keine Textschicht. Bitte prüfen Sie leere Seiten oder nutzen Sie vorab eine lokale Texterkennung.",
    ),
    /^Page 17 has no text layer/,
  );
});
