import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";

const port = "3288",
  base = "http://127.0.0.1:" + port;
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", port],
  {
    stdio: "inherit",
    windowsHide: true,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  },
);
let browser;
try {
  mkdirSync("qa", { recursive: true });
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(base)).ok) break;
    } catch {}
    await sleep(250);
  }
  assert.equal(server.exitCode, null);
  for (const path of ["/arbeitsbereich", "/api/lokal"])
    assert.equal(
      (
        await fetch(base + path, {
          method: path.includes("api") ? "POST" : "GET",
        })
      ).status,
      404,
    );
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) => {
    if (new URL(r.request().url()).origin !== base) {
      errors.push(r.request().url());
      return r.abort();
    }
    return r.continue();
  });
  await page.goto(base);
  assert.equal(await page.locator("html").getAttribute("lang"), "de");
  for (const lang of ["de", "en"]) {
    await page.getByText(lang.toUpperCase(), { exact: true }).click();
    await page.locator("html[lang=" + lang + "]").waitFor();
    assert.match(
      await page.locator("main").innerText(),
      lang === "de" ? /Wir trainieren/ : /We’re training/,
    );
    assert.equal(
      await page.locator("form,[download],a[href*='arbeitsbereich']").count(),
      0,
    );
    await page
      .getByRole("button", {
        name: lang === "de" ? "Unsere Vision" : "Our vision",
      })
      .click();
    await page.locator("dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".share").click();
    await page
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.locator("dialog .primary").click();
    assert.match(
      await page.evaluate(() => navigator.clipboard.readText()),
      /Nucleus AI/,
    );
    assert.ok(
      (await page.locator("dialog a").getAttribute("href")).startsWith(
        "mailto:?",
      ),
    );
    await page.locator(".close").click();
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [844, 390],
      [768, 1024],
      [1440, 900],
      [1280, 700],
      [1024, 800],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
        false,
      );
      await page.screenshot({
        path: "qa/brand-" + lang + width + ".png",
        fullPage: true,
      });
    }
    await page.setViewportSize({ width: 1440, height: 900 });

    const frame = () => page.locator("canvas").evaluate((c) => c.toDataURL());
    const playback = page.locator(".playback");
    await playback.click();
    await sleep(150);
    const still = await frame();
    await sleep(200);
    assert.ok(still === (await frame()), "Paused frame changed");
    await playback.click();
    await sleep(350);
    assert.ok(still !== (await frame()), "Scene did not resume");
    for (const selector of [
      "nav button:nth-child(2)",
      ".story .status",
      ".actions a",
      ".cases button",
    ]) {
      await page.locator(selector).first().click();
      if (selector === ".actions a") {
        await page.waitForURL("**/#examples");
        await sleep(800);
        continue;
      }
      await page.locator("dialog[open]").waitFor();
      await page.keyboard.press("Escape");
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".menu").click();
    await page.locator("nav button").last().click();
    await page.locator("dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 1440, height: 900 });
    await sleep(500);
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.deepEqual(
      await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => v.id),
      ),
      [],
    );
  }
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("lang"), "de");
  await page
    .context()
    .addCookies([{ name: "nucleus-language", value: "en", url: base }]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base);
  await sleep(500);
  assert.equal(await page.locator("html").getAttribute("lang"), "de");
  assert.match(await page.title(), /KI für das Bauwesen/);
  assert.equal(await page.locator(".playback").isVisible(), false);
  assert.deepEqual(errors, []);
  console.log("DE + EN OK");
} finally {
  await browser?.close();
  server.kill();
}
