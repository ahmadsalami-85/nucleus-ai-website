"use client";
import { useState, useEffect, type FormEvent } from "react";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronRight,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  HardDrive,
  Plus,
  Search,
  Trash2,
  Upload,
  WifiOff,
} from "lucide-react";
import { Brand } from "../brand";
import {
  categories,
  demo,
  type Detail,
  type Summary,
  type Hit,
  type Category,
} from "@/lib/types";
import { missing } from "@/lib/review";
import "./workspace.css";

const tabs = [
  ["eingang", "Dokumente", FileCheck2],
  ["normen", "Normen", BookOpen],
  ["archiv", "Archiv", Archive],
  ["modell", "Modell", BrainCircuit],
] as const;

async function api<T>(
  action: string,
  data: FormData = new FormData(),
  id?: number,
): Promise<T> {
  data.set("action", action);
  if (id !== undefined) data.set("id", String(id));
  const res = await fetch("/api/lokal", {
    method: "POST",
    headers: { "x-nucleus": "lokal" },
    body: data,
  });
  if (!res.ok) throw new Error((await res.json()).error);
  return action === "download" ? ((await res.blob()) as T) : res.json();
}

function FileField() {
  const [filename, set] = useState("");
  return (
    <label className="drop">
      <Upload size={29} />
      <strong>{filename || "Datei auswählen oder hier ablegen"}</strong>
      <span>Text-PDF oder TXT · bis 8 MB</span>
      <input
        type="file"
        name="file"
        aria-label="Datei auswählen"
        required
        accept=".txt,.pdf"
        onChange={(e) => set(e.target.files?.[0]?.name || "")}
      />
    </label>
  );
}
function formData(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return new FormData(e.currentTarget);
}

