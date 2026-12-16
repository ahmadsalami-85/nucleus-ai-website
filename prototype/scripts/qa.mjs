import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  cpSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
const root = mkdtempSync(join(tmpdir(), "nucleus-qa-"));
const dir = join(root, "app");
cpSync(process.env.NUCLEUS_BUNDLE || "dist/Nucleus", dir, { recursive: true });
mkdirSync("qa", { recursive: true });
const port = "3288",
  url = "http://127.0.0.1:" + port;
writeFileSync(
  join(dir, "block.cjs"),
  `
const net=require("node:net")
const original=net.Socket.prototype.connect
net.Socket.prototype.connect=function(...args){
 const options=Array.isArray(args[0])?args[0][0]:args[0]
 const host=typeof options==="object"?options.host:args[1]
 if(host&&!["127.0.0.1","::1","localhost"].includes(host)){
   require("node:fs").writeFileSync("external.txt","blockiert")
   throw Error("Netzwerkzugriff gesperrt")
 }
 return original.apply(this,args)
}`,
);
const server = spawn(
  join(dir, "node.exe"),
  ["--require", "./block.cjs", "server.js"],
  {
    cwd: dir,
    windowsHide: true,
    stdio: "inherit",
    env: {
      ...process.env,
      HOSTNAME: "127.0.0.1",
      PORT: port,
      NEXT_TELEMETRY_DISABLED: "1",
      NUCLEUS_DATA: join(root, "data"),
    },
  },
);
let browser;
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await sleep(250);
  }
  assert.equal(server.exitCode, null);
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const p = await browser.newPage({ locale: "de-DE", acceptDownloads: true });
  const issues = [];
  p.setDefaultTimeout(5500);
  p.on("pageerror", (e) => issues.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") issues.push(e.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) issues.push(r.status() + " " + r.url());
  });
  await p.route("**/*", (r) => {
    if (new URL(r.request().url()).origin !== url) {
      issues.push(r.request().url());
      return r.abort();
    }
    return r.continue();
  });
  const text = (s) => p.getByText(s, { exact: true }).first();
  const click = async (s) => text(s).click();
  const capture = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      false,
      name,
    );
    await p.screenshot({ path: "qa/" + name + ".png", fullPage: true });
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    const violations = await p.evaluate(async () =>
      (await window.axe.run()).violations.map((v) => [
        v.id,
        v.nodes[0].target,
        v.nodes[0].failureSummary,
      ]),
    );
    if (violations.length) issues.push({ name, violations });
  };
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: 800 });
    await p.goto(url);
    await capture("start-" + width);
    if (width === 375) {
      await p.getByRole("button", { name: "Menü" }).click();
      await click("Funktionen");
      await p.waitForURL("**/#funktionen");
    }
    await p.goto(url + "/arbeitsbereich");
    await text("Neues Dokument").waitFor();
    await capture("app-" + width);
  }
  await p.goto(url);
  await click("Demo ansehen");
  await click("Beispiel prüfen");
  await text("Prüfergebnis").waitFor();
  assert.equal(await p.locator("[name=label]").inputValue(), "Bautagesbericht");
  await capture("pruefung");
  await p.locator("[name=train]").check();
  await click("Prüfung bestätigen und ablegen");
  await text("Projektarchiv").waitFor();
  await click("Modell");
  await click("Modell trainieren");
  await text("Aktive Version · v2").waitFor();
  await click("Archiv");
  await click("Muster-Bautagesbericht.txt");
  const download = p.waitForEvent("download");
  await click("Original");
  assert.equal(
    (await download).suggestedFilename(),
    "Muster-Bautagesbericht.txt",
  );
  await p.locator("[name=train]").uncheck();
  await click("Änderungen speichern");
  await text("Projektarchiv").waitFor();
  await click("Modell");
  await text("Aktive Version · v3").waitFor();
  await click("Normen");
  await click("Quelle hinzufügen");
  await p.locator("[name=name]").fill("DIN 1045-2");
  await p.locator("[name=edition]").fill("2023-08");
  await p.locator("[name=title]").fill("Fiktive Quelle zur Funktionsprüfung");
  const sheet = await browser.newPage();
  await sheet.setContent("<p>Eigener Testtext zum Schalungsplan</p>");
  const buffer = await sheet.pdf();
  await sheet.close();
  await p
    .locator("[name=file]")
    .setInputFiles({ name: "probe.pdf", mimeType: "application/pdf", buffer });
  await p.locator("[name=rights]").check();
  await click("Quelle importieren");
  await p.getByText(/Quelle aufgenommen/).waitFor();
  await p.getByPlaceholder("z. B. Betondeckung").fill("Schalungsplan");
  await click("Lokal suchen");
  await text("Eigener Testtext zum Schalungsplan").waitFor();
  await capture("normen");
  await click("Archiv");
  await click("Muster-Bautagesbericht.txt");
  await p.getByText(/Kennung und Ausgabe gefunden/).waitFor();
  await click("Dokumente");
  await click("Beispiel öffnen");
  await click("Beispiel prüfen");
  await p.getByText(/Datei bereits vorhanden/).waitFor();
  await p.setViewportSize({ width: 375, height: 667 });
  await capture("mobil");
  p.on("dialog", (d) => d.accept());
  await click("Dokument löschen");
  await text("Dokument entfernt.").waitFor();
  await click("Normen");
  await p.getByRole("button", { name: /Quelle löschen/ }).click();
  await text("Quelle entfernt.").waitFor();
  await p.goto(url);
  assert.equal(await p.locator("html").getAttribute("lang"), "de");
  await click("EN");
  await text("Find standards.").waitFor();
  assert.equal(await p.locator("html").getAttribute("lang"), "en");
  await p.reload();
  await text("Try the demo").waitFor();
  assert.match(await p.title(), /Offline AI for construction/);
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: 740 });
    await capture("home-en-" + width);
  }
  await click("Open app");
  await text("New document").waitFor();
  await click("Review document");
  await text(
    "Complete all required fields and check your selection.",
  ).waitFor();
  await p.locator("[name=project]").fill("Haus West");
  await click("DE");
  await text("Neues Dokument").waitFor();
  assert.equal(await p.locator("[name=project]").inputValue(), "Haus West");
  await click("EN");
  await click("Open sample");
  await click("Review sample");
  await text("Review results").waitFor();
  await p.getByText(/Source missing/).waitFor();
  assert.equal(
    await p.locator("[name=label] option:checked").textContent(),
    "Daily site report",
  );
  await p.locator("[name=train]").check();
  await click("DE");
  await text("Prüfergebnis").waitFor();
  assert.equal(await p.locator("[name=train]").isChecked(), true);
  await click("EN");
  await capture("review-en");
  await click("Confirm review and archive");
  await text("Document saved to the project archive.").waitFor();
  await p.getByLabel("Filter documents").fill("daily site");
  await text("Muster-Bautagesbericht.txt").waitFor();
  await click("Model");
  await click("Train model");
  await text(
    "Training complete. New documents will use the updated model.",
  ).waitFor();
  await click("Standards");
  await click("Add source");
  await p.setViewportSize({ width: 375, height: 667 });
  await capture("sources-en");
  await p.locator("header .brand").click();
  await text("Try the demo").waitFor();
  await click("DE");
  await p.reload();
  await text("Demo ansehen").waitFor();
  assert.deepEqual(issues, []);
  assert.equal(existsSync(join(dir, "external.txt")), false);
  console.log("Browserprüfung bestanden");
} finally {
  await browser?.close();
  server.kill();
  await sleep(500);
  rmSync(root, { recursive: true, force: true, maxRetries: 3 });
}
