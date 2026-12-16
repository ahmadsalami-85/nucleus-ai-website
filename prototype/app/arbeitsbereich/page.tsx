"use client";
import { useLanguage, LanguageSwitch } from "../language";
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

class ApiError extends Error {}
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
  if (!res.ok) throw new ApiError((await res.json()).error);
  return action === "download" ? ((await res.blob()) as T) : res.json();
}

function FileField() {
  const { t } = useLanguage();
  const [filename, set] = useState("");
  return (
    <label className="drop">
      <Upload size={29} />
      <strong>{filename || t("Datei auswählen oder hier ablegen")}</strong>
      <span>{t("Text-PDF oder TXT · bis 8 MB")}</span>
      <input
        type="file"
        name="file"
        aria-label={t("Datei auswählen")}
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
  const { t, system, language } = useLanguage();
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
        [
          e.filename,
          e.project,
          e.label || e.proposal || "",
          system(e.label || e.proposal || ""),
        ]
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
        e instanceof ApiError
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
          ? t("Quelle und Textauszüge dauerhaft aus der Bibliothek entfernen?")
          : t(
              "Original, Text und Freigabe dauerhaft löschen? Beachten Sie Ihre Aufbewahrungspflichten.",
            ),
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
            <ArrowLeft size={17} /> {t("Startseite")}
          </a>
          <span className="local">
            <WifiOff size={16} /> {t("Lokaler Betrieb")}
          </span>
          <LanguageSwitch />
        </div>
      </header>
      <nav className="worknav" aria-label={t("Arbeitsbereich")}>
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
              {t(name)}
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
            {system(error)}
          </div>
        )}
        <div role="status">
          {msg && <div className="notice">{system(msg)}</div>}
          {busy && <div className="loading">{t("Wird verarbeitet …")}</div>}
        </div>
        <datalist id="projects">
          {projects.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </datalist>
        {state && doc && (
          <>
            <button className="back" onClick={reset}>
              <ArrowLeft size={17} /> {t("Zurück zur Übersicht")}
            </button>
            <h1>{doc.filename}</h1>
            {duplicate === doc.id && (
              <div className="notice warn">
                {t(
                  "Datei bereits vorhanden. Sie sehen den bestehenden Eintrag im Projekt „{project}“.",
                  { project: doc.project },
                )}
              </div>
            )}
            {!doc.intact && (
              <div className="notice warn">
                {t("Prüfsumme weicht ab. Die Datei ist gesperrt.")}
              </div>
            )}
            <div className="columns">
              <section className="panel">
                <div className="between">
                  <h2>{t("Dokumenttext")}</h2>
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
                    ? t("Original stimmt mit dem Import überein")
                    : t("Abweichung")}
                </p>
                <code>{doc.hash}</code>
                <button
                  className="link danger"
                  disabled={busy}
                  onClick={() => remove(doc.id)}
                >
                  <Trash2 size={16} /> {t("Dokument löschen")}
                </button>
              </section>
              <form className="panel" onSubmit={approve}>
                <h2>{t("Prüfergebnis")}</h2>
                <p>
                  {t("Modell")} v{doc.version} ·{" "}
                  {doc.proposal
                    ? t(doc.proposal)
                    : t("Keine eindeutige Zuordnung")}
                </p>
                {doc.terms.length > 0 && (
                  <p className="fine">
                    {t("Erkannte Begriffe")} · {doc.terms.join(", ")}
                  </p>
                )}
                <label>
                  {t("Projekt")}
                  <input
                    required
                    name="project"
                    list="projects"
                    maxLength={100}
                    defaultValue={doc.project}
                  />
                </label>
                <label>
                  {t("Dokumentart")}
                  <select
                    required
                    name="label"
                    value={label}
                    onChange={(e) => choose(e.target.value as Category)}
                  >
                    <option value="">{t("Bitte auswählen")}</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {t(c)}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={"notice " + (check.length ? "warn" : "")}>
                  {check.length
                    ? t("Kein Hinweis gefunden auf {fields}.", {
                        fields: check.map(system).join(", "),
                      })
                    : t("Alle geprüften Merkmale im Text gefunden.")}{" "}
                  {t("Bitte Angaben fachlich kontrollieren.")}
                </div>
                <h3>{t("Normen und Vorschriften")}</h3>
                {!doc.refs.length && (
                  <p>{t("Keine unterstützten Verweise erkannt.")}</p>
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
                    · {system(r.info)}
                  </div>
                ))}
                <p className="fine">
                  {t(
                    "Nur Textabgleich. Keine Aussage zu Gültigkeit oder Konformität.",
                  )}
                </p>
                <label className="check">
                  <input
                    type="checkbox"
                    defaultChecked={!!doc.train}
                    name="train"
                  />
                  {t("Für lokales Training freigeben")}
                </label>
                <button className="btn gold" disabled={busy || !doc.intact}>
                  <CheckCircle2 size={19} />
                  {doc.label
                    ? t("Änderungen speichern")
                    : t("Prüfung bestätigen und ablegen")}
                </button>
              </form>
            </div>
          </>
        )}
        {state && !doc && (tab === "eingang" || archive) && (
          <>
            <div className="eyebrow">{t("Arbeitsbereich")}</div>
            <h1>
              {archive
                ? t("Projektarchiv")
                : isDemo
                  ? t("Musterbericht prüfen")
                  : t("Bauunterlagen prüfen")}
            </h1>
            <div className={archive ? "" : "columns"}>
              {!archive && (
                <form className="panel" key={route} onSubmit={submitFile}>
                  <div className="between">
                    <h2>
                      {isDemo ? t("Fiktives Beispiel") : t("Neues Dokument")}
                    </h2>
                    <a
                      className="link"
                      href={isDemo ? "#eingang" : "#beispiel"}
                    >
                      {isDemo ? t("Eigene Datei") : t("Beispiel öffnen")}{" "}
                      <ArrowRight size={16} />
                    </a>
                  </div>
                  <label>
                    {t("Projekt")}
                    <input
                      name="project"
                      required
                      maxLength={100}
                      list="projects"
                      placeholder={t("z. B. Neubau Westflügel")}
                      defaultValue={isDemo ? "Musterprojekt Westring" : ""}
                    />
                  </label>
                  {isDemo ? <pre lang="de">{demo}</pre> : <FileField />}
                  <button className="btn gold" disabled={busy}>
                    {isDemo ? t("Beispiel prüfen") : t("Dokument prüfen")}
                    <ArrowRight size={19} />
                  </button>
                  <p className="fine">
                    <HardDrive size={15} />{" "}
                    {t(
                      "Beim Prüfen werden Datei und Text lokal gespeichert. Verwenden Sie zunächst Testdaten.",
                    )}
                  </p>
                </form>
              )}
              <section className="panel">
                <h2>
                  {archive ? t("Abgelegte Dokumente") : t("Offene Prüfungen")} ·{" "}
                  {entries.length}
                </h2>
                <input
                  type="search"
                  aria-label={t("Dokumente filtern")}
                  placeholder={t("Projekt, Datei oder Art suchen")}
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                />
                {!entries.length && (
                  <div className="empty">
                    <FolderOpen size={36} />
                    <h3>
                      {filter
                        ? t("Keine Treffer")
                        : archive
                          ? t("Das Archiv ist leer")
                          : t("Keine offenen Prüfungen")}
                    </h3>
                    <p>
                      {filter
                        ? t("Ändern Sie den Suchbegriff.")
                        : archive
                          ? t("Hier erscheinen bestätigte Dokumente.")
                          : t("Neue Dokumente erscheinen hier bis zur Ablage.")}
                    </p>
                    {archive && !filter && (
                      <a className="link" href="#eingang">
                        {t("Dokument prüfen")} <ArrowRight size={16} />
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
                        {e.project} ·{" "}
                        {system(e.label || e.proposal || "") || t("Art offen")}{" "}
                        ·{" "}
                        {new Date(e.created).toLocaleDateString(
                          language === "de" ? "de-DE" : "en-GB",
                        )}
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
            <div className="eyebrow">{t("Eigene Bibliothek")}</div>
            <h1>{t("Normen und Vorschriften")}</h1>
            <div className="columns">
              <section className="panel">
                <h2>{t("Fundstellen suchen")}</h2>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    lookup(query, scope);
                  }}
                >
                  <label>
                    {t("Quelle")}
                    <select
                      value={scope}
                      onChange={(e) => {
                        limit(Number(e.target.value));
                        result(undefined);
                      }}
                    >
                      <option value="0">
                        {t("Alle Quellen")} ({sourceCount})
                      </option>
                      {state.sources.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {s.edition} · {s.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Suchbegriffe")}
                    <input
                      type="search"
                      maxLength={120}
                      required
                      placeholder={t("z. B. Betondeckung")}
                      value={query}
                      onChange={(e) => {
                        ask(e.target.value);
                        result(undefined);
                      }}
                    />
                  </label>
                  <button disabled={!sourceCount || busy} className="btn gold">
                    <Search size={18} /> {t("Lokal suchen")}
                  </button>
                </form>
                {!sourceCount && (
                  <p>
                    {t(
                      "Importieren Sie zuerst einen eigenen Normtext oder eine Bauvorschrift.",
                    )}
                  </p>
                )}
                {hits && (
                  <p>
                    {hits.length
                      ? hits.length +
                        " " +
                        t(
                          hits.length === 1
                            ? "Fundstelle (maximal 30)"
                            : "Fundstellen (maximal 30)",
                        )
                      : t(
                          "Keine passende Textstelle. Prüfen Sie Suchbegriffe und Quelle.",
                        )}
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
                      {h.title} · {t("Seite")} {h.page}, {t("Textblock")}{" "}
                      {h.paragraph}
                    </p>
                    <pre>{h.passage}</pre>
                  </article>
                ))}
                <p className="fine">
                  {t(
                    "Treffer sind Textauszüge. Prüfen Sie Original, Ausgabe, Bundesland und Anwendbarkeit im Projekt.",
                  )}
                </p>
              </section>
              <section className="panel">
                <div className="between">
                  <h2>
                    {t("Quellen")} · {sourceCount}
                  </h2>
                  <button className="link" onClick={() => adding(!add)}>
                    {add ? (
                      t("Abbrechen")
                    ) : (
                      <>
                        <Plus size={16} />
                        {t("Quelle hinzufügen")}
                      </>
                    )}
                  </button>
                </div>
                {add && (
                  <form onSubmit={saveSource}>
                    <label>
                      {t("Kennung")}
                      <input
                        required
                        name="name"
                        maxLength={60}
                        placeholder={t("z. B. DIN 1045-2")}
                      />
                    </label>
                    <label>
                      {t("Ausgabe oder Stand")}
                      <input
                        required
                        name="edition"
                        maxLength={50}
                        placeholder={t("JJJJ-MM")}
                      />
                    </label>
                    <label>
                      {t("Titel und Geltungsbereich")}
                      <input
                        required
                        name="title"
                        maxLength={160}
                        placeholder={t("Bezeichnung, ggf. Bundesland")}
                      />
                    </label>
                    <FileField />
                    <label className="check">
                      <input type="checkbox" required name="rights" />
                      {t(
                        "Ich darf diesen Text lokal speichern und durchsuchen.",
                      )}
                    </label>
                    <button className="btn gold" disabled={busy}>
                      {t("Quelle importieren")}
                    </button>
                  </form>
                )}
                {!add && !sourceCount && (
                  <div className="empty">
                    <BookOpen size={36} />
                    <h3>{t("Noch keine Quellen")}</h3>
                    <p>
                      {t(
                        "Die Bibliothek enthält nur selbst importierte Texte. Sie wird nicht online aktualisiert.",
                      )}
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
                      aria-label={t("Quelle löschen") + " " + s.name}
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
            <div className="eyebrow">{t("Lokales Training")}</div>
            <h1>{t("Dokumentenmodell")}</h1>
            <div className="columns">
              <section className="panel">
                <h2>
                  {t("Aktive Version")} · v{model.version}
                </h2>
                <p>
                  {t(
                    "Trainiert mit {count} Texten, davon 32 fiktive Kurzbeispiele. Die Trefferqualität im Baustellenalltag ist noch nicht belegt.",
                    { count: model.examples },
                  )}
                </p>
                {categories.map((c) => (
                  <div className="row" key={c}>
                    <span>{t(c)}</span>
                    <strong>
                      {
                        state.entries.filter((e) => e.train && e.label === c)
                          .length
                      }{" "}
                      {t("freigegeben")}
                    </strong>
                  </div>
                ))}
                <div className="notice">
                  {model.pending
                    ? t("Neue Freigaben warten auf das Training.")
                    : t("Alle Freigaben berücksichtigt.")}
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
                  {t("Modell trainieren")}
                </button>
              </section>
              <section className="panel">
                <h2>{t("Was lernt das Modell?")}</h2>
                <p>
                  {t(
                    "Das Modell vergleicht typische Wörter und Wortendungen. Es schlägt die ähnlichste Dokumentart vor. Bei zu geringer Übereinstimmung bleibt die Auswahl offen.",
                  )}
                </p>
                <p>
                  {t(
                    "Kontrollieren Sie im Archiv die Dokumentart und geben Sie geeignete, möglichst anonymisierte Beispiele einzeln frei. Nutzen Sie keine Normtexte als Trainingsdaten.",
                  )}
                </p>
                <p>
                  {t(
                    "Wenn Sie eine Freigabe zurücknehmen oder ein freigegebenes Dokument löschen, wird das Modell sofort neu berechnet. Vorhandene Prüfvorschläge bleiben erhalten.",
                  )}
                </p>
                <a className="link" href="#archiv">
                  {t("Freigaben im Archiv bearbeiten")} <ArrowRight size={16} />
                </a>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
