# AzubiPass Social · Intensivtest vom 04.12.2026

**Empfehlung an Lukes: vorerst nicht mergen.** Eine laufende Probeklausur kann in einem zweiten Tab bereits gespeicherte Antworten verlieren. Außerdem kann nach dem Einspielen einer Sicherung ein Termin im falschen Beruf landen. Beide Fälle sind mit lokalen Testprofilen reproduziert. Bis zur Korrektur eine Klausur nur in einem Tab bearbeiten und nach Import oder Reset neu laden und die Berufsauswahl kontrollieren.

| Prüfstand | Ergebnis |
| --- | --- |
| Arbeitsbranch | `design-optimierung-2026-12-04` |
| Getestete Anwendung | [4a4d649](https://github.com/EinsSkill/AzubiPass-Social/commit/4a4d649) · 76 Kapitel Büromanagement (KfB), 85 Kapitel Industriekaufleute (IK) |
| Vorheriger Dokumentationsstand | [c9f48f4](https://github.com/EinsSkill/AzubiPass-Social/commit/c9f48f4) · [sechs offene Designbefunde](2026-12-04-design-optimierung-4a4d649.md) |
| Neue Befunde | **18** · 5 hoch, 10 mittel, 3 niedrig. Die sechs älteren Punkte werden separat geführt. |
| Belege | [161 Kapitel](belege-intensivtest-4a4d649/kapitel.csv) · [155 Grafiken](belege-intensivtest-4a4d649/grafiken.csv) · [147 axe-Treffer](belege-intensivtest-4a4d649/axe.csv) · [Screenshots und Messdaten](belege-intensivtest-4a4d649/) |

Die Kennungen zählen Probleme nach Ursache und Wirkung. Beispielsweise sind die 486 falschen Beschriftungen im Selbsttest ein gemeinsamer Befund. „Hoch“ betrifft verlorene oder falsch zugeordnete Daten und praktisch unbenutzbare Kernfunktionen. „Mittel“ betrifft falsche Ergebnisse, irreführende Zustände oder Bedienbarrieren. „Niedrig“ betrifft begrenzte Anzeigeprobleme. Die Einstufung von axe ist davon unabhängig.

## 1 · Zuerst beheben

### IT01 · Hoch · Ein zweiter Tab überschreibt Klausurantworten

**Ablauf.** Unter Üben eine 90-Minuten-Probeklausur für das gesamte Lernfeld Buchführung starten. Eine Aufgabe mit Zahleneingabe öffnen. Dieselbe laufende Klausur in Tab B öffnen. In A „1234,56“ eingeben, dann in B nur „Später ansehen“ betätigen. A neu laden.

**Beobachtung.** In zwei Durchläufen verschwand der Wert. Im zweiten Lauf sank die Zahl der Aufgabenschlüssel mit Antworten von zwei auf einen. Die Markierung aus B blieb. Im umgekehrten Versuch löschte „Weiter“ in B die Markierung aus A. [Aufgabe 8 vor dem Überschreiben](belege-intensivtest-4a4d649/beleg-antwort.png) · [dieselbe Aufgabe nach dem Neuladen](belege-intensivtest-4a4d649/beleg-verloren.png)

**Stelle und Änderung.** `quellen/aufgaben.js:514–554,923–926,1800 ff.` schreibt jeweils den gesamten lokalen Klausurbogen. Den Stand vor jedem Schreiben anhand von Klausur-ID und Revision vergleichen. Als einfache erste Lösung einen zweiten Bearbeiter auf Lesen begrenzen und eine bewusste Übernahme anbieten.

**Nachtest.** Zwei Tabs bearbeiten unterschiedliche Felder, wechseln die Aufgabe und laden anschließend neu. Beide Eingaben müssen erhalten bleiben oder ein Konflikt muss vor dem Überschreiben sichtbar werden. Auch gleichzeitiges Ändern desselben Felds prüfen.

### IT02 · Hoch · Ein alter Tab stellt eine zurückgesetzte Klausur wieder her

**Ablauf.** Eine Klausur in A offen lassen. In B unter Ich „Alles zurücksetzen“ bestätigen. Nach dem Reset in A „Weiter“ wählen und in B Üben öffnen.

**Beobachtung.** Der separate Klausurspeicher war nach dem Reset zunächst leer. Der nächste Klick in A schrieb die alte Klausur einschließlich Markierung zurück. B bot wieder „Laufende Probeklausur“ an.

**Stelle und Änderung.** `quellen/app.js:1795–1811`, `quellen/kern.js:742–746,812 ff.`, `quellen/aufgaben.js:545–554`. Beim Reset laufende Instanzen über eine neue Generation des Lernstands ungültig machen. In alten Tabs Timer beenden, Eingaben sperren und den Reset erklären.

**Nachtest.** In A nach dem Reset in B jeweils tippen, blättern, markieren und „Später weiter“ wählen. Kein Weg darf den alten Bogen erneut speichern. Für beide Berufe wiederholen.

### IT03 · Hoch · Fehlgeschlagene Speicherung bleibt unbemerkt

**Ablauf.** Im Testprofil einen vollen Speicher simulieren. Kleine Probeeinträge gelingen, das Schreiben des Lernstands und der laufenden Klausur wirft `QuotaExceededError`. Unter Ich den 01.04.2027 speichern. Danach eine Probeklausur starten, „Später weiter“ wählen und neu laden.

**Beobachtung.** Die App meldete „Termin gespeichert“, doch nach dem Neuladen war das Feld leer. Für die Klausur gab es keinen gespeicherten Bogen. „Später weiter“ führte ohne Warnung zur Auswahl. Der Fehler wurde gezielt simuliert. Über seine Häufigkeit auf echten Geräten lässt sich daraus nichts ableiten.

**Stelle und Änderung.** `quellen/app.js:1658–1666,1701–1715` prüft einen kleinen Testwert. `quellen/kern.js:687–716,751 ff.` kennt das eigentliche Schreibergebnis. `quellen/aufgaben.js:545–549,1777–1783` verschluckt den Fehler. Den Erfolg erst nach dem tatsächlichen Schreiben melden. Bei Fehlern den Bogen offen halten, erneut speichern lassen und die Konsequenz eines Seitenwechsels nennen.

**Nachtest.** Beim ersten Speichern und mitten in einer Klausur einen Schreibfehler auslösen. Nach Freigabe von Speicher muss erneutes Sichern samt Neuladen funktionieren.

### IT04 · Hoch · Nach Import oder Reset arbeiten Anzeige und Speicher mit verschiedenen Berufen

**Ablauf.** IK auswählen, den 01.09.2027 speichern und „Fortschritt sichern“. Die Sicherung in ein frisches KfB-Profil einspielen. Ohne Neuladen den angezeigten Termin auf den 11.03.2027 ändern.

**Beobachtung.** Intern war IK aktiv, die Auswahl zeigte Büromanagement, das Feld den IK-Termin. Der Schreibvorgang änderte KfB auf den 11.03., IK behielt den 01.09. Die Erfolgsmeldung rechnete weiter mit dem Septembertermin. Nach Neuladen war IK sichtbar. Beim Reset aus IK trat die Gegenrichtung auf. Intern war KfB aktiv, Ich und Lernen zeigten bis zum Neuladen IK.

**Stelle und Änderung.** `quellen/app.js:53–70,1488,1707,1781–1811,1987–1993`, `quellen/kern.js:429–434,571`. Nach jeder vollständigen Übernahme zuerst den aktiven Beruf und die abhängigen Filter neu bestimmen, dann alle betroffenen Ansichten aufbauen. Lese- und Schreibzugriff auf den Termin müssen denselben Beruf verwenden.

**Nachtest.** In beide Richtungen importieren, direkt danach Termin ändern, Lernen und Suche aufrufen. Die jeweils andere Ausbildung muss unverändert bleiben. Ohne und mit Neuladen vergleichen.

### IT05 · Hoch · Im Vokabeltrainer ist die eigene Antwort kaum zu sehen

**Ablauf.** Üben → Englisch-Vokabeltrainer → Modus „Eingabe“. Sitzung starten und „Meine Testantwort 1234“ eingeben.

**Beobachtung.** Im [gefüllten Feld](belege-intensivtest-4a4d649/eingabe.png) wirkt die Eingabe leer. Der Browser berechnet 16 px Text in #F5F5F0 über einer fast transparenten Fläche auf #FAF6E7. axe misst **1,01:1**. Der Auswahlbildschirm allein zeigt diesen Fehler nicht.

**Stelle und Änderung.** `quellen/azubipass.css:931,986–990,1361–1385`. Die helle Trainerkarte erbt für das Feld die Textfarbe der grünen App. Für Eingabe, Cursor, Markierung und deaktivierten Zustand passende feste Farben auf der hellen Karte verwenden.

**Nachtest.** Vor und nach dem Prüfen auf 320, 390 und 1440 px Text eingeben, markieren und korrigieren. Für aktive Eingaben mindestens 4,5:1 prüfen. Den gefüllten Zustand in den automatischen Scan aufnehmen.

## 2 · Weitere Funktions- und Bedienfehler

### IT06 · Mittel · Suchergebnisse bleiben beim Berufswechsel stehen

**Ablauf und Beleg.** In KfB „LF1“ suchen, über Lernen zu IK wechseln und die Suche wieder öffnen. Die [alten 465 Treffer](belege-intensivtest-4a4d649/suche_alt.png) verlinkten weiterhin auf `lf1.html`. Ein einziges angehängtes Leerzeichen ergab [693 Treffer für IK](belege-intensivtest-4a4d649/suche_neu.png) mit Links auf `ik2024-lf01.html`. Das Leerzeichen wird bei der Suche entfernt.

**Änderung und Nachtest.** `quellen/app.js:64–70,1241–1243,1319–1344`. Bei Berufswechsel mit dem unveränderten Suchtext neu filtern. Hin und zurück wechseln, Browser-Zurück und erneutes Öffnen prüfen und den Beruf des ersten tatsächlichen Links kontrollieren.

### IT07 · Mittel · Ein vorübergehend fehlender Suchindex bleibt als leeres Ergebnis gespeichert

**Ablauf und Beleg.** Beim ersten Suchlauf nur das Laden von `mittel/suche.json` abbrechen, dann die Verbindung wiederherstellen. „LF1“ ergab „Nichts gefunden“. Erst ein Neuladen lieferte 465 Treffer. Einzelne Begriffe aus dem separat verfügbaren Glossar können den Teilausfall verdecken.

**Änderung und Nachtest.** `quellen/app.js:1322–1325,1401–1405`. Ladefehler und erfolgreichen leeren Index getrennt halten. Teilresultate kennzeichnen, erneutes Laden anbieten und bei neuer Eingabe erneut versuchen. Nach einmaligem Ausfall muss dieselbe Abfrage ohne Seitenreload vollständig gelingen.

### IT08 · Mittel · Englisch wird als richtige deutsche Übersetzung gewertet

**Ablauf und Beleg.** Englisch → Deutsch im Eingabemodus. „quotation“ mit „quote“, „VAT“ mit „value added tax“ und „brief“ mit „briefly“ beantworten. Alle drei Eingaben erhielten „Richtig“. [Beispiel „quotation“](belege-intensivtest-4a4d649/quote.png)

**Änderung und Nachtest.** `quellen/app.js:1020–1046,1052 ff.`, `quellen/vokabeln.json`. Alternativen je Zielsprache pflegen. Bei Englisch → Deutsch nur deutsche Antworten akzeptieren und anzeigen. Umgekehrt zulässige englische Varianten erhalten. Zusätzlich die mehrfach vorkommenden Wörter „brand“, „competitor“, „supplier“, „trainee“ und „promotion“ im jeweiligen Block fachlich prüfen. Unterschiedliche Übersetzungen können kontextabhängig berechtigt sein.

### IT09 · Mittel · Eine falsche Vokabelantwort kann per Enter als gewusst gespeichert werden

**Ablauf und Beleg.** „XXX“ eingeben. Enter im Feld löste keine Prüfung aus. Nach Klick auf „Antwort prüfen“ sprang der Fokus trotz Fehlermeldung auf „Wusste ich“. Enter speicherte Fach 2, null Fehler und die nächste Wiederholung am Folgetag. Die versprochene Wiederholung am Sitzungsende hängt von der anschließenden Selbsteinstufung ab.

**Änderung und Nachtest.** `quellen/app.js:989–1009,1033–1049`. Im Eingabemodus Enter zum Prüfen verwenden, bei einem Fehler „Nochmal“ fokussieren und eine bewusste abweichende Selbsteinstufung klar benennen. Mit der Tastatur prüfen, dass ein Fehler regulär wiederholt und im Fehlerfilter erfasst wird.

### IT10 · Mittel · Korrigierte Selbsttests zeigen weiter „als Lücke gemerkt“

**Ablauf und Beleg.** „Weiß ich nicht“ wählen, danach eine eigene Antwort tippen und vergleichen. Der gespeicherte Zustand wechselte, die [Beschriftung der Musterlösung](belege-intensivtest-4a4d649/luecke.png) blieb falsch. Der Ablauf reproduzierte sich bei **486 von 486 Selbsttestfragen**. Bei LF1 K1 stimmte die Beschriftung nach dem Neuladen wieder.

**Änderung und Nachtest.** `quellen/azubipass.js:786–825`. Text, CSS-Klasse, Zähler und gespeicherten Zustand gemeinsam aus dem aktuellen Ergebnis ableiten. Lücke → eigene Antwort → Vergleich → Lücke prüfen, auch nach Reload und unter Schwachstellen.

### IT11 · Mittel · „Ich“ widerspricht der Terminbestätigung

**Ablauf und Beleg.** Ohne Termin den 25.02.2027 speichern. [Im selben Abschnitt](belege-intensivtest-4a4d649/kfbtermin.png) stehen „OFFEN“, der Hinweis auf den fehlenden Termin und die Bestätigung mit 83 Tagen. Nach Verlassen, Wiederöffnen und Entfernen steht „NOCH 83 TAGE“ neben „Persönlicher Countdown deaktiviert“.

**Änderung und Nachtest.** `quellen/app.js:1557–1560,1671–1723`. Beim Speichern und Entfernen Status, Orientierung und Rückmeldung zusammen aktualisieren. Direkt nach jedem Klick mit Heute vergleichen. Die AP1-Bezeichnung aus DO01 ist ein separates Problem.

### IT12 · Mittel · Kontrastprobleme in Zusammenfassungen und Grafiken

**Ablauf und Beleg.** Im wiederholten Scan bei 390 px meldete axe **133 Kontraststellen in 49 Ansichten**. Davon entfielen 68 auf 3,84:1 und 50 auf 3,02:1 oder 3,07:1. Besonders auffällig sind der Begriff in der Grafikregel von LF2 K5 mit 1,29:1 und der Standhinweis in LF9 K5 mit 2,50:1. Weitere Beispiele sind Paragraphen in LF1 K1, Bilanzwerte in Buchführung K2, Achsen und Zeitangaben. [Alle Selektoren und Messwerte](belege-intensivtest-4a4d649/axe.csv)

**Änderung und Nachtest.** `quellen/azubipass.css:297–316,364–365,415,439–441,467–473,740–748,875`. Auf dunklen Grafikflächen eigene Textfarben setzen, zusätzliche Transparenz bei kleinen Beschriftungen entfernen, aktive und inaktive Zustände prüfen. Die Farbkombinationen an den betroffenen Elementen erneut messen. Das separate Vokabeleingabefeld IT05 ist in den 133 Stellen nicht enthalten.

### IT13 · Mittel · Seitlich scrollende Grafiken sind nicht verlässlich per Tastatur erreichbar

**Ablauf und Beleg.** axe meldete neun Bereiche in acht Ansichten. Sieben sind Grafikflächen für Lagerkurve, Liquidität oder Gewinnschwelle. In LF4 K1 stehen beispielsweise 520 px Grafikbreite nur 354 px sichtbarer Breite gegenüber. Die Hülle hat keinen expliziten Tab-Halt. Zwei zusätzliche Tabellenmeldungen in IK LF6 K03 und IK LF12 K05 betreffen jeweils nur 351 gegenüber 350 px. Diese beiden Grenzfälle belegen keinen verlorenen Inhalt.

**Änderung und Nachtest.** `quellen/kern.js:1064–1076`, `quellen/azubipass.js:1676,1819,2110`, `quellen/azubipass.css:1126 ff.`. Die bestehende Prüfung für Tabellen auf tatsächlich scrollende Grafiken erweitern, Bereiche benennen und nach Größenänderungen neu bewerten. Bei 320 und 390 px mit Tab und Pfeiltasten bis zum rechten Rand navigieren. Bei ausreichender Breite unnötige Tab-Halte vermeiden.

### IT14 · Mittel · Interaktive Balkenpläne sind als Bild ausgezeichnet und verlieren den Fokus

**Ablauf und Beleg.** In LF12 K1 den ersten Vorgang mit der Tastatur auswählen und Enter drücken. Der Vorgang wurde aktiv, der Tastaturfokus landete auf `BODY`. Die Grafik enthält Schaltflächen innerhalb von `role="img"`. axe meldete diese Struktur in allen fünf Balkenplänen, auch KfB LF13 K2 und IK LF2 K02, LF9 K07, LF13 K03.

**Änderung und Nachtest.** `quellen/azubipass.js:2323–2334,2384–2389`. Interaktive Gruppe benennen, Auswahlzustand zugänglich machen und den Fokus beim Neuzeichnen am gewählten Vorgang erhalten. Alle fünf Pläne per Tastatur bedienen und anschließend mit einem Screenreader prüfen.

### IT15 · Mittel · Der Balkenplan verschluckt die zweite Ziffer einer Verzögerung

**Ablauf und Beleg.** LF12 K1, ersten Vorgang wählen, Feldinhalt markieren und „12“ mit 100 ms Abstand tippen. Im Feld blieb „1“, der Fokus lag auf dem Dokument. Durch Einfügen von „45“ wurde trotz maximal 30 eine ungültige Zahl in die Berechnung übernommen. Der Plan zeigte ein Projektende nach 107 Tagen.

**Änderung und Nachtest.** `quellen/azubipass.js:2357–2372`. Während der Eingabe das bestehende Feld erhalten. Das erneute Fokussieren des bereits entfernten Elements ist wirkungslos. Nur gültige Werte übernehmen. 0, 1, 12, 30, 31, leeres Feld, Einfügen und Rücktaste testen. Unzulässige Werte dürfen die Berechnung nicht verändern.

## 3 · Kleinere, reproduzierbare Unstimmigkeiten

### IT16 · Niedrig · Die Suche zeigt nur die ersten 60 Ergebnisse ohne Hinweis

**Beleg.** „der“ ergab 1.395 Treffer, „LF1“ 465. Bei „LF1“ waren 60 Listeneinträge sichtbar. Es gab keinen Zugang zum Rest der Liste und keinen Hinweis auf die Begrenzung.

**Änderung und Nachtest.** `quellen/app.js:1349–1392`. „60 von 465“ anzeigen und weitere Treffer nachladen oder zum Verfeinern auffordern. Unterhalb, genau an und oberhalb der Grenze prüfen.

### IT17 · Niedrig · „Meine Fehler“ bleibt nach einer Sitzung auf null

**Beleg.** Mit leerem Profil eine Vokabel über „Nochmal“ zurücklegen, die Wiederholung abschließen und „Neue Sitzung wählen“ drücken. Die Auswahl zeigte [„Meine Fehler (0)“](belege-intensivtest-4a4d649/fehlerzahl.png), daneben stand „1 mit Fehlern“. Das Training der vermeintlich leeren Auswahl ließ sich starten.

**Änderung und Nachtest.** `quellen/app.js:933–940,966–976,1012–1017`. Beim Wiederöffnen die Anzahl im Auswahlfeld aus demselben Bestand berechnen wie die Zusammenfassung. Frisches Profil und bereits vorhandene Fehler testen.

### IT18 · Niedrig · Der Landingpage-Zähler ist in der ersten Stunde des Prüfungstags einen Tag zu hoch

**Beleg.** In der simulierten Zeitzone Europe/Berlin am 25.02.2027 um 00:30 Uhr zeigte die Landingpage noch 1 Tag. Der Termin ist bereits erreicht. Die Datumszeichenfolge wird als UTC-Mitternacht interpretiert, anschließend wird die verbleibende Dauer nach oben gerundet.

**Änderung und Nachtest.** `quellen/landing.js:325–335`. Lokale Kalendertage vergleichen. Am Vortag um 23:59 Uhr muss 1, am Prüfungstag um 00:00, 00:30 und 01:00 Uhr jeweils 0 erscheinen. Der persönliche Countdown auf Heute ist davon getrennt.

## 4 · Was geprüft wurde und was funktioniert hat

| Bereich | Ausführung und Ergebnis |
| --- | --- |
| Stand und Build | 75 Einträge des Offline-Vorrats einschließlich Startpfad per SHA-256 geprüft. Separater App-Build mit den Quellen von 4a4d649. Aufgaben, Inhalt und Suche waren nach Entfernen des Zeitstempels identisch. |
| Vorhandene Funktionstests | **269/269 bestanden** im vollständigen Abschlusslauf. Enthalten sind Navigation, Lernstand, Altbestände, Sicherung, Termin, Offline, Probeklausur, Fehlersituationen und Build. Zwei frühe Durchläufe mit unvollständiger lokaler Build-Umgebung wurden nach Ergänzung der Projektdateien ersetzt. |
| Industriekaufleute | **9.219 Prüfungen, 0 Fehler**, darunter 285 Industrie-Aufgaben. Das sind überwiegend Inhalts- und Strukturprüfungen. |
| Lernkern und erweiterter Modus | 52 bzw. 110 OK-Ausgaben im jeweiligen Lauf. Unter anderem Rückwärtsnavigation, Tastatur, Detailzustände, kaputte Sicherungen, Service-Worker-Installation, Updates und 2.500 synchronisierte Detailziele. Für 1.204 Antworten bestand der Test auf verratene Lösungen im Suchindex. |
| Historische Kennungen | Der Test übersprang lokal den Git-Vergleich. Separat alle 26 alten Seiten aus `d0cfb8a` abgerufen und dieselbe Reihenfolgeprüfung nachgeholt. 1.664 bestehende Elementkennungen und 462 Optionskennungen blieben in Reihenfolge erhalten, unter Berücksichtigung der im Test vorgesehenen LF7-Korrektur. |
| Ansichten | Alle 161 Kapitel bei 320, 390, 768 und 1440 px, also 644 Kapitelaufrufe. Je Breite 1.526 Detailklicks, 159 Kurztests, 513 Karten vor und zurück gedreht und 161 Lesezeichen gesetzt und wieder entfernt. Kein horizontaler Überlauf der Gesamtseite im geprüften Zustand. Zusätzlich elf App-Ansichten bei 320, 390, 768, 900, 1024 und 1440 px ohne Gesamtseitenüberlauf. |
| Kapitelinteraktionen | 486 Selbsttests mit Lücke, neuer Eingabe und Vergleich, 447 Zuordnungszeilen und 716 sichtbare Begriffs- bzw. Paragraphenschaltflächen. Der falsche Lückentext ist IT10. Für alle 3.263 Suchindexeinträge existierte der zugehörige Kapitelanker. |
| Fachgrafiken | 155 Instanzen aus 19 Typen. 716 ausgelöste Schaltflächenaktionen, 269 Eingabeänderungen, jeweils zweimal zurückgesetzt. Ausgangstexte und Feldwerte kehrten zurück. Die anschließende Tastaturprüfung deckte IT14 und IT15 auf. |
| Üben | KfB 145 und IK 124 Fragen jeweils bis zum Ende durchgespielt. Jeweils eine Option pro Frage bzw. Zuordnungszeile gewählt, Rückmeldung, Verlinkung und Speicherung geprüft. 173 und 340 Karten vollständig bewertet. Die Zahlen blieben nach Neuladen erhalten. Schwachstellenansicht geöffnet. |
| Vokabeln | 205 Einträge im KfB-Profil und 100 davon im IK-Profil durchlaufen. Beide Berufe nutzen gemeinsame Blöcke. Eingabemodus, Karten, Wiederholung, Fehlerauswahl und Bewertung untersucht. Der automatische Vergleich verwendete bei mehrfach vorkommenden englischen Begriffen die erste Übersetzung. Diese fünf Begriffe wurden nicht als weitere Fehler gewertet. |
| Probeklausur | 532 Aufgabenbausteine für 161 Kapitel. Bestandsprüfung, 100 Ziehungen je variablem Baustein laut Testsuite, Rechner, Auswahl, Bewertung, Selbstbewertung, Zurück/Vor, Markierungen, Ablauf der Zeit, Fortsetzung, Abgabe und Varianten. Der Einzeltab-Ablauf bestand. Zusätzliche Tests mit zwei Tabs und fehlgeschlagenem Speichern ergaben IT01–IT03. |
| Offline | Nach erfolgreicher Erstinstallation Internet im Browser abgeschaltet. Start, index.html, letztes Kapitel jedes der 26 Lernfelder, Landingpage, Hinweise, Datenschutzseite, Karten, Klausurauswahl und Community-Offlinehinweis geladen. Die Suche nach „Skonto“ lieferte offline 65 Treffer. |
| Community und Synchronisierung | Fünf lokale Community-Suiten bestanden. Korrekturen 97, Gruppen 47, Moderation 128, Bilder 84 und Lernstandsabgleich 90 OK-Ausgaben. Abgedeckt sind u. a. Gruppenbeitritt, Wochenaufgaben, Meldedialoge, Bildvorschau, Fehler beim Hochladen, Kontowechsel und konkurrierende Änderungen. Zusätzlich bei 320 px Registrierungs- und Anmeldeansichten, Passwortanzeige, Wiederherstellungswege und Pflichtfeldmeldung geöffnet. |
| Landingpage | Alle zwölf Kombinationen aus Ausbildungsjahr und Prüfungsteil durchgeschaltet. Gesamtbestand 13 Lernfelder, davon vier AP1 und neun AP2. Selbsttest aufgedeckt, Lücke markiert und Warnzustand der Bilanz durch Extremwerte ein- und ausgeschaltet. |
| Barrierefreiheit | axe-core 4.10.2, WCAG-Tags 2.0 A/AA, 2.1 A/AA und 2.2 AA. Je Lauf 201 Ansichten bei 390 px, darunter 161 Kapitel, 26 Lernfeldübersichten und 14 weitere Ansichten. Wiederholt mit geladenen Schriften und 700 ms Wartezeit pro Kapitel. Beide Läufe ergaben 58 auffällige Ansichten und 147 betroffene Knoten. Die Aufteilung steht in IT12–IT14. Die gezielte Messung IT05 erfolgte zusätzlich. |

### Aussagekraft und Grenzen

- Lokaler Stand aus GitHub, Chromium 158 über Playwright, getrennte temporäre Testprofile, teilweise emulierte Touch-Bedienung und reduzierte Bewegung. Die Massendurchläufe haben Bedienelemente auch direkt im DOM ausgelöst. Eine erfolgreiche Auslösung garantiert weder freie Sicht noch gute Erreichbarkeit per Finger.
- Für die Community wurden simulierte Serverantworten verwendet. Kein echter Konto- oder Mailversand, keine realen Beiträge, keine produktive Datenbank und kein geräteübergreifender Live-Abgleich. Das deaktivierte Demo-Konto wurde nicht verwendet. Die Offline-Prüfung setzt einen abgeschlossenen ersten Download voraus.
- Nicht abgedeckt sind echte iOS-/Android-Geräte, Safari, Firefox, systemweite Installation, reale Screenreader und eine vollständige fachliche Prüfung aller Lerntexte und Musterlösungen. Die Testfälle zeigen konkrete Fehler und bestandene Abläufe, keine Garantie für alle möglichen Kombinationen.
- Der Build weist weiter auf die bereits dokumentierten offenen Anbieter- und Community-Angaben hin. Das ist kein neuer Funktionsbefund. Es erfolgte keine rechtliche oder sicherheitstechnische Bewertung.

## 5 · Übergabe an Claude und Lukes

1. **Daten schützen.** IT01–IT04 zusammen bearbeiten. Zwei Tabs, abgebrochene Schreibvorgänge und berufsübergreifende Sicherungen als feste Regressionstests aufnehmen.
2. **Lernen und Eingeben.** IT05 und IT08–IT10 zusammen mit IT17 prüfen. Anschließend IT06, IT07 und IT16 unter beiden Berufen durchlaufen.
3. **Darstellung und Bedienung.** IT11–IT15 und IT18 beheben. Die sechs Punkte [DO01–DO06](2026-12-04-design-optimierung-4a4d649.md) bleiben eigenständig offen. Insbesondere die falsche AP1-Beschriftung und der Desktop-Kontrasttest sind mit den neuen Ergebnissen zusammen nachzuprüfen.
4. **Nachprüfung.** Je Kennung Korrekturcommit, Test und Ergebnis festhalten. Die fünf hohen Befunde gezielt erneut reproduzieren, den vollständigen Funktionslauf wiederholen und die neuen axe-Ergebnisse mit der CSV vergleichen. Eine spätere Live-Abnahme braucht freigegebene Testkonten und getrennte Testdaten.

ChatGPT hat ausschließlich Prüfung und Dokumentation übernommen. Claude ist für die Umsetzung vorgesehen. Die Entscheidung über den Merge bleibt bei Lukes.
