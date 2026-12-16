export class InputError extends Error {}
export async function extract(filename: string, bytes: Uint8Array) {
  if (!bytes.length || bytes.length > 8_000_000)
    throw new InputError("Bitte wählen Sie eine nicht leere Datei bis 8 MB.");
  const pages: string[] = [];
  if (/\.txt$/i.test(filename)) {
    try {
      pages.push(new TextDecoder("utf8", { fatal: true }).decode(bytes));
    } catch {
      throw new InputError("Textdateien müssen als UTF-8 gespeichert sein.");
    }
    if (pages[0].includes("\0"))
      throw new InputError("Die Datei enthält Binärdaten.");
  } else if (
    /\.pdf$/i.test(filename) &&
    Buffer.from(bytes.subarray(0, 5)).toString() === "%PDF-"
  ) {
    const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = getDocument({
      data: new Uint8Array(bytes),
      disableFontFace: true,
      useSystemFonts: false,
      verbosity: 0,
    });
    try {
      const pdf = await task.promise;
      if (pdf.numPages > 250)
        throw new InputError(
          "Bitte teilen Sie das PDF in Dateien mit höchstens 250 Seiten.",
        );
      let length = 0;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const { items } = await page.getTextContent();
        const text = items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
          )
          .join("")
          .trim();
        if (!text)
          throw new InputError(
            "Seite " +
              i +
              " hat keine Textschicht. Bitte prüfen Sie leere Seiten oder nutzen Sie vorab eine lokale Texterkennung.",
          );
        pages.push(text);
        length += text.length;
        if (length > 600000)
          throw new InputError(
            "Bitte teilen Sie Texte mit mehr als 600.000 Zeichen auf.",
          );
        page.cleanup();
      }
    } catch (error) {
      if (error instanceof InputError) throw error;
      throw new InputError(
        "PDF nicht lesbar. Prüfen Sie Dateiformat und Passwortschutz.",
      );
    } finally {
      await task.destroy();
    }
  } else
    throw new InputError("Bitte wählen Sie ein Text-PDF oder eine TXT-Datei.");
  const content = pages.join("\n");
  if (!content.trim() || content.length > 600000)
    throw new InputError(
      "Bitte wählen Sie einen lesbaren Text mit höchstens 600.000 Zeichen.",
    );
  return { pages, content };
}
