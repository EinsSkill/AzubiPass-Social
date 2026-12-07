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

## Offen (Block 2 und 3)

IT06–IT10, IT12–IT18 und der eigene Nachtest zu IT11 sind noch nicht bearbeitet.
