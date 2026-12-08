# Korrekturen zum Intensivtest · Block 1 (IT01–IT05)

**Stand:** 07.12.2026 · **Branch:** `intensivtest-korrekturen-2026-12-07` (von `design-optimierung-2026-12-04` @ `e36a34e`, damit sich die Änderungen an `azubipass.css` und `app.js` nicht überschneiden) · **Grundlage:** [Intensivtest `af21c4b`](../community/review/2026-12-04-intensivtest-4a4d649.md) · nicht gemergt, nicht live.

IT01–IT04 stecken in Programmteilen, die der Design-Branch nicht verändert hat (`aufgaben.js`, `kern.js`, Import/Reset in `app.js`). Sie sind also auch auf `main` und damit live. IT05 ist ebenfalls schon auf `main` vorhanden (gleiche Regel `.voc-eingabe`).

## Umgesetzt

| ID | Ursache | Änderung | Nachweis |
| --- | --- | --- | --- |
| IT01 | Jeder Tab schrieb seinen ganzen Klausurbogen zurück. | Ein Bearbeiter je Bogen: Der Tab trägt beim Starten, Fortsetzen oder Öffnen seine Kennung als `halter` ein. Geschrieben wird nur, solange die gespeicherte `id` gleich ist und dieser Tab hält. Andere Tabs sehen sofort (Ereignis `storage`) „Diese Probeklausur ist in einem anderen Tab offen“, die Uhr stoppt, mit „Hier weiterbearbeiten“ (lädt den aktuellen Bogen und übernimmt) oder „Zur Auswahl“. | A tippt, B öffnet: B sieht As Eingabe, A ist gesperrt. B tippt und markiert, A übernimmt: As Feld zeigt Bs Wert, B ist gesperrt; nach dem Neuladen ist alles da. |
| IT02 | Ein alter Tab schrieb den Bogen nach einem Reset zurück. | Gleiche Regel: Fehlt der gespeicherte Bogen oder hat er eine andere `id`, schreibt der Tab nicht mehr und zeigt „Diese Probeklausur ist hier beendet“. `abgeben()` prüft vorher den Halter. | Reset in B: A zeigt die Sperre, kein Bogen im Speicher, auch nach `pagehide`; B bietet keine laufende Klausur mehr an. |
| IT03 | `zustandSichern()` verschluckte Schreibfehler; der Termin prüfte nur einen Testschlüssel. | Klausur: `zustandSichern()` gibt das Ergebnis zurück; bei Fehler Kasten „Speichern fehlgeschlagen … nicht neu laden“ mit „Erneut speichern“, „Später weiter“ bleibt im Bogen. Termin: `pruefungsterminSetzen` schreibt sofort und gibt das echte Ergebnis zurück; „Termin gespeichert“ nur bei Erfolg. Reset meldet ebenfalls einen Fehlschlag. | Simulierter `QuotaExceededError`: Termin meldet „Nicht gespeichert“ (nach Neuladen wirklich leer), Klausur zeigt den Kasten schon beim ersten Speichern und mittendrin; nach Freigabe klappt „Erneut speichern“, der Wert übersteht das Neuladen. |
| IT04 | Nach Import/Reset blieb die gezeichnete Sicht beim alten Beruf, der Termin wurde über diesen geschrieben, aber über den aktiven gelesen. | `nachBerufswechsel()` bestimmt nach Import, Reset und Kontoübernahme zuerst Beruf und Filter. Der Termin liest und schreibt über `AP.beruf()`. | IK-Sicherung in frisches Profil: IK aktiv und angezeigt, Feld zeigt den IK-Termin, Änderung landet bei IK, Büromanagement bleibt leer. Reset aus IK: ohne Neuladen Büromanagement in Auswahl und Lernen. |
| IT05 | Das Feld erbte im grünen Bereich Creme-Schrift auf fast durchsichtigem Grund (1,01:1). | Feste Farben auf der hellen Karte: Schrift `#1A1D1A` auf `#FFFDF7`, Cursor, Markierung, Platzhalter und gesperrter Zustand. | 320, 390 und 1440 px mit Eingabe: mindestens 4,5:1. |
| IT11 (teilweise) | Status im Kopf, Orientierung und Meldung wurden getrennt aktualisiert. | Nach Speichern/Entfernen wird die ganze Termingruppe neu aufgebaut, Fokus auf „Termin speichern“, Meldung danach als Status. | im Zuge von IT03/IT04 mitgeprüft; eigener Nachtest folgt mit Block 3. |

