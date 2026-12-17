# Edition II · Probeklausuren am 17.12.2026

**Prüfstand** [8c78329](https://github.com/EinsSkill/AzubiPass-Social/commit/8c7832989e3a8580491443093e7b15b979e5640f) auf dem Arbeitsbranch `edition-ii-lernqualitaet-2026-12-17`. Der vorige Anwendungsstand war b40bd44 mit Übergabe e1443dd. ChatGPT hat den von Lukes beauftragten Klausurteil in der Edition II umgesetzt und geprüft.

## Ablauf

Unter „Probeklausur“ stehen gemischte Aufgaben, ein Lernfeld oder ein einzelnes Kapitel zur Wahl. Im Büromanagement gibt es zusätzlich 13 verknüpfte Vorgänge, etwa den Hoodie-Auftrag und die Finanzierung der Winterkollektion. Die Vorschau zeigt Umfang, mögliche Punkte, Anlagen und Aufgabentypen. Bei wenig Stoff bleibt das gewählte Zeitlimit bestehen. Ein Hinweis nennt die kürzere Bearbeitungszeit.

Die App wählt aus 15, 30, 45, 60 oder 90 Minuten nach Vorgabe der Lernenden. Für neue Bögen bevorzugt sie mehrere Aufgabentypen, Anforderungsbereiche und Kapitel. Der zusammengehörige Stoff steht im Bogen beieinander. „Neu mischen“ ändert die Auswahl und die Ausgangswerte bei variablen Aufgaben. Das bisherige Zeitquiz bleibt unter der Klausurauswahl erreichbar.

Während der Bearbeitung speichert die App die Eingaben, Markierungen, den Aufgabenschlüssel und das absolute Ende im lokalen Lernstand je Beruf. Der Wechsel zur Startseite hält die Uhr nicht an. Beim Wiederöffnen einer abgelaufenen Klausur erfolgt die Auswertung. Eine noch laufende Klausur ist vor einem zweiten Start geschützt.

## Bestand und Bewertung

Die bestehende Aufgabenbank aus `docs/mittel/aufgaben.json` wird von `quellen/build_app.py` aus den gemeinsamen Inhalten erzeugt. Der Build der Edition II übernimmt daraus gezielt die Aufgaben des jeweiligen Berufs, Belege und den Kontenplan in die beiden Offline-Dateien. Der bestehende Quizpool der Edition II ist eigenständig und zählt weiterhin 327 Aufgaben. Die alte App und die Quelldaten des gemeinsamen Bestands bleiben unverändert.

| Umfang | Büromanagement | Industriekaufleute |
|---|---:|---:|
| Kapitel | 76 | 85 |
| Klausuraufgaben | 247 | 285 |
| Mit Anlage | 57 | 7 |
| Mit Selbstbewertung | 78 | 103 |

- Teilpunkte sind bei mehreren Zahleneingaben, Zuordnungen, Reihenfolgen, Mehrfachauswahl und Buchungssätzen möglich. Falsche Kreuze mindern Teilpunkte bis zur Untergrenze null. Gekennzeichnete Folgefehler akzeptieren einen korrekt fortgesetzten Rechenweg.
- Bei Buchungen zählt die beste eindeutige Paarung von Soll-/Haben-Konto und Betrag. Die Reihenfolge der Buchungszeilen ist frei.
- 181 offene Aufgaben haben eine Musterlösung und Kriterien. Eine abgegebene Textantwort bleibt bis zur ersten Bewertung vorläufig. Wer kein Kriterium erfüllt, kann ausdrücklich null Punkte bestätigen. Leere Texte geben direkt null Punkte.
- Die Übersicht sortiert bewertete Lernfelder nach aufsteigender Punktequote. Die Schaltflächen öffnen das jeweilige Lernfeld und die Einzelaufgaben verweisen auf das zugehörige Kapitel. Nach vollständiger Selbstbewertung lassen sich Aufgaben mit Punktverlust getrennt wiederholen. Die Wiederholung behält Fallwerte und verändert das vorherige Ergebnis nicht.
- Die Klausurergebnisse erscheinen im Verlauf. Sie ändern die Quizfortschritte der Kapitel nicht. Die Punkte sind Übungsergebnisse ohne offizielle IHK-Note.

## Prüfung

Vom Projektstamm aus bei vorhandenem gemeinsamen Bestand ausführen.

```sh
python quellen/edition-ii/build_edition.py
node --test quellen/edition-ii/test_klausur.cjs quellen/edition-ii/test_lernstand.cjs
python quellen/edition-ii/test_edition.py
```

| Prüfung | Befund |
|---|---|
| JavaScript | 21 von 21 Tests erfolgreich, einschließlich der sieben bisherigen Regressionstests |
| Daten und Bewertung | 532 Aufgaben jeweils leer und mit vollständiger Lösung für vier Startwerte. Bei konstanten Aufgaben bleibt der Inhalt gleich. Zusätzlich Einzelfälle zu Teilpunkten, Folgefehlern, Zahlenformaten und Sicherungen |
| Zusammenstellung | 202 Schwerpunkte inklusive gemischter Auswahl je Beruf, jeweils fünf Zeitlimits. Kein doppelter Baustein oder überschrittenes Zeitbudget im Test |
| Bedienabläufe | HTML für alle Aufgaben und Auswertungen im simulierten DOM erzeugt. Neustart, Zeitablauf, Schutz vor zweitem Start, Selbstbewertung, Fehlerwiederholung und Fortsetzung eines älteren Zeitquiz geprüft |
| Build und Ablage | 25 Ausgabedateien in zwei Builds identisch. JavaScript-Syntax, Python-Kompilierung und Git-Diff geprüft. Alle 19 Dateien des Anwendungscommits per Git-Objekt-ID abgeglichen |
| Browser | Playwright konnte Chromium nicht starten. Die Tests für 375 und 1440 Pixel sind ergänzt und noch auszuführen. Layout, echte Touch-Bedienung, Offline-Nutzung und Barrierefreiheit dieser Fassung sind offen |

## Vor Übernahme

1. Playwright mit installiertem Chromium und nach Möglichkeit gesetztem `AXE_PFAD` ausführen. Insbesondere die mobile Bedienung der Belege, Zuordnungen und Kontenauswahl prüfen.
2. An einer echten Testkopie einer älteren Sicherung den Gerätewechsel prüfen. Die Edition speichert weiterhin lokal. Gespeicherte Bögen referenzieren Aufgaben-IDs und einen Startwert. Bei späteren Änderungen am Bestand müssen alte IDs, Berechnungsregeln und Antwortpositionen berücksichtigt werden.
3. Inhaltlich gegenprüfen. Die automatisierten Tests bestätigen technische Konsistenz. Sie ersetzen keine fachliche Prüfung der 532 Aufgaben und ihrer Musterlösungen. Im Build der Edition wurden die Fallannahmen und Hinweise zu LF 4 K5 an den korrigierten Lernzettel angepasst.

Keine Änderungen an Konten, Community oder Supabase. Keine Freigabe zur Übernahme in die Hauptversion und keine Veröffentlichung.
