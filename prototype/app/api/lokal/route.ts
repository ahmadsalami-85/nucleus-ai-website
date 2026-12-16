import { extract, InputError } from "@/lib/import";
import { localStore } from "@/lib/store";
import type { Category } from "@/lib/types";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
function problem(error: string, status = 400) {
  return Response.json({ error }, { status, headers });
}

export async function POST(request: Request) {
  const host = request.headers.get("host") || "";
  if (
    !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) ||
    request.headers.get("origin") !== "http://" + host ||
    request.headers.get("x-nucleus") !== "lokal"
  )
    return problem("Nur lokaler Zugriff erlaubt.", 403);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 8100000)
    return problem("Die Datei darf höchstens 8 MB groß sein.", 413);
  let store: ReturnType<typeof localStore> | undefined;
  try {
    const form = await request.formData();
    function text(key: string, max = 100) {
      const v = form.get(key);
      if (
        typeof v !== "string" ||
        !v.trim() ||
        v.length > max ||
        /[\x00-\x1f]/.test(v)
      )
        throw new InputError("Bitte prüfen Sie Ihre Eingaben.");
      return v.trim();
    }
    const action = text("action");
    const id = Number(form.get("id"));
    if (!Number.isSafeInteger(id) || id < 0)
      throw new InputError("Ungültige Auswahl.");
    const json = (data: unknown) => Response.json(data, { headers });
    store = localStore();
    switch (action) {
      case "summary":
        break;
      case "document":
      case "source": {
        const file = form.get("file");
        if (!(file instanceof File) || file.name.length > 220)
          throw new InputError("Bitte wählen Sie eine Datei mit kurzem Namen.");
        const bytes = new Uint8Array(await file.arrayBuffer());
        const data = {
          bytes,
          filename: file.name,
          ...(await extract(file.name, bytes)),
        };
        if (action === "document")
          return json(store.addDocument(data, text("project")));
        if (form.get("rights") !== "on")
          throw new InputError("Bitte prüfen Sie die Nutzungsrechte.");
        store.addSource(
          data,
          text("name", 60),
          text("edition", 50),
          text("title", 160),
        );
        break;
      }
      case "detail":
        return json(store.detail(id));
      case "archive":
        store.archive(
          id,
          text("label") as Category,
          text("project"),
          form.get("train") === "on",
        );
        break;
      case "delete":
        store.remove(id);
        break;
      case "deleteSource":
        store.removeSource(id);
        break;
      case "train":
        store.train();
        break;
      case "search":
        return json(store.find(text("query", 120), id));
      case "download":
        return new Response(new Uint8Array(store.download(id)), {
          headers: {
            ...headers,
            "Content-Type": "application/octet-stream",
            "Content-Disposition": "attachment",
          },
        });
      default:
        return problem("Unbekannte Aktion.");
    }
    return json(store.summary());
  } catch (e) {
    if (e instanceof InputError) return problem(e.message);
    return problem(
      "Lokale Verarbeitung fehlgeschlagen. Bitte prüfen Sie Datei und Speicherort.",
      500,
    );
  } finally {
    store?.close();
  }
}