## Tests

- Neue Suite `quellen/intensivtest_korrekturen_test.py` (IT01–IT05). **Gegenprobe:** Gegen den Bau `e36a34e` schlägt jeder Block fehl (IT01/IT02 keine Sperre, IT03 „Termin gespeichert“ trotz Fehler, IT04 Termin bei Büromanagement, IT05 1,0:1); gegen den neuen Bau besteht alles.
- Bestehende Suiten: siehe Übergabe in `doku/community/uebergabe.md`.

## Nacharbeit nach der Gegenprüfung `024df3f` (Commit `d4a10fe`)

| ID | Ursache | Änderung | Nachweis (Gegenprobe am Bau `73e992d` scheitert) |
| --- | --- | --- | --- |
| GP01 | `starten()` ersetzte einen inzwischen begonnenen Bogen ohne Halterprüfung. | Läuft schon eine Klausur, fragt der Start ausdrücklich vor dem Verwerfen. Eine offene Vorschau wechselt beim Ereignis `storage` zur Auswahl mit „Weiterschreiben“. | B in der Vorschau, A startet und speichert: B bietet Fortsetzen; erneuter Start in B fragt, Abbrechen lässt ID, Endzeit, Eingabe und Markierung (auch nach Neuladen) unverändert. |
| GP02 | `schreibeBogen()` setzte `gespeichert` vor dem Schreiben. | `gespeichert` und `halter` erst nach Erfolg, sonst zurückgenommen. Ein nie gespeicherter Bogen wird beim Wiedereinstieg weitergeführt; gegen einen anderswo begonnenen Bogen gibt es die Wahl („fremd“). | Erstes Schreiben abgelehnt, freigegeben, „Erneut speichern“: Bogen da, keine Beendet-Meldung, nach Neuladen gleiche ID und Endzeit. |
| GP03 | Wiedereinstieg übernahm den gespeicherten Stand. | Stand des letzten erfolgreichen Schreibens wird als Basis gehalten; beim Wiedereinstieg werden ungesicherte Änderungen dieses Tabs auf den gespeicherten Stand gelegt. Warnung vor dem Schließen, solange etwas ungesichert ist. | Korrektur unter Schreibfehler, Heute → Probeklausur: Wert bleibt (Speicher blockiert und frei), Browser-Zurück ebenso. |
| GP04 | Übernahme lud nur den gespeicherten Stand. | Dreiwege-Zusammenführung je Feld (Antwortteil, Markierung, Selbstbewertung). Verschiedene Felder werden vereint; dasselbe Feld mit zwei Werten wird zur Wahl gestellt („Zwei Stände zusammenführen“). Die Sperre nennt die Zahl ungesicherter Änderungen. Nach Abgabe im anderen Tab wird nichts nachgetragen. | Markierung aus B + Korrektur aus A gemeinsam, auch nach Neuladen; Konflikt 1234,56 vs. 999: Wahl „Dieser Tab“ bzw. „Anderer Tab“ gilt nach Neuladen. IT02 weiter bestanden. |

## Block 2 (Commit `252aa8f`)

