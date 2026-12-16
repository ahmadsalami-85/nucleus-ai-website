# Kurzanleitung für die Bauleitung

## Start

Mit **DE / EN** oben rechts wechseln Sie zwischen Deutsch und Englisch. Der Browser merkt sich die Wahl. Der Sprachwechsel übersetzt die Bedienoberfläche und Prüfhinweise. Die Dokumenttexte, Suchbegriffe und Quellen bleiben im Original. Für das Modell und die Prüfregeln sind weiterhin deutschsprachige Bauunterlagen vorgesehen.

Entpacken Sie das gesamte Windows-Paket lokal. Doppelklicken Sie auf Start.cmd und lassen Sie das Fenster offen. Falls der Browser geschlossen bleibt, öffnen Sie http://127.0.0.1:3277. Prüfen Sie bei einem Portkonflikt zuerst, ob bereits eine Instanz läuft. Beenden Sie den Dienst mit Strg+C.

## Durchlauf mit zwei erfundenen Texten

1. Unter **Normen** eine Quelle hinzufügen. Verwenden Sie aus dem Ordner Beispiele die Datei Projektregel.txt, die Kennung BR-WEST, den Stand 2026-01 und den Titel „Übungsprojekt West“. Das Material ist frei für diesen Test.
2. Nach „Schalungsplan“ oder „§ 12“ suchen. Prüfen Sie den Textblock. Das Beispiel ist eine frei erfundene interne Regel. Die Kennung BR-WEST ist nur für die Suche gedacht.
3. Unter **Dokumente** das Projekt „Übungsprojekt West“ eintragen und Lieferschein.txt prüfen. Bestätigen Sie die Zuordnung erst nach Kontrolle des Textes. Die Datei bleibt bis dahin im Eingang. Ein erneuter Import identischer Bytes öffnet den vorhandenen Eintrag auch bei abweichendem Projektnamen.
4. Im Archiv nach „West“ suchen, das Original herunterladen und mit der eigenen Datei vergleichen. Das System vergleicht die Bytes zusätzlich per SHA-256 mit dem Importwert. Dies belegt keine Herkunft oder Signatur.
5. Über **Beispiel öffnen** den fiktiven Tagesbericht prüfen. Sein DIN-Verweis zeigt ohne passende Quelle „Quelle fehlt“. Hieraus folgt keine Aussage zur Gültigkeit der Ausgabe.

## Grenzen bei der Prüfung

- Text-PDF mit höchstens 250 Seiten oder TXT in UTF-8. Maximal 8.000.000 Bytes und 600.000 Zeichen. Keine Bilderkennung, Planprüfung oder statische Berechnung. Reine Scans benötigen vorab lokale OCR und Sichtkontrolle. PDF-Spalten, Tabellen und Sonderzeichen können falsch extrahiert werden.
- Die Merkmalsprüfung sucht Hinweise im Text. Ein Wort wie „Unterschrift“ belegt keine unterzeichnete Abnahme. Datumsangaben werden als Muster erkannt. Beträge, Vollständigkeit und materielle Richtigkeit sind fachlich zu prüfen.
- Automatisch erkannt werden bis zu 50 Verweise in gängigen Schreibweisen von DIN, DIN EN, ISO in Kombination mit DIN, EN, VOB/A bis C, GEG, BauGB, BauNVO, BauO NRW und BayBO. Für den Versionsabgleich die Kennung ohne Ausgabe eintragen und den Stand exakt wie im Zitat angeben, etwa JJJJ-MM nach dem Doppelpunkt. Einfache Paragrafenzitate direkt vor oder nach der Kennung werden auf Erwähnung abgeglichen. Absätze, Verweisungsketten, Änderungen und regionale Gültigkeit prüft das System nicht.
- Quellen bleiben mit Kennung, Titel, Ausgabe, Hash und extrahierten Textblöcken gespeichert. Bewahren Sie die autorisierte Originalquelle separat auf. Die Seitenzahlen beziehen sich auf die PDF-Reihenfolge, TXT zählt als eine Seite. Die Suche verlangt alle Begriffe im jeweiligen Textblock oder seinen Metadaten und liefert maximal 30 Ergebnisse. Prüfen Sie bei mehreren Ausgaben die konkrete Fassung. Kein Treffer beweist keine Abwesenheit einer Anforderung.
- Das Archiv ist eine lokale Arbeitsablage ohne Benutzerrollen, Aufbewahrungssperren oder unveränderliches Protokoll. Laden Sie nur vertrauenswürdige Dateien. Beachten Sie die Hinweise in Datenschutz.md.
