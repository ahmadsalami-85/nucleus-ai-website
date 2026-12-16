# Modell und lokaler Trainingsplan

## Ziel und technische Wahl

Der Klassifikator schlägt Bautagesbericht, Lieferschein, Baurechnung oder Abnahmeprotokoll vor. Er darf sich enthalten. Die Bauleitung entscheidet über die Ablage. Die Normensuche ist eine getrennte Textsuche mit Quellenbeleg. Es gibt keinen generativen Antwortdienst und kein vortrainiertes Sprachmodell.

Next.js 16.5.2, React 19 und TypeScript liefern die deutschsprachige Oberfläche und die lokale HTTP-Schnittstelle. Node.js, SQLite und PDF.js übernehmen Speicherung und Extraktion. Schriften, Icons und Baustellenmotiv liegen lokal vor. Die Windows-Ausgabe enthält Node.js 24.24.0. Eine Python-Umgebung oder GPU ist unnötig.

Für den Pilotversuch empfehle ich vier CPU-Kerne, 8 GB RAM und eine verschlüsselte SSD. Für parallele Büroprogramme und umfangreichere Akten sind 16 GB RAM sinnvoll. Den Speicherbedarf anhand eines repräsentativen Testimports einschließlich Datenbank, Sicherungen und Wiederherstellungskopie messen. Volltextsuche und Training arbeiten im Arbeitsspeicher. Laufzeit, Speicher und Suchqualität vor einem größeren Ausbau messen. Keine Kapazitätsgarantie.

## Was lokal gelernt wird

Beim ersten Zugriff werden 32 eigens geschriebene deutsche Kurztexte aus lib/model.ts trainiert, acht je Klasse. Für jede Klasse bildet das Modell einen normalisierten Schwerpunkt aus TF-IDF-Vektoren. Es nutzt Wörter und die letzten sechs Buchstaben längerer Wörter aus den ersten 32.000 Zeichen. Endungen erhalten halbes Gewicht. Die Entscheidung vergleicht Kosinusähnlichkeiten. Ohne gemeinsames Wort, unter 0,15 Ähnlichkeit oder unter 0,05 Abstand zum zweiten Platz bleibt die Klasse offen. Diese Startwerte sind keine Wahrscheinlichkeiten. Die Oberfläche nennt beitragende Begriffe.

Freigaben sind optisch und technisch von der Ablage getrennt. Erst „Modell trainieren“ berücksichtigt neue Freigaben. Eine Korrektur oder Entfernung einer bestehenden Trainingsfreigabe berechnet das Modell sofort aus allen verbleibenden Freigaben und den Starttexten neu. Das ersetzt die aktiven Gewichte. Frühere Dokumente behalten ihren ursprünglichen Vorschlag und die damalige Versionsnummer. Es gibt keine automatische Rückkehr zu früheren Gewichten.

## Pilotzyklus

1. Ein internes Verzeichnis zugelassener Projekte, Dokumentarten, Zwecke und Verantwortlicher anlegen. Pro Klasse möglichst verschiedene Gewerke, Firmen, Vorlagen, Jahreszeiten und Scanqualitäten aufnehmen. Als erste Arbeitsgröße je 50 bis 100 fachlich geprüfte Beispiele anstreben und nach Fehlerverteilung erweitern. Keine fremden Korpora oder Webabfragen.
2. Personenbezug und Geschäftsgeheimnisse für das Training vor dem Import minimieren. Unterschriften, IBAN, Privatanschriften und private Kontaktdaten entfernen. Die bereinigte Fassung ist eine separate Arbeitskopie. Bei schutzbedürftigen Originalen die Trainingsfreigabe auslassen. Dateiduplikate per Prüfsumme und nahe Kopien per Textvergleich aussortieren.
3. Den Hauptzweck annotieren. Tagesablauf und Personal ergeben einen Bautagesbericht. Eine Materialübergabe ergibt einen Lieferschein. Eine Zahlungsforderung ergibt eine Baurechnung. Die förmliche Leistungsabnahme ergibt ein Abnahmeprotokoll. Mischakten trennen. Unklare, fremde oder unlesbare Dokumente offen lassen. Zwei Fachkräfte prüfen unabhängig eine Stichprobe und alle Grenzfälle. Uneinigkeit vor der Freigabe dokumentieren.
4. Projekte, Absender und Vorlagenfamilien als Gruppen trennen. Beispielsweise 70 % zum Training, 15 % zur Entwicklung, 15 % als gesperrten Abschlusstest verwenden. Niemals Kopien einer Vorlage mit bloß geändertem Datum über diese Grenzen verteilen. Auf ausreichende Klassenabdeckung achten. Negative Beispiele getrennt als Enthaltungstest führen.
5. Ausgewählte Trainingsdateien prüfen, mit korrekter Klasse freigeben und neu trainieren. Den neuen Stand zuerst in einer eigenen Pilotdatenbank erproben. Für die Bewertung im eingerichteten Quellprojekt dieselbe Datenbank über NUCLEUS_DATA wählen. Für den Prüfbestand UTF-8-JSONL außerhalb des Repositories verwenden. Jede Zeile enthält genau einen Text mit Referenzklasse.

```json
{"label":"Lieferschein","content":"Anlieferung von zehn Paletten, Empfänger Musterbau"}
```

```powershell
$env:NUCLEUS_DATA = 'D:\BauPilot\Daten'
npm run evaluate -- D:\BauPilot\Kontrolle.jsonl
```

6. Das Werkzeug weist exakte normalisierte Dopplungen zurück. Es erkennt keine verwandten Vorlagen. Es gibt Präzision, Trefferquote, offene Fälle und Makro-F1 aus, ohne Texte oder Dateinamen zu protokollieren. Enthaltungen zählen als verpasste Treffer. Zusätzlich Zuordnungsfehler nach Gewerk, falsche Prüfhinweise, Fehlalarme bei Ausgaben und falsche Fundstellen manuell protokollieren. Die fachliche Leitung definiert vertretbare Fehler pro Klasse vor Sichtung der Testdaten.
7. Bei Fehlerhäufungen neue unabhängige Trainingsfälle hinzufügen und Schwellenwerte ausschließlich mit Entwicklungsdaten überprüfen. Vor jeder Freigabe Datenstand, Modellversion, Codeversion, Messwerte und Entscheidung in einem geschützten Protokoll festhalten. Bei Rückschritt den Pilotstand verwerfen. Keine ältere Datenbanksicherung über neue Akten schreiben. Für einen neuen Durchlauf nach Nutzung des Abschlusstests einen frischen Prüfbestand abgrenzen.

Die mitgelieferten automatisierten Tests verwenden erfundene Texte. Sie zeigen funktionierendes Verhalten unter kontrollierten Bedingungen. Reale Leistungswerte sind offen.
