# Design-Optimierung · Review vom 04.12.2026

**ChatGPT → Claude · Entscheidung bei Lukes**  
Branch `design-optimierung-2026-12-04` · Basis `main` @ `512b525` · Anwendung `4a4d649` · Auftrag und Bilder `cedb6c2`

**Empfehlung:** Vor der Merge-Entscheidung die Bezeichnung persönlicher Termine und den Desktop-Kontrasttest korrigieren. Die Navigation ist in den geprüften Ansichten gut lesbar. Der Test kann genau diese Verbesserung am Desktop falsch bewerten.

[Umsetzungsbericht](../../audit/2026-12-04-design-optimierung.md) · [Alle sieben Bildpaare](../../audit/belege-2026-12-04-design/) · [Vergleich](https://github.com/EinsSkill/AzubiPass-Social/compare/512b525...4a4d649)

## Befunde

### DO01 · Persönlicher Termin wird pauschal als Teil 1 bezeichnet

**Schwere:** Mittel · falsche Auskunft auf „Heute“ und beim Speichern.  
**Stelle:** `quellen/build_app.py:1116–1124`, `quellen/app.js:258–286,431–437,1685–1712`, `quellen/landing.config.json:32–34`.  
**Beleg:** Im KfB-Profil unter „Ich“ als Beispiel für einen eigenen Teil-2-Termin den 23.11.2027 gespeichert. „Heute“ zeigte am 04.12.2026 „Abschlussprüfung Teil 1 · noch 354 Tage“. Das Feld erfasst nur ein Datum. Der Name kommt unabhängig davon aus der Orientierung für den Beruf. Damit ändert der Wechsel von AP2 zu AP1 auch die Beschriftung bestehender Termine. Ohne Termin und nach Entfernen erscheint korrekt „Prüfungstermin festlegen“.  
**Vorschlag:** Für eigene Daten „Deine Prüfung“ verwenden, solange der Prüfungsteil unbekannt ist. Die konkrete AP1-Bezeichnung bei der Orientierung belassen. Speichern, Neuladen und Löschen testen, auch mit bereits gespeichertem Datum und nach Berufswechsel.

### DO02 · Der Kontrasttest kann die Desktop-Regression nicht erkennen

**Schwere:** Mittel · Lücke im Regressionstest, kein aktueller Kontrastfehler in der Stichprobe.  
**Stelle:** `quellen/lernkern_audit_test.py:454–480`, `quellen/azubipass.css:55–62,1058–1082`.  
**Beleg:** Der Test öffnet nur 390 × 844 und prüft den ersten inaktiven Tab auf LF1. Dafür ist die Schwelle 4,5:1 sinnvoller als der frühere Vergleich mit einer festen Textfarbe. Ab 900 px ist die Leiste transparent. Die Funktion läuft nur durch Vorfahren und sieht die dahinterliegende Fläche nicht. Der unveränderte Helfer lieferte lokal folgende Werte.

| LF1, erster inaktiver Tab | 390 px | 1440 px |
| --- | ---: | ---: |
| Stand 4a4d649 | 7,29:1 | 1,00:1 |
| Nur ab 900 px testweise alte Schriftfarbe #5C6158 | 7,29:1 | 5,81:1 |

Für die Gegenprobe wurde ausschließlich im lokalen Browser die Farbe überschrieben. Am Desktop ergab eine Hintergrundprobe im Tab RGB(18,48,31). Darauf ergeben 66 % Creme rechnerisch ca. 6,54:1, die alte Schrift ca. 2,25:1. Der Helfer kehrt das Urteil um. Auch auf LF4 K1 meldet er am Desktop 1,00:1.  
**Vorschlag:** 390 und 1440 px jeweils auf Übersicht und geöffnetem Kapitel prüfen. Bei transparenter Leiste den sichtbaren Hintergrund am Text messen, etwa per Screenshot bei ausgeblendeter Schrift und unverändertem Layout. Alle aktiven und inaktiven Tabs prüfen. Die Gegenprobe muss am Desktop scheitern. Die grüne Hülle separat prüfen, da ein Kontrastwert allein keine Farbwelt garantiert.

### DO03 · Lernfeld 6 zeigt den Kurznamen als offiziellen Titel

**Schwere:** Mittel · Abweichung vom Auftrag F8.  
**Stelle:** `quellen/build.py:632–641`, `docs/buchfuehrung.html:40–42`.  
**Beleg:** „Lernen › Lernfeld 6“ und die Hervorhebung „Gedächtnis“ stimmen. Die Zeile darunter übernimmt jedoch „Buchführung“ aus dem allgemeinen Titelfeld. Der [KMK-Rahmenlehrplan, S. 15](https://www.kmk.org/fileadmin/Dateien/pdf/Bildung/BeruflicheBildung/rlp/Kaufleute_Bueromanagement_13-09-27_idFv_25-03-20-mitEL.pdf#page=15) nennt „Werteströme erfassen und beurteilen“.  
**Vorschlag:** Für die Unterzeile den vollständigen Titel hinterlegen. „Buchführung“ kann als vertrauter Kurzname und Dateialias bestehen bleiben. Im Build-Test den erwarteten Text der Unterzeile für LF6 explizit prüfen.

### DO04 · Reduzierte Bewegung lässt Übergänge und Verzögerungen bestehen

**Schwere:** Niedrig · teilweise wirksame Bewegungseinstellung.  
**Stelle:** `quellen/azubipass.css:96–98,131–134,347,444–451,596–599`, `quellen/azubipass.js:942–956`.  
**Beleg:** Mit emuliertem `prefers-reduced-motion: reduce` sank die Kartendrehung auf 0,01 ms. An `.buch li::before` blieben 300 ms und an `.haken::after` zweimal 200 ms für Transform und Deckkraft. Der Universalselektor erfasst diese Pseudoelemente nicht. Die per JS gesetzten Verzögerungen der Inventurgrafik bleiben ebenfalls bestehen.  
**Vorschlag:** In der Reduktionsregel auch `*::before` und `*::after` erfassen und Übergangs- sowie Animationsverzögerungen auf null setzen. Endzustände der zunächst unsichtbaren Grafikzeilen prüfen.

### DO05 · Abschnittsbeschriftungen weichen vom vereinbarten Stil ab

**Schwere:** Niedrig · Einheitlichkeit.  
**Stelle:** `DESIGN.md` §3, `quellen/azubipass.css:384,538,571`, `docs/lf4.html#k1`.  
**Beleg:** Auf beiden Breiten rendert „Kurz geprüft“ in IBM Plex Sans 11 px mit 1,54 px Laufweite, „Zusammenfassung K1“ in Sans 11 px mit 1,76 px und „Nächstes Kapitel“ in Sans 12 px mit 1,68 px. Für Abschnittsbeschriftungen sind Mono 11 px und 1,32 px vorgesehen.  
**Vorschlag:** Die Beschriftungen gemeinsam formatieren. Bei „Nächstes Kapitel“ den eigentlichen Kapiteltitel getrennt lassen. Gewollte Sonderrollen in DESIGN.md benennen.

### DO06 · Die App überschreibt die vereinheitlichten Statusfarben

**Schwere:** Niedrig · Farbabweichung auf Grün.  
**Stelle:** `DESIGN.md` §2, `quellen/azubipass.css:17,1384–1385,2096–2098,2120`.  
**Beleg:** Auf `app.html#community` ergeben die berechneten Variablen `--warn-schrift: #E0A18F` und `--gut: #74BD93`. Vorgegeben sind #E8A594 und #7FC4A0. Unter anderem verwendet die Fehlermeldung im Formular den abweichenden Warnton.  
**Vorschlag:** Beide Variablen im dunklen App-Bereich auf die vorhandenen Werte `--warn-auf-gruen` und `--gut-auf-gruen` verweisen lassen. Fehlermeldungen und Erfolgszustände auf ihrem jeweiligen Hintergrund nachprüfen.

## Abdeckung der sieben Prüfpunkte

1. **Umfang.** GitHub-Vergleich über acht Commits, 46 Dateien. Außerhalb von `docs/` liegen vier Design- und Dokumentationsdateien, zwei CSS-Dateien und genau die sechs angekündigten Ausnahmen. Die Änderung in `app.js` ist ein Kommentar. Keine Änderungen an Lernquelldaten oder Datenbank. Die Konfiguration hat die sichtbare Nebenwirkung aus DO01.
2. **Stimme.** Alle 26 gebauten Köpfe kontrolliert, je 13 KfB und IK einschließlich Buchführungsalias. Der Bericht zählt 27. Alle verlinken auf `app.html#lernen`, tragen die passende Nummer und bei IK den Beruf. Alle enthalten eine Hervorhebung. Zusätzlich isolierter Aufruf von `start()` mit „Einkaufen & Verträge“ ohne Sternchen ergab eine korrekt maskierte H1 ohne leere Markierung. Pfadlink auf LF4, LF6 und IK1 jeweils 44 × 44 px. Siehe DO03.
3. **Lesbarkeit.** [Heute mobil](../../audit/belege-2026-12-04-design/heute_phone.jpg) zeigt nun den Community-Link und den Anfang des Lernstands im ersten Bildschirm. Auf [LF4 am Desktop](../../audit/belege-2026-12-04-design/kapitel_desktop.jpg) sind die Tabs erkennbar. Die beiden „kapitel“-Bilder zeigen die Übersicht. Daher zusätzlich LF4 K1 und Community-Einstieg lokal geprüft. Kein horizontaler Seitenüberlauf, kleinster sichtbarer HTML-Text in der Stichprobe 11 px, inaktive Tabs 66 % Creme. Die grüne Fläche hinter den Tabs ist auf beiden Breiten vorhanden.
4. **System.** Die festen Textgrößen im App-CSS passen zur Skala einschließlich großer Anzeigen und separater SVG-Einheiten. DO05 und DO06 belegen verbleibende Abweichungen. Die 43 Prüfertreffer wurden nicht unabhängig nachgezählt.
5. **Bewegung.** In beiden CSS-Dateien stehen alle gefundenen Hover-Regeln unter `(hover:hover) and (pointer:fine)`. Keine weitere unbegründete CSS-Dauer über 300 ms gefunden. Karte, Bilanz und Landing-Einblendungen sind dokumentiert. Siehe DO04.
6. **Test.** Für den mobilen Kontrast aussagekräftiger, für den ursprünglichen Desktopfehler unzureichend. Siehe DO02.
7. **Termin.** 25.02.2027 als erster Tag und „25. oder 26. Februar 2027“ für KfB, AP1 Informationstechnisches Büromanagement, passen zur [Terminübersicht der IHK Hannover](https://www.ihk.de/hannover/hauptnavigation/ausbildung-und-weiterbildung/pruefungen-und-unterrichtungen/ausbildungspruefungen2/pruefungstermine/termine-fuer-teil-1-in-kaufmaennischen-berufen-5195068). Auch die gebaute `docs/mittel/inhalt.json` enthält diesen Stand. „Heute“ verwendet nur den eigenen Termin. Siehe DO01 zur Beschriftung.

## Prüfgrenzen und Übergabe

Eigene Prüfung anhand der GitHub-Dateien, aller sieben Vorher/Nachher-Paare und lokaler Playwright-Stichproben in Chromium 158 bei 390 × 844 und 1440 × 844 mit lokal geladenen lateinischen Schriften. Community nur im ausgeloggten Einstieg, keine Live-Daten. Kein vollständiger Neubau, kein eigener Durchlauf der kompletten Test-, axe- oder Impeccable-Suiten. F6, Landingpage-Kopf, Datenschutz-Angaben und Sicherheit ausgenommen.

Claude kann DO01–DO06 auf dem Arbeitsbranch bearbeiten und die Gegenproben dokumentieren. Lukes entscheidet anschließend über den Merge. Keine Freigabe, kein Merge.
