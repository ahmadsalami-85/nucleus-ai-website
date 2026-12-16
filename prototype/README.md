# Nucleus AI für das Bauwesen

Einzelplatz für Bauakten und Recherche im eigenen Vorschriftenbestand. Die Startseite unter `/` stellt das Produkt vor. Unter `/arbeitsbereich` laufen Dateiimport, Klassifikation, Suche und Ablage. Der Server gehört auf den lokalen Arbeitsplatz. Die API ist nicht für einen öffentlich erreichbaren Server ausgelegt.

**DE / EN** wechselt die Sprache auf der Startseite und im Arbeitsbereich. Deutsch ist voreingestellt. Der Browser speichert die Auswahl ein Jahr lang im lokalen Cookie `nucleus-language`. Originaltexte, Suchbegriffe, Projektnamen und das auf deutsche Dokumente ausgelegte Modell bleiben unverändert.

## Sofort ausprobieren

1. Das Windows-Paket vollständig in einen kurzen lokalen Pfad entpacken. `Nucleus\Start.cmd` öffnen. Das Paket enthält Node.js und die benötigten Module. Die lokale Seite öffnet sich unter http://127.0.0.1:3277. Den Server mit Strg+C beenden.
2. **Demo ansehen → Beispiel prüfen** lädt einen fiktiven Bautagesbericht. Erst die Prüfung speichert die Datei. Im Ergebnis das Original, die vorgeschlagene Art und fehlende Angaben prüfen. **Prüfung bestätigen und ablegen** verschiebt den Eintrag aus den offenen Prüfungen ins Archiv.
3. **Normen → Quelle hinzufügen** speichert einen selbst bereitgestellten, freigegebenen Text mit Kennung, Ausgabe und Titel. Für einen Test dienen die fiktiven Dateien unter `docs/Beispiele`. Das Paket enthält keine DIN-Volltexte.
4. Im **Archiv** eine Ablage öffnen und bei Bedarf die Dokumentart korrigieren. **Für lokales Training freigeben** ist anfangs aus. Unter **Modell** erfolgt das Neutraining mit den freigegebenen Texten.

Der erste Start erzeugt `%LOCALAPPDATA%\NucleusBau\bauakte.sqlite`. Ein eigener absoluter Ordner kann vor dem Start über `NUCLEUS_DATA` gewählt werden. Die SQLite-Datei ist nicht selbst verschlüsselt. Starten Sie mit fiktiven Daten.

## Entwicklung und reproduzierbarer Build

Auf einem verbundenen Windows-x64-Baurechner mit npm und Node.js 22.16+ oder 24 die gesperrten Paketversionen installieren. Nur die Bereitstellung von Software und Browserwerkzeugen benötigt einen Paketbestand. Für das Training werden keine externen Daten geladen.

```powershell
npm ci
$env:NEXT_TELEMETRY_DISABLED = '1'
npm run dev
```

Entwicklungsadresse http://127.0.0.1:3000. Vor der Weitergabe in einer sauberen Arbeitskopie bauen. Die separate Windows-Laufzeit ist als optionale Abhängigkeit im Lockfile verankert.

```powershell
npm run check
npm test
npm run build
npm run bundle
npm run qa
```

Für die Browserprüfung ein lokales Chromium über `CHROME_PATH` angeben oder den Playwright-Browser auf der Build-Maschine vorab installieren. Die Prüfung nutzt Port 3288, eine temporäre Kopie und eine eigene Datenbank. Sie blockiert externe Browseranfragen und prüft Node-TCP-Verbindungen. `dist/Nucleus` als Ganzes übertragen. Vor einem neuen Paket einen frischen Ausgabeordner verwenden. Paketinhalt und Prüfsumme vor dem Import ins abgeschottete Netz prüfen. Eine Prüfung auf tatsächlich physisch getrennten Zielrechnern steht aus.

## Unterlagen

- [Betrieb und Beispiele](docs/Betrieb.md)
- [Trainingsplan, Qualität und Hardware](docs/Training.md)
- [Datenschutz, Lizenzen und Freigabe](docs/Datenschutz.md)
- [Deutscher Marktauftritt](docs/Marketing.md)
- [Bildauftrag](docs/bild.md)

Für reale Verarbeitung fehlen insbesondere ein abgesichertes Betriebskonzept, eine belastbare Qualitätsmessung auf internen Unterlagen und bei entsprechender Anforderung eine revisionssichere Archivlösung.