| ID | Änderung | Nachweis (Gegenprobe am Bau `d4a10fe` scheitert) |
| --- | --- | --- |
| IT06 | Suche merkt sich den Beruf der letzten Suche und filtert beim Öffnen nach einem Wechsel mit demselben Text neu. | KfB „LF1“ → IK → Suche: Links auf `ik2024-…`, zurück zu KfB: `lf1.html`. |
| IT07 | Ladefehler setzt `suchStatus = "fehler"` statt eines leeren Index; Hinweis mit „Erneut laden“, Begriffe als Teilergebnis gekennzeichnet, neue Eingabe lädt erneut. | Abgebrochener Abruf: Hinweis statt „Nichts gefunden“; „Erneut laden“ bzw. neue Eingabe liefern ohne Reload volle Treffer. |
| IT16 | „60 von N Treffern“, Knopf „Weitere 60 zeigen“, Fokus auf den ersten neuen Treffer. | „LF1“: 60 von 465, nach Klick 120; „Kleinbetragsrechnung“ unter der Grenze ohne Kürzung und ohne Knopf. |
| IT08 | `alternativen` gelten nur für Englisch als Ziel, neues optionales Feld `alternativen_de` für Deutsch. Mehrere deutsche Bedeutungen („einschließen, beinhalten“) gelten einzeln, englische Antworten auch ohne „to“. | „quotation“ → „quote“: falsch, Lösung nur „Angebot“; „Angebot“ → „quote“: richtig; „to include“ → „beinhalten“: richtig. |
| IT09 | Enter prüft; nach falscher Eingabe Fokus auf „Nochmal“, die Gegenstufung heißt „Doch gewusst“. | „XXX“ + Enter + Enter: Fehler gezählt, Fach 1. |
| IT10 | Beschriftung, Klasse und Zählung aus dem aktuellen Ergebnis. | Lücke → eigene Antwort → Vergleich → Lücke → eigene Antwort, auch nach Neuladen. |
| IT17 | Zahl „Meine Fehler“ beim Wiederöffnen aus demselben Bestand wie die Zusammenfassung; ohne Fehler nicht wählbar. | Frisches Profil: „(0)“ gesperrt; nach einer Sitzung mit einem „Nochmal“: „(1)“ und „1 mit Fehlern“. |

Nicht geändert: die inhaltliche Prüfung mehrfach vorkommender Vokabeln („brand“, „competitor“, „supplier“, „trainee“, „promotion“). Das ist eine fachliche Entscheidung je Block; der Code lässt jetzt kontextabhängige deutsche Alternativen über `alternativen_de` zu.

## Nacharbeit nach der Gegenprüfung `28567b0` (Commit `f323012`)

| ID | Änderung | Nachweis (Gegenprobe am Bau `252aa8f` scheitert) |
| --- | --- | --- |
| GP05 | Die offene Konfliktauswahl merkt sich den Stand, gegen den sie berechnet wurde. Ändert der andere Tab etwas, wird sie sofort neu berechnet (Ereignis `storage`) und beim Übernehmen noch einmal geprüft, im selben Schritt wie das Schreiben. Entscheidungen gelten nur für unveränderte Wertepaare, sonst wird neu gefragt. Ist der Bogen inzwischen abgegeben, wechselt der Tab zur Auswertung mit Hinweis und schreibt nichts zurück; ein Reset bleibt leer. | Markierung aus B bleibt neben dem gewählten Wert; 444 erscheint vor der Entscheidung und bleibt; Abgabe bleibt mit `ende = null` und `beendetAm` abgeschlossen, 222 wird nicht nachgetragen; Reset leer – jeweils auch nach Neuladen. |
| GP06 | Deutsche Lösungen nur als vollständige Formen: Trennung an „;“, an „ / “ mit Leerzeichen und an Kommas nur zwischen kurzen Begriffen; Kurzformen werden ausgeschrieben (`Auszubildende/r`, `Bürokaufmann/-frau`, `Geschäftsführer/in`, `(be)liefern`, `(Handels-)Marke`, `(eine Firma) übernehmen`), keine Teile unter drei Buchstaben. | „r“, „in“, „frau“ und Erklärungsreste falsch; „Auszubildender“, „Auszubildende“, „Bürokauffrau“, „Geschäftsführerin“, „einschließen“, „benachrichtigen“, „Handelsmarke“ richtig. |

