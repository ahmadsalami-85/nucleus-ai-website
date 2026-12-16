import {
  cpSync,
  mkdirSync,
  readdirSync,
  existsSync,
  writeFileSync,
  readFileSync,
} from "node:fs";
import { join } from "node:path";
const out = process.env.NUCLEUS_BUNDLE || "dist/Nucleus";
function checkPackage() {
  if (!existsSync(out)) return;
  for (const name of readdirSync(out, { recursive: true, encoding: "utf8" })) {
    if (
      /(^|[\\/])(qa|data|\.env[^\\/]*)([\\/]|$)|\.(sqlite3?|db)([-.].*)?$/i.test(
        name,
      )
    )
      throw new Error(
        "Unerwartete Daten im Ausgabeordner. Bitte einen leeren Ordner verwenden.",
      );
  }
}
checkPackage();
const copy = (src, to) =>
  cpSync(src, join(out, to), { recursive: true, dereference: true });
mkdirSync(out, { recursive: true });
// Package only Next.js runtime files, never additional traced workspace folders.
for (const name of [".next", "node_modules", "server.js", "package.json"]) {
  copy(join(".next/standalone", name), name);
}
copy(".next/static", ".next/static");
copy("public", "public");
copy("docs", "Dokumentation");
copy("node_modules/node-win-x64/bin/node.exe", "node.exe");
for (const name of [
  ...Object.keys(
    JSON.parse(readFileSync("package.json", "utf-8")).dependencies,
  ),
  "sharp",
  "styled-jsx",
  "semver",
  "@napi-rs/canvas",
  "@swc/helpers",
  "detect-libc",
  "client-only",
  "@next/env",
  "@img/sharp-win32-x64",
  "@img/colour",
  "@emnapi/runtime",
]) {
  const dir = "node_modules/" + name;
  if (existsSync(dir))
    for (const f of readdirSync(dir).filter((f) =>
      /^(license|notice|copying)/i.test(f),
    ))
      copy(join(dir, f), "Lizenzen/" + name.replace("/", "-") + "-" + f);
}
writeFileSync(
  join(out, "Start.cmd"),
  [
    "@echo off",
    "setlocal",
    'cd /d "%~dp0"',
    "set HOSTNAME=127.0.0.1",
    "set PORT=3277",
    "set NEXT_TELEMETRY_DISABLED=1",
    "echo Nucleus AI - Lokaler Betrieb auf http://127.0.0.1:3277",
    "echo Dieses Fenster zum Beenden schliessen.",
    "start \"\" /b powershell.exe -NoProfile -WindowStyle Hidden -Command \"for ($i=0; $i -lt 20; $i++) {try {if ((Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3277' -TimeoutSec 2).StatusCode -eq 200) {Start-Process 'http://127.0.0.1:3277'; break}} catch {}; Start-Sleep -Milliseconds 500}\"",
    '"%~dp0node.exe" server.js',
    "if errorlevel 1 pause",
    "",
  ].join("\r\n"),
);
checkPackage();
console.log("Windows-Paket erstellt unter " + out);
