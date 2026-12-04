# Design-Prüfung und -Optimierung · 04.12.2026

**Rolle:** Claude, Umsetzung. **Auftrag:** Lukes am 04.12.2026 (Phasen 2–4 des Skill-Plans; Reihenfolge Lesbarkeit → Einheitlichkeit → Animationen, Umfang „alles“, F8 als Varianten, gewählt: „Stimme“). **Basis:** `main` @ `512b525`. **Branch:** `design-optimierung-2026-12-04`. Nicht gemergt, nicht live.

Werkzeuge: Impeccable (Audit, Critique, Prüfer mit 62 Regeln, auf einer Kopie ausgeführt), Vercel Web Interface Guidelines, Design Critique und Design System Audit, Review Animations und Emil Design Eng, Prototype, axe-core 4.10.2 (WCAG 2.2 AA), eigene Messung der Tippziele und Überläufe mit Playwright.

## Ergebnis in Zahlen

| Messung | vorher (`512b525`) | nachher (Branch) |
| --- | --- | --- |
| axe-Verstöße auf 15 Ansichten (Handy 390 px, Desktop 1440 px) | 4 (Lernfeldseite Desktop) | 0 |
| Impeccable-Prüfer, Treffer auf 31 Seiten | 2.579 | 732 |
| davon Schrift unter 11 px | 1.630 | 0 |
| davon Farben außerhalb DESIGN.md | 206 | 43 |
| davon typische KI-Muster (Kursiv-Kopf, Augenbrauen-Chip, Versalien-Text, Icon-Kacheln, Pulsieren, Federeffekt) | 54 | 2 (Kopf der Landingpage) |
| Schriftgrößen in `azubipass.css` | 37 | 17 (davon 2 SVG-Einheiten) |
| Schriftgrößen auf einer Kapitelseite (gerendert) | 27–29 | 17–20 |
| Hover-Effekte ohne Touch-Absicherung | 69 | 0 |
| Übergänge und Animationen über 300 ms | 27 | 8: Karteikarte 400 ms, Bilanzblöcke 600 ms, 6 Einblendungen auf der Landingpage |
| Tippziele unter 44 px | 2 (Landing) | 1 (Landing) |

Die verbliebenen 26 Kontrasttreffer des statischen Prüfers sind Fehlalarme: Er liest die Tab-Leiste vor hellem Seitengrund, sieht aber deren eigenen grünen Hintergrund nicht. Gerendert (axe, Pixelprüfung) bestehen alle Stellen.

## Umgesetzt

| ID | Befund | Umsetzung | Commit |
| --- | --- | --- | --- |
| F1 | Navigation auf Lernfeldseiten am Desktop kaum lesbar | App-Hülle (Kopf, Tab-Leiste) auf allen Seiten grün, aktiver Punkt gold | `cf4ddbb` |
| F2 | 28 Kontraststellen unter AA | Creme-Text auf Grün ≥ 62 % Deckkraft, Werte in Blöcken ohne Transparenz | `cf4ddbb` |
| F3 | Funktionale Schrift 9,5–10,5 px | mindestens 11 px (39 Stellen) | `cf4ddbb` |
| F4 | Leere Fläche auf Heute (Handy) | Mindesthöhe der Ankunftszone entfernt, erster Schritt direkt unter dem Kopf | `318c001` |
| F5 | Helle Tab-Leiste auf Lernfeldseiten | mit F1 erledigt | `cf4ddbb` |
| F7 | Drei Augenbrauen-Stile | ein Stil (Mono 11 px, Versalien, .12em); Ursache: Beitext-Regel überschrieb `.schirm-augenbraue` | `318c001` |
| F9 | 37 Schriftgrößen | Skala 11–19 / 22–30 px, 165 Stellen | `318c001` |
| F10 | Farben fehlen in DESIGN.md | DESIGN.md und `.impeccable/design.json` ergänzt; Statusfarben auf Grün auf je einen Ton | `318c001` |
| F11 | Fokusrahmen um programmatisch fokussierte Überschrift | kein Rahmen bei `tabindex="-1"` (nicht in der Tab-Reihenfolge) | `318c001` |
| F12 | Landing zeigt 75 statt 76 Kapitel | neu gebaut | `cf4ddbb` |
| F13 | Doppelte Linien unter Lernfeldern | nur Goldanteil des Fortschritts | `318c001` |
| F14 | Pulsierender Punkt, Icon-Kacheln | statisch, Marke neben der Überschrift | `318c001` |
| A1 | Federeffekte, scale(0) | 200 ms Ausklingen, Start bei scale(.6) | `670a520` |
| A2 | Einblenden 600–700 ms | 300 ms, 8 px (Landingpage unverändert) | `670a520` |
| A3 | Karteikarte 650 ms | 400 ms, Ein-Aus-Kurve | `670a520` |
| A4 | Kopfleiste 400 ms | 200 ms | `670a520` |
| A5 | Breiten- und Höhenanimationen | Lesefortschritt ohne Übergang, Balken 300 ms, Aufklapper 250 ms | `670a520` |
| – | Weitere Einblendungen (Trainerkarte, Grafikzeilen, Wochenbalken) | 240–300 ms statt 380–450 ms | siehe Übergabe |
| A6 | Hover ohne Touch-Absicherung | alle in `@media (hover:hover) and (pointer:fine)` | `670a520` |
| F8 | Kopf der 27 Lernfeldseiten: Kursiv-Überschrift, Augenbrauen-Chip, Versalien | Variante „Stimme“: Pfad „Lernen › Lernfeld N“ (Tippziel 44 × 44 px), aufrechte Überschrift mit Goldstrich unter dem Schlüsselwort, offizieller Lernfeldtitel als eigene Zeile | `67f4706`, Tippziel siehe Übergabe |