export default function Workspace() {
  const [state, set] = useState<Summary>();
  const [route, routeTo] = useState("");
  const [doc, show] = useState<Detail>();
  const [label, choose] = useState<Category | "">("");
  const [busy, wait] = useState(false);
  const [msg, notify] = useState("");
  const [error, fail] = useState("");
  const [filter, filterBy] = useState("");
  const [query, ask] = useState("");
  const [hits, result] = useState<Hit[]>();
  const [add, adding] = useState(false);
  const [scope, limit] = useState(0);
  const [duplicate, dupe] = useState(0);
  const isDemo = route === "beispiel";
  const tab = isDemo ? "eingang" : route;
  const archive = tab === "archiv";
  const entries =
    state?.entries.filter(
      (e) =>
        !!e.label === archive &&
        [e.filename, e.project, e.label || e.proposal || ""]
          .join(" ")
          .toLowerCase()
          .includes(filter.trim().toLowerCase()),
    ) || [];
  const projects = Array.from(new Set(state?.entries.map((e) => e.project)));
  const sourceCount = state?.sources.length || 0;
  const model = state?.model;

  async function run(task: () => Promise<void>) {
    wait(true);
    fail("");
    notify("");
    try {
      await task();
    } catch (e) {
      fail(
        e instanceof Error &&
          /[äöüß]|^(Bitte|Nur |Die |Lokale|Diese |Dokument|Datei|Seite|PDF|Text|Ungültige)/.test(
            e.message,
          )
          ? e.message
          : "Lokaler Dienst nicht erreichbar. Bitte starten Sie die Anwendung erneut.",
      );
    } finally {
      wait(false);
    }
  }
  function reset() {
    show(undefined);
    filterBy("");
    notify("");
    fail("");
    adding(false);
    result(undefined);
    dupe(0);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    function navigate() {
      const hash = location.hash.slice(1);
      reset();
      routeTo(
        tabs.some(([k]) => k === hash) || hash === "beispiel"
          ? hash
          : "eingang",
      );
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    void run(async () => set(await api<Summary>("summary")));
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  async function inspect(id: number) {
    const detail = await api<Detail>("detail", undefined, id);
    choose(detail.label || detail.proposal || "");
    show(detail);
    window.scrollTo(0, 0);
  }
  function submitFile(e: FormEvent<HTMLFormElement>) {
    const data = formData(e);
    if (isDemo)
      data.set("file", new File([demo], "Muster-Bautagesbericht.txt"));
    void run(async () => {
      const { id, duplicate } = await api<{ id: number; duplicate: boolean }>(
        "document",
        data,
      );
      set(await api<Summary>("summary"));
      await inspect(id);
      dupe(duplicate ? id : 0);
    });
  }
  function approve(e: FormEvent<HTMLFormElement>) {
    const data = formData(e);
    void run(async () => {
      set(await api<Summary>("archive", data, doc!.id));
      reset();
      history.replaceState(null, "", "#archiv");
      routeTo("archiv");
      notify("Dokument in der Projektakte gespeichert.");
    });
  }
  function remove(id: number, source = false) {
    if (
      !confirm(
        source
          ? "Quelle und Textauszüge dauerhaft aus der Bibliothek entfernen?"
          : "Original, Text und Freigabe dauerhaft löschen? Beachten Sie Ihre Aufbewahrungspflichten.",
      )
    )
      return;
    void run(async () => {
      set(
        await api<Summary>(source ? "deleteSource" : "delete", undefined, id),
      );
      reset();
      limit(0);
      notify(source ? "Quelle entfernt." : "Dokument entfernt.");
    });
  }
  function download() {
    void run(async () => {
      const url = URL.createObjectURL(
        await api<Blob>("download", undefined, doc!.id),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = doc!.filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });
  }
  function lookup(q: string, source: number) {
    const data = new FormData();
    data.set("query", q);
    void run(async () => result(await api<Hit[]>("search", data, source)));
  }
  function saveSource(e: FormEvent<HTMLFormElement>) {
    const data = formData(e);
    void run(async () => {
      set(await api<Summary>("source", data));
      adding(false);
      result(undefined);
      limit(0);
      notify("Quelle aufgenommen. Sie können jetzt im Text suchen.");
      window.scrollTo(0, 0);
    });
  }
  const check = doc ? missing(doc.content, label || null) : [];
  return (
    <div className="workspace">
      <header className="mast">
        <div className="wrap bar">
          <Brand />
          <a className="back" href="/">
            <ArrowLeft size={17} /> Startseite
          </a>
          <span className="local">
            <WifiOff size={16} /> Lokaler Betrieb
          </span>
        </div>
      </header>
      <nav className="worknav" aria-label="Arbeitsbereich">
        <div className="wrap">
          {tabs.map(([key, name, Icon]) => (
            <a
              key={key}
              href={"#" + key}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => {
                if (route === key) reset();
              }}
            >
              <Icon size={19} />
              {name}
            </a>
          ))}
        </div>
      </nav>
      <main
        className="wrap work"
        aria-busy={busy}
        onInvalid={(e) => {
          e.preventDefault();
          fail(
            "Bitte füllen Sie alle Pflichtfelder aus und prüfen Sie Ihre Auswahl.",
          );
          (e.target as HTMLElement).focus();
        }}
      >
        {error && (
          <div role="alert" className="notice warn">
            {error}
          </div>
        )}
        <div role="status">
          {msg && <div className="notice">{msg}</div>}
          {busy && <div className="loading">Wird verarbeitet …</div>}
        </div>
        <datalist id="projects">
          {projects.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </datalist>
        {state && doc && (
          <>
            <button className="back" onClick={reset}>
              <ArrowLeft size={17} /> Zurück zur Übersicht
            </button>
            <h1>{doc.filename}</h1>
            {duplicate === doc.id && (
              <div className="notice warn">
                Datei bereits vorhanden. Sie sehen den bestehenden Eintrag im
                Projekt „{doc.project}“.
              </div>
            )}
            {!doc.intact && (
              <div className="notice warn">
                Prüfsumme weicht ab. Die Datei ist gesperrt.
              </div>
            )}
            <div className="columns">
              <section className="panel">
                <div className="between">
                  <h2>Dokumenttext</h2>
                  <button
                    className="link"
                    disabled={busy || !doc.intact}
                    onClick={download}
                  >
                    <Download size={17} /> Original
                  </button>
                </div>
                <pre>{doc.content}</pre>
                <p className="fine">
                  SHA-256 ·{" "}
                  {doc.intact
                    ? "Original stimmt mit dem Import überein"
                    : "Abweichung"}
                </p>
                <code>{doc.hash}</code>
                <button
                  className="link danger"
                  disabled={busy}
                  onClick={() => remove(doc.id)}
                >
                  <Trash2 size={16} /> Dokument löschen
                </button>
              </section>
              <form className="panel" onSubmit={approve}>
                <h2>Prüfergebnis</h2>
                <p>
                  Modell v{doc.version} ·{" "}
                  {doc.proposal || "Keine eindeutige Zuordnung"}
                </p>
                {doc.terms.length > 0 && (
                  <p className="fine">
                    Erkannte Begriffe · {doc.terms.join(", ")}
                  </p>
                )}
                <label>
                  Projekt
                  <input
                    required
                    name="project"
                    list="projects"
                    maxLength={100}
                    defaultValue={doc.project}
                  />
                </label>
                <label>
                  Dokumentart
                  <select
                    required
                    name="label"
                    value={label}
                    onChange={(e) => choose(e.target.value as Category)}
                  >
                    <option value="">Bitte auswählen</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <div className={"notice " + (check.length ? "warn" : "")}>
                  {check.length
                    ? "Kein Hinweis gefunden auf " + check.join(", ") + "."
                    : "Alle geprüften Merkmale im Text gefunden."}{" "}
                  Bitte Angaben fachlich kontrollieren.
                </div>
                <h3>Normen und Vorschriften</h3>
                {!doc.refs.length && (
                  <p>Keine unterstützten Verweise erkannt.</p>
                )}
                {doc.refs.map((r) => (
                  <div
                    className="ref"
                    key={r.reference + r.edition + r.section}
                  >
                    <a
                      href="#normen"
                      onClick={() => {
                        ask(
                          r.section && r.sourceId
                            ? r.section
                            : [r.reference, r.section].join(" ").trim(),
                        );
                        limit(r.sourceId);
                      }}
                    >
                      {r.reference}
                      {r.edition && ":" + r.edition} {r.section}{" "}
                      <ArrowRight size={16} />
                    </a>{" "}
                    · {r.info}
                  </div>
                ))}
                <p className="fine">
                  Nur Textabgleich. Keine Aussage zu Gültigkeit oder
                  Konformität.
                </p>
                <label className="check">
                  <input
                    type="checkbox"
                    defaultChecked={!!doc.train}
                    name="train"
                  />
                  Für lokales Training freigeben
                </label>
                <button className="btn gold" disabled={busy || !doc.intact}>
                  <CheckCircle2 size={19} />
                  {doc.label
                    ? "Änderungen speichern"
                    : "Prüfung bestätigen und ablegen"}
                </button>
              </form>
            </div>
          </>
        )}
        {state && !doc && (tab === "eingang" || archive) && (
          <>
            <div className="eyebrow">Arbeitsbereich</div>
            <h1>
              {archive
                ? "Projektarchiv"
                : isDemo
                  ? "Musterbericht prüfen"
                  : "Bauunterlagen prüfen"}
            </h1>
            <div className={archive ? "" : "columns"}>
              {!archive && (
                <form className="panel" key={route} onSubmit={submitFile}>
                  <div className="between">
                    <h2>{isDemo ? "Fiktives Beispiel" : "Neues Dokument"}</h2>
                    <a
                      className="link"
                      href={isDemo ? "#eingang" : "#beispiel"}
                    >
                      {isDemo ? "Eigene Datei" : "Beispiel öffnen"}{" "}
                      <ArrowRight size={16} />
                    </a>
                  </div>
                  <label>
                    Projekt
                    <input
                      name="project"
                      required
                      maxLength={100}
                      list="projects"
                      placeholder="z. B. Neubau Westflügel"
                      defaultValue={isDemo ? "Musterprojekt Westring" : ""}
                    />
                  </label>
                  {isDemo ? <pre>{demo}</pre> : <FileField />}
                  <button className="btn gold" disabled={busy}>
                    {isDemo ? "Beispiel prüfen" : "Dokument prüfen"}
                    <ArrowRight size={19} />
                  </button>
                  <p className="fine">
                    <HardDrive size={15} /> Beim Prüfen werden Datei und Text
                    lokal gespeichert. Verwenden Sie zunächst Testdaten.
                  </p>
                </form>
              )}
              <section className="panel">
                <h2>
                  {archive ? "Abgelegte Dokumente" : "Offene Prüfungen"} ·{" "}
                  {entries.length}
                </h2>
                <input
                  type="search"
                  aria-label="Dokumente filtern"
                  placeholder="Projekt, Datei oder Art suchen"
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                />
                {!entries.length && (
                  <div className="empty">
                    <FolderOpen size={36} />
                    <h3>
                      {filter
                        ? "Keine Treffer"
                        : archive
                          ? "Das Archiv ist leer"
                          : "Keine offenen Prüfungen"}
                    </h3>
                    <p>
                      {filter
                        ? "Ändern Sie den Suchbegriff."
                        : archive
                          ? "Hier erscheinen bestätigte Dokumente."
                          : "Neue Dokumente erscheinen hier bis zur Ablage."}
                    </p>
                    {archive && !filter && (
                      <a className="link" href="#eingang">
                        Dokument prüfen <ArrowRight size={16} />
                      </a>
                    )}
                  </div>
                )}
                {entries.map((e) => (
                  <button
                    className="row"
                    key={e.id}
                    disabled={busy}
                    onClick={() => void run(() => inspect(e.id))}
                  >
                    <FileText size={22} />
                    <span>
                      <strong>{e.filename}</strong>
                      <small>
                        {e.project} · {e.label || e.proposal || "Art offen"} ·{" "}
                        {new Date(e.created).toLocaleDateString("de-DE")}
                      </small>
                    </span>
                    <ChevronRight size={18} />
                  </button>
                ))}
              </section>
            </div>
          </>
        )}
        {state && tab === "normen" && (
          <>
            <div className="eyebrow">Eigene Bibliothek</div>
            <h1>Normen und Vorschriften</h1>
            <div className="columns">
              <section className="panel">
                <h2>Fundstellen suchen</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    lookup(query, scope);
                  }}
                >
                  <label>
                    Quelle
                    <select
                      value={scope}
                      onChange={(e) => {
                        limit(Number(e.target.value));
                        result(undefined);
                      }}
                    >
                      <option value="0">Alle Quellen ({sourceCount})</option>
                      {state.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.edition} · {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Suchbegriffe
                    <input
                      type="search"
                      maxLength={120}
                      required
                      placeholder="z. B. Betondeckung"
                      value={query}
                      onChange={(e) => {
                        ask(e.target.value);
                        result(undefined);
                      }}
                    />
                  </label>
                  <button disabled={!sourceCount || busy} className="btn gold">
                    <Search size={18} /> Lokal suchen
                  </button>
                </form>
                {!sourceCount && (
                  <p>
                    Importieren Sie zuerst einen eigenen Normtext oder eine
                    Bauvorschrift.
                  </p>
                )}
                {hits && (
                  <p>
                    {hits.length
                      ? hits.length + " Fundstellen (maximal 30)"
                      : "Keine passende Textstelle. Prüfen Sie Suchbegriffe und Quelle."}
                  </p>
                )}
                {hits?.map((h) => (
                  <article
                    className="hit"
                    key={[h.id, h.page, h.paragraph].join("-")}
                  >
                    <strong>
                      {h.name} · {h.edition}
                    </strong>
                    <p>
                      {h.title} · Seite {h.page}, Textblock {h.paragraph}
                    </p>
                    <pre>{h.passage}</pre>
                  </article>
                ))}
                <p className="fine">
                  Treffer sind Textauszüge. Prüfen Sie Original, Ausgabe,
                  Bundesland und Anwendbarkeit im Projekt.
                </p>
              </section>
              <section className="panel">
                <div className="between">
                  <h2>Quellen · {sourceCount}</h2>
                  <button className="link" onClick={() => adding(!add)}>
                    {add ? (
                      "Abbrechen"
                    ) : (
                      <>
                        <Plus size={16} />
                        Quelle hinzufügen
                      </>
                    )}
                  </button>
                </div>
                {add && (
                  <form onSubmit={saveSource}>
                    <label>
                      Kennung
                      <input
                        required
                        name="name"
                        maxLength={60}
                        placeholder="z. B. DIN 1045-2"
                      />
                    </label>
                    <label>
                      Ausgabe oder Stand
                      <input
                        required
                        name="edition"
                        maxLength={50}
                        placeholder="JJJJ-MM"
                      />
                    </label>
                    <label>
                      Titel und Geltungsbereich
                      <input
                        required
                        name="title"
                        maxLength={160}
                        placeholder="Bezeichnung, ggf. Bundesland"
                      />
                    </label>
                    <FileField />
                    <label className="check">
                      <input type="checkbox" required name="rights" />
                      Ich darf diesen Text lokal speichern und durchsuchen.
                    </label>
                    <button className="btn gold" disabled={busy}>
                      Quelle importieren
                    </button>
                  </form>
                )}
                {!add && !sourceCount && (
                  <div className="empty">
                    <BookOpen size={36} />
                    <h3>Noch keine Quellen</h3>
                    <p>
                      Die Bibliothek enthält nur selbst importierte Texte. Sie
                      wird nicht online aktualisiert.
                    </p>
                  </div>
                )}
                {state.sources.map((s) => (
                  <div key={s.id} className="row">
                    <BookOpen size={19} />
                    <span>
                      <strong>
                        {s.name} · {s.edition}
                      </strong>
                      <small>{s.title}</small>
                    </span>
                    <button
                      aria-label={"Quelle löschen " + s.name}
                      disabled={busy}
                      onClick={() => remove(s.id, true)}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}
        {model && tab === "modell" && (
          <>
            <div className="eyebrow">Lokales Training</div>
            <h1>Dokumentenmodell</h1>
            <div className="columns">
              <section className="panel">
                <h2>Aktive Version · v{model.version}</h2>
                <p>
                  Trainiert mit {model.examples} Texten, davon 32 fiktive
                  Kurzbeispiele. Die Trefferqualität im Baustellenalltag ist
                  noch nicht belegt.
                </p>
                {categories.map((c) => (
                  <div className="row" key={c}>
                    <span>{c}</span>
                    <strong>
                      {
                        state.entries.filter((e) => e.train && e.label === c)
                          .length
                      }{" "}
                      freigegeben
                    </strong>
                  </div>
                ))}
                <div className="notice">
                  {model.pending
                    ? "Neue Freigaben warten auf das Training."
                    : "Alle Freigaben berücksichtigt."}
                </div>
                <button
                  className="btn gold"
                  disabled={busy || !model.pending}
                  onClick={() =>
                    void run(async () => {
                      set(await api<Summary>("train"));
                      notify(
                        "Training abgeschlossen. Neue Dokumente verwenden die neue Version.",
                      );
                    })
                  }
                >
                  <BrainCircuit size={19} />
                  Modell trainieren
                </button>
              </section>
              <section className="panel">
                <h2>Was lernt das Modell?</h2>
                <p>
                  Das Modell vergleicht typische Wörter und Wortendungen. Es
                  schlägt die ähnlichste Dokumentart vor. Bei zu geringer
                  Übereinstimmung bleibt die Auswahl offen.
                </p>
                <p>
                  Kontrollieren Sie im Archiv die Dokumentart und geben Sie
                  geeignete, möglichst anonymisierte Beispiele einzeln frei.
                  Nutzen Sie keine Normtexte als Trainingsdaten.
                </p>
                <p>
                  Wenn Sie eine Freigabe zurücknehmen oder ein freigegebenes
                  Dokument löschen, wird das Modell sofort neu berechnet.
                  Vorhandene Prüfvorschläge bleiben erhalten.
                </p>
                <a className="link" href="#archiv">
                  Freigaben im Archiv bearbeiten <ArrowRight size={16} />
                </a>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
