import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { type Model, fit, predict, type Example, seeds } from "./model";
import { missing, passages, references, search, mentions } from "./review";
import {
  categories,
  type Category,
  type Detail,
  type Source,
  type Hit,
  type Summary,
  type Entry,
} from "./types";
import { InputError } from "./import";

export function digest(data: Uint8Array | string) {
  return createHash("sha256").update(data).digest("hex");
}
type FileData = {
  filename: string;
  bytes: Uint8Array;
  content: string;
  pages: string[];
};
const fields = "id,filename,project,created,hash,proposal,label,train,version";
const sourceFields = "id,name,edition,title,hash";
export function openStore(path: string) {
  const db = new DatabaseSync(path);
  db.exec(
    "PRAGMA secure_delete=ON; PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON;",
  );
  db.exec(`
    CREATE TABLE IF NOT EXISTS docs(
      id INTEGER PRIMARY KEY AUTOINCREMENT, filename TEXT, project TEXT, created TEXT, hash TEXT UNIQUE,
      bytes BLOB, content TEXT, proposal TEXT, terms TEXT, version INTEGER, label TEXT, train INTEGER DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS sources(
      id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT,edition TEXT,title TEXT,hash TEXT UNIQUE,
      UNIQUE(name,edition,title)
    );
    CREATE TABLE IF NOT EXISTS chunks(
      source INTEGER REFERENCES sources(id) ON DELETE CASCADE, page INTEGER, paragraph INTEGER, passage TEXT
    );
    CREATE TABLE IF NOT EXISTS model(id INTEGER PRIMARY KEY, version INTEGER, weights TEXT, fingerprint TEXT);
  `);
  function atomic<T>(op: () => T) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = op();
      db.exec("COMMIT");
      return value;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }
  function current() {
    const m = db.prepare("SELECT * FROM model WHERE id=1").get()!;
    return {
      version: Number(m.version),
      weights: JSON.parse(String(m.weights)) as Model,
      fingerprint: m.fingerprint,
    };
  }
  function fingerprint() {
    return digest(
      JSON.stringify(
        db
          .prepare("SELECT hash,label FROM docs WHERE train=1 ORDER BY id")
          .all(),
      ),
    );
  }
  function train() {
    const examples = db
      .prepare(
        "SELECT label,content FROM docs WHERE train=1 AND label IS NOT NULL ORDER BY id",
      )
      .all() as Example[];
    db.prepare(
      "INSERT INTO model VALUES(1,1,?,?) ON CONFLICT(id) DO UPDATE SET weights=excluded.weights,version=version+1,fingerprint=excluded.fingerprint",
    ).run(JSON.stringify(fit(examples)), fingerprint());
  }
  if (!db.prepare("SELECT id FROM model").get()) atomic(train);
  function sources() {
    return db
      .prepare("SELECT " + sourceFields + " FROM sources ORDER BY id DESC")
      .all() as Source[];
  }
  function summary(): Summary {
    const entries = db
      .prepare("SELECT " + fields + " FROM docs ORDER BY id DESC")
      .all() as Entry[];
    const model = current();
    return {
      entries,
      sources: sources(),
      model: {
        version: model.version,
        examples: model.weights.examples,
        approved: entries.filter((e) => e.train).length,
        pending: fingerprint() !== model.fingerprint,
      },
    };
  }
  function read(id: number) {
    const row = db.prepare("SELECT * FROM docs WHERE id=?").get(id);
    if (!row)
      throw new InputError(
        "Dokument nicht gefunden. Bitte aktualisieren Sie die Seite.",
      );
    return row as unknown as Entry & {
      content: string;
      terms: string;
      bytes: Uint8Array;
    };
  }
  function detail(id: number): Detail {
    const { bytes, terms, ...doc } = read(id);
    const refs = references(doc.content, sources(), (source, section) => {
      const rows = db
        .prepare(
          "SELECT passage FROM chunks WHERE source=? AND instr(passage,'§')>0",
        )
        .iterate(source);
      for (const row of rows)
        if (mentions(String(row.passage), section)) return true;
      return false;
    });
    return {
      ...doc,
      terms: JSON.parse(terms),
      intact: digest(bytes) === doc.hash,
      checks: missing(doc.content, doc.label || doc.proposal),
      refs,
    };
  }
  return {
    summary,
    detail,
    close: () => db.close(),
    train: () => atomic(train),
    evaluationModel(validation: Example[]) {
      const key = (s: string) =>
        digest(s.normalize("NFC").toLowerCase().trim().replace(/\s+/g, " "));
      const seen = new Set(seeds.map((s) => key(s.content)));
      for (const row of db
        .prepare("SELECT content FROM docs WHERE train=1")
        .iterate())
        seen.add(key(String(row.content)));
      for (const example of validation) {
        const hash = key(example.content);
        if (seen.has(hash))
          throw new InputError(
            "Doppelter Kontrolltext oder Überschneidung mit dem Training.",
          );
        seen.add(hash);
      }
      return current();
    },
    download(id: number) {
      const file = read(id);
      if (digest(file.bytes) !== file.hash)
        throw new InputError(
          "Prüfsumme stimmt nicht überein. Original gesperrt.",
        );
      return file.bytes;
    },
    addDocument(file: FileData, project: string) {
      return atomic(() => {
        const hash = digest(file.bytes);
        const found = db.prepare("SELECT id FROM docs WHERE hash=?").get(hash);
        if (found) return { id: Number(found.id), duplicate: true };
        const model = current();
        const { proposal, terms } = predict(model.weights, file.content);
        const result = db
          .prepare(
            "INSERT INTO docs(filename,project,created,hash,bytes,content,proposal,terms,version) VALUES(?,?,?,?,?,?,?,?,?)",
          )
          .run(
            file.filename,
            project,
            new Date().toISOString(),
            hash,
            file.bytes,
            file.content,
            proposal,
            JSON.stringify(terms),
            model.version,
          );
        return { id: Number(result.lastInsertRowid), duplicate: false };
      });
    },
    archive(id: number, label: Category, project: string, consent: boolean) {
      if (!categories.includes(label))
        throw new InputError("Bitte wählen Sie eine Dokumentart.");
      atomic(() => {
        const doc = detail(id);
        if (!doc.intact)
          throw new InputError("Prüfsumme stimmt nicht überein.");
        db.prepare("UPDATE docs SET label=?,project=?,train=? WHERE id=?").run(
          label,
          project,
          Number(consent),
          id,
        );
        if (doc.train && (!consent || label !== doc.label)) train();
      });
    },
    remove(id: number) {
      atomic(() => {
        const doc = read(id);
        db.prepare("DELETE FROM docs WHERE id=?").run(id);
        if (doc.train) train();
      });
    },
    addSource(file: FileData, name: string, edition: string, title: string) {
      return atomic(() => {
        const hash = digest(file.bytes);
        if (
          db
            .prepare(
              "SELECT id FROM sources WHERE hash=? OR (name=? AND edition=? AND title=?)",
            )
            .get(hash, name, edition, title)
        )
          throw new InputError(
            "Diese Datei oder Ausgabe ist bereits in der Bibliothek.",
          );
        const result = db
          .prepare(
            "INSERT INTO sources(name,edition,title,hash) VALUES(?,?,?,?)",
          )
          .run(name, edition, title, hash);
        const insert = db.prepare(
          "INSERT INTO chunks(source,page,paragraph,passage) VALUES(?,?,?,?)",
        );
        for (const c of passages(file.pages))
          insert.run(result.lastInsertRowid, c.page, c.paragraph, c.passage);
      });
    },
    removeSource(id: number) {
      db.prepare("DELETE FROM sources WHERE id=?").run(id);
    },
    find(query: string, source: number) {
      const rows = db
        .prepare(
          "SELECT " +
            sourceFields +
            ",page,paragraph,passage FROM chunks JOIN sources ON source=id WHERE (?=0 OR source=?) ORDER BY id DESC,page,paragraph",
        )
        .all(source, source) as Hit[];
      return search(rows, query);
    },
  };
}
export function localStore() {
  const dir =
    process.env.NUCLEUS_DATA ||
    join(process.env.LOCALAPPDATA || homedir(), "NucleusBau");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return openStore(join(dir, "bauakte.sqlite"));
}