Bewusste Ausnahmen: Karteikarte 400 ms (Drehung ist eine Bewegung auf dem Schirm), wachsende Bilanzblöcke 600 ms (erklärende Grafik, selten), Einblendungen auf der Landingpage (Werbefläche, einmal pro Besuch) und Balken mit Beschriftung im Inneren (Breite statt `transform`, sonst verzerrt die Schrift).

## Entschieden nach der Umsetzung (Lukes, 04.12.2026)

- **F8:** „Stimme“ an den echten Seiten bestätigt; Prototyp `prototyp/lernfeld-kopf/` (`bc7b738`) entfernt.
- **Landingpage:** wird aktuell nicht gebraucht, ihr Kopf bleibt unverändert.
- **Prüfungstermin:** Orientierungstermin in `landing.config.json` auf den nächsten Termin von Teil 1 gesetzt (KfB, Informationstechnisches Büromanagement, PC-Prüfung am 25. oder 26.02.2027, bundeseinheitlich). Der Countdown auf „Heute“ nutzt weiterhin nur den persönlichen Termin unter „Ich“; die Landingpage zählt bis zum neuen Termin und benennt jetzt die richtige Prüfung.

## Nacharbeit nach dem ChatGPT-Review `c9f48f4`

| ID | Befund | Umsetzung | Gegenprobe |
| --- | --- | --- | --- |
| DO01 | Eigener Termin pauschal „Abschlussprüfung Teil 1“ | Eigener Termin heißt „Deine Prüfung“; den Namen der Orientierung trägt er nur genau an deren Tag. „Ich“ nennt die Orientierung mit Namen | `funktionstest.py`: Termin in 40 Tagen → „Deine Prüfung · noch 40 Tage“, Termin am 25.02.2027 → „Abschlussprüfung Teil 1“, Industriekaufleute mit demselben Datum → „Deine Prüfung“ |
| DO02 | Kontrasttest sah am Desktop keine Fläche (1,00:1) | Schrift unsichtbar, Textfläche fotografiert, Median als Hintergrund; 390 und 1440 px, LF1 und LF4 K1, alle Tabs, Hülle grün | Desktop LF1 jetzt 6,54:1 (inaktiv), 5,91:1 (aktiv); alte Schrift `#5C6158` ergibt 2,25:1 und lässt den Test scheitern |
| DO03 | LF6 zeigte „Buchführung“ als amtlichen Titel | Feld `titel_offiziell` in `buchfuehrung.lernfeld.json`, Kopf nutzt es | Buildprüfung: alle 13 KfB-Köpfe gleich `landing.config.json`, LF6 = „Werteströme erfassen und beurteilen“ |
| DO04 | Reduzierte Bewegung ohne Pseudoelemente und Verzögerungen | Regel gilt für `*`, `::before`, `::after`, setzt Verzögerungen auf 0 (App und Landing) | Mit `reduce`: `.buch li::before` und `.haken::after` 0,01 ms, Inventurgrafik alle 7 Zeilen sichtbar, Verzögerung 0 s |
| DO05 | „Kurz geprüft“, „Zusammenfassung“, „Nächstes Kapitel“ in Sans | Überzeilen-Stil (Mono 11 px, .12em), dazu Kastenkennungen, „Lernziele“, „Inhalt“, Kapitelnummer, Fragetyp, Lösung; Rollen in DESIGN.md | Gemessen auf LF4 K1 bei 390 und 1440 px: alle Mono 11 px, 1,32 px Laufweite |
| DO06 | App überschrieb Statusfarben | Grüner Bereich nutzt `--warn-auf-gruen` und `--gut-auf-gruen` | `app.html#community`: `#E8A594` und `#7FC4A0`; axe auf 15 Ansichten ohne Verstoß |

Kontrast über alle 161 Kapitel (axe `color-contrast`, 390 px, Einblendungen aufgedeckt): `main` 368 Treffer in 68 Ansichten, Branch 133 in 49, davon keiner neu. Die übrigen gehören zu IT12 aus ChatGPTs Intensivtest.

Bewusst nicht vereinheitlicht: rund 40 funktionale Versalien-Beschriftungen in Grafiken, Tabellenköpfen, Formularen, Schaltern und der Probeklausur (in DESIGN.md als eigene Rolle benannt).

## Verworfen

- **F15** „Gemeinsam lernen“ ohne Inhalt: Der Abschnitt hat Text und Link, er lag nur unterhalb des ersten Bildschirms.

## Offen, braucht Lukes

- **F6** Logo auf dunklem Grund: `doku/marke` erlaubt das Logo nur auf hellen Flächen, daher der Kasten. Eine Variante für dunklen Grund wäre eine Markenentscheidung.

## Hinweise für die nächste Runde

- 600 Treffer „enge Innenabstände“ betreffen vor allem die aufklappbaren Detailblöcke im erweiterten Modus (Kinder direkt an der oberen Linie). Nicht Teil dieses Auftrags, nicht geändert.
- 26 Treffer „Überzeile über Überschrift“ sind die Trainer-Überzeile „Karteikarten“ auf den Kapitelseiten; bewusst so gelassen.
- 30 Treffer „Glow“ sind dunkle Ringe in Grundfarbe zum Absetzen von Elementen, kein farbiger Leuchteffekt.

## Prüfungen

Tests am Endstand des Branches: siehe Übergabe in `doku/community/uebergabe.md`.

Vorher/Nachher-Bilder: [`belege-2026-12-04-design/`](belege-2026-12-04-design/) (vorher `main` @ `512b525`, nachher `4a4d649`).