**Vokabeldaten (Entscheidung Lukes, 08.12.; Commit nach `c34fd82`):** Die mehrfach vorkommenden Wörter behalten ihre Bedeutung je Block. Zusätzlich gelten über `alternativen_de` weibliche und männliche Vollformen und passende Synonyme: trainee (Auszubildende, Auszubildender, Azubi), competitor (Konkurrent/in, Wettbewerber/in, Mitbewerber/in), supplier (Lieferant/in, Zulieferer, im Wochentest auch Anbieter), brand (Markenname, Handelsmarke), promotion (Woche 2: beruflicher Aufstieg; Marketing: Werbeaktion, Verkaufsaktion). „Beförderung“ bleibt im Marketing falsch, „Verkaufsförderung“ in Woche 2. Dabei aufgefallen: `build_app.py` reichte `alternativen_de` nicht an die App weiter; behoben.

## Block 3 (Commit `c34fd82`)

| ID | Änderung | Nachweis (Gegenprobe am Bau `f323012`) |
| --- | --- | --- |
| IT11 | Schon mit Block 1 behoben (Termingruppe wird gemeinsam neu aufgebaut); jetzt eigener Nachtest. | Speichern: Status „noch N Tage“ = Heute, keine Orientierung, Bestätigung, Fokus auf „Termin speichern“; Entfernen: „offen“, Orientierung, Rückmeldung. Besteht auch am alten Bau. |
| IT12 | Heller Goldton `--gold-hell` (#E0C060, 5,3:1) für Begriffe und Paragraphen auf der Zusammenfassung; Begriffe in der Grafikregel creme; Stufenreiter ohne zusätzliche Transparenz; Matrixachse volles Gold; Standhinweis in Grafiken heller; Balkenplan-Beschriftung creme auf dunklerem Balken; Bilanzblöcke mit Farbstufen, die überall 4,5:1 erreichen. | axe `color-contrast` über alle 161 Kapitel bei 390 px: vorher 133 Stellen in 49 Ansichten, jetzt 0. Regressionstest an den acht genannten Kapiteln. |
| IT13 | Die Fokusregel für Tabellen gilt jetzt auch für `.lager-buehne`, `.liq-buehne`, `.be-buehne`: Tab-Halt, Rolle und Name nur, wenn wirklich gescrollt wird; Neubewertung nach Inhalts- und Größenänderungen. | 320 und 390 px: Tab-Halt mit Namen, Pfeiltasten bis zum rechten Rand, axe ohne Befund; 1440 px ohne Tab-Halt. |
| IT14 | Balkenplan als `role="group"` mit Namen; Vorgänge mit `aria-pressed` und beschreibendem Namen; Fokus kehrt nach dem Neuzeichnen zum Vorgang zurück; Projektende als Statuszeile. | Alle fünf Pläne: Enter wählt und hebt auf, Fokus bleibt; axe ohne `nested-interactive`. Screenreader-Prüfung steht aus. |
| IT15 | Gitter und Eingabefeld getrennt: Das Feld bleibt beim Tippen bestehen. Nur ganze Zahlen 0–30 rechnen, sonst Hinweis und `aria-invalid`, Rechnung unverändert; leer = 0. | „12“ mit Pause, 0, 1, 30, leer gültig; 31, 45, −1 ungültig ohne Rechenänderung; Rücktaste. |
| IT18 | Landing zählt lokale Kalendertage (Mittag gegen Mittag). | Europe/Berlin: 24.02. 23:59 → 1; 25.02. 00:00, 00:30, 01:00 → 0. |

## Offen

Nichts aus IT01–IT18 und GP01–GP06. Nicht geprüft: echte Mobilgeräte, andere Browser, Screenreader, Livekonten.
