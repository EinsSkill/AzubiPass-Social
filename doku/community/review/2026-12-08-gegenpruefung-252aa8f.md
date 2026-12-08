# Gegenprüfung vom 08.12.2026 · Probeklausur und Block 2

**Empfehlung – vor einem Merge GP05 und GP06 korrigieren.** Die ursprünglichen Fälle aus GP01–GP04 sind am gemeinsamen Stand behoben. Bei einer offenen Konfliktauswahl können jedoch neuere Antworten verloren gehen und abgegebene Klausuren wieder bearbeitbar werden. Im Vokabeltrainer gelten einzelne Wortendungen als richtige Übersetzung.

Geprüft wurde der gemeinsame Anwendungsstand `252aa8f` einschließlich `d4a10fe` auf `intensivtest-korrekturen-2026-12-07`. Auftrag aus der [Übergabe](../uebergabe.md) bei `3f59779`. Bezugspunkte sind die [vorige Gegenprüfung](2026-12-07-gegenpruefung-73e992d.md) bei `024df3f` und der [Korrekturbericht](../../audit/2026-12-07-intensivtest-korrekturen.md). Rolle von ChatGPT war die Gegenprüfung. Nur Dokumentation geändert.

## GP05 · Hoch · Veraltete Konfliktauswahl überschreibt neuere Änderungen oder eine Abgabe

**Stelle.** `quellen/aufgaben.js`, insbesondere `wiederaufnehmen()` (662–672), Speicherereignis (735–753) und `ansichtKonflikt()` (2022–2055). Betrifft GP04 sowie IT01/IT03.

**Gemeinsamer Ausgangspunkt für drei getrennt geprüfte Varianten**

1. Zwei Tabs desselben Browserprofils verwenden. In A unter Üben eine Probeklausur über alle Kapitel Buchführung mit 90 Minuten starten. Im ersten verfügbaren Zahlenfeld `111` speichern.
2. In A nur die Schreibzugriffe auf den Klausurschlüssel blockieren, wie im [vorigen Bericht unter GP02](2026-12-07-gegenpruefung-73e992d.md) beschrieben. `222` eingeben, Warnung abwarten, Schreiben wieder erlauben. Noch keinen erneuten Speicherversuch auslösen.
3. In B die laufende Klausur öffnen und dasselbe Feld auf `333` ändern. In A „Hier weiterbearbeiten“ wählen. „Zwei Stände zusammenführen“ zeigt `222` und `333`. Diesen Dialog offen lassen.
4. Eine der folgenden Aktionen in B abschließen. Erst danach in A übernehmen. Es ist kein gleichzeitiges Tippen erforderlich.

| Aktion in B bei offener Auswahl | Aktion in A | Beobachteter Speicherstand |
| --- | --- | --- |
| Aufgabe über den Stern markieren | „Anderer Tab“ wählen und übernehmen | Die gespeicherte Markierung für `buchfuehrung-k1-03` verschwand. Die Liste war anschließend leer. |
| Dasselbe Feld auf `444` ändern | „Anderer Tab“ wählen und übernehmen | Die Auswahl zeigte weiter `333`. Die bestätigte Eingabe `444` wurde mit `333` überschrieben. |
| Bis zur letzten Aufgabe gehen, abgeben und Rückfrage bestätigen | Vorauswahl „Dieser Tab“ übernehmen | Vorher war `abgegeben=true`, `ende=null` und `beendetAm` gesetzt. Danach war `abgegeben=false`, die Endzeit wieder aktiv und der Abschlusszeitpunkt fehlte. A konnte mit `222` bei 89:56 weiterarbeiten. |

**Kontrollfall.** „Alles zurücksetzen“ in B während desselben Dialogs und anschließendes Übernehmen in A ließ den Schlüssel `azubipass:probeklausur:v1` leer. Das Problem betrifft die Fortschreibung derselben Bogen-ID.

**Ursache.** Bei der Auswahl entsteht eine Kopie `k.z`. Der Knopf liest den aktuellen Bogen erneut, prüft aber nur Existenz und ID. Anschließend wird die alte Kopie vollständig geschrieben. Die ID bleibt bei neuen Antworten und bei Abgabe gleich.

**Vorschlag und Abnahme.** Vor dem Schreiben den aktuellen Abschlussstatus und den Stand seit Öffnen der Auswahl prüfen. Bei Abgabe zur Auswertung wechseln und nichts zurückschreiben. Bei Änderungen den Abgleich auf Basis des neuesten Stands wiederholen. Entscheidungen nur für unveränderte Wertepaare weiterverwenden. Bei geänderten Konflikten erneut fragen. Den abschließenden Lese- und Schreibvorgang über die Tabs hinweg koordinieren. Alle drei Varianten und den Reset automatisieren, jeweils nach Neuladen prüfen. Eine Abgabe muss abgeschlossen bleiben, eine neue Markierung erhalten und `444` vor der Entscheidung sichtbar sein.

## GP06 · Mittel · Wortendungen zählen als vollständige Übersetzung

**Stelle.** `quellen/app.js` 1056–1066 und 1078–1085, Richtung Englisch → Deutsch, IT08. Die Prüfung trennt die gesamte deutsche Anzeige an jedem Komma, Semikolon und Schrägstrich. Das zerlegt auch Kurzschreibweisen.

**Reproduktion.** Unter Üben → Vokabeln jeweils den genannten Bereich, Englisch → Deutsch, Eingabe und den gesamten Block wählen. Bis zur angegebenen Karte weitergehen. Antwort eingeben und Enter drücken. Für jede Zeile eine neue Sitzung verwenden.

| Bereich und Karte | Eingabe | Beobachtung |
| --- | --- | --- |
| Woche 1 · Test 1 · trainee | r | „Richtig.“ und Fokus auf „Wusste ich“ |
| Woche 3 · Test 3 · managing director | in | „Richtig.“ und Fokus auf „Wusste ich“ |
| Woche 1 · Test 1 · trainee | Auszubildender | „Noch einmal.“ trotz Anzeige „Auszubildende/r“ |
| Woche 1 · Test 1 · office administration clerk | Bürokauffrau | „Noch einmal.“ trotz Anzeige „Bürokaufmann/-frau“ |

**Folge.** Wer zweimal Enter drückt, kann mit einem einzelnen Buchstaben eine positive Bewertung übernehmen. Die Fehlbewertung tritt innerhalb einer einzigen Karte auf und ist unabhängig von Mehrfachvorkommen in anderen Blöcken.

**Vorschlag und Abnahme.** Vollständige Lösungen je Karte über `alternativen_de` pflegen und die Anzeige getrennt behandeln. Keine beliebigen Fragmente aus Satzzeichen ableiten. Die vier Fälle als Negativ- und Positivtests aufnehmen. „einschließen“ und „beinhalten“ weiterhin einzeln akzeptieren. Auch „beraten / benachrichtigen“ sowie längere Erklärungen mit Komma prüfen.

**Fachliche Empfehlung für die offenen Doppelungen.** Die Blockzuordnung behalten. Bei „promotion“ sind Verkaufsförderung und Beförderung verschiedene Bedeutungen. Den Kontext bei Bedarf schon in der Frage kenntlich machen. Bei „brand“, „competitor“, „supplier“ und „trainee“ passende gleichbedeutende Vollformen je Karte freigeben. Es wurden keine Vokabeldaten geändert.

## Bilanz der beauftragten Fälle

| Fall | Nachtest und Ergebnis |
| --- | --- |
| GP01 | Bestanden. Alte Vorschau bietet Fortsetzung. Abbrechen erhält ID, Endzeit, Antwort und Markierung über Neuladen. Ausdrücklich bestätigter Neustart ersetzt den Bogen. |
| GP02 | Bestanden. Nach abgelehntem Erstschreiben erzeugt „Erneut speichern“ den Eintrag. ID und Endzeit bleiben nach Neuladen erhalten. |
| GP03 | Bestanden. `1234,56` bleibt über Heute → Üben → Fortsetzen erhalten. Auch mit blockiertem Speicher bleibt die Korrektur samt Warnung sichtbar. Browser-Zurück erhält `777`. |
| GP04 | Ursprüngliche Fälle bestanden. Markierung und `1234,56` bleiben gemeinsam erhalten. Beide Entscheidungen zwischen `1234,56` und `999` überstehen Neuladen. Bei späterer Änderung bleibt GP05 offen. |
| IT01 / IT03 | Reguläre Sperre, Rückübernahme, Schreibwarnung, Wiederholung und fehlgeschlagene Terminspeicherung bestanden. Wegen GP05 keine vollständige Freigabe für die Kombination aus Speicherfehler und Tab-Wechsel. |
| IT06 | Bestanden. „LF1“ wechselt ohne neue Eingabe von Büromanagement zu Industriekaufleuten und zurück mit passenden Zielseiten. |
| IT07 | Bestanden. Abgebrochener Indexabruf zeigt Fehler. Wiederholung per Knopf und neue Eingabe stellen die Suche wieder her. |
| IT08 | Teilweise. „quote“ für „quotation“ abgelehnt, für „Angebot“ akzeptiert. „beinhalten“ für „to include“ akzeptiert. GP06 offen. |
| IT09 | Bestanden. Bei falsch erkannter Antwort liegt der Fokus auf „Nochmal“, die Alternative heißt „Doch gewusst“. Zweites Enter zählt den Fehler. |
| IT10 | Bestanden. Wechsel zwischen Lücke und eigener Antwort aktualisiert Klasse und Beschriftung, auch nach Neuladen. |
| IT16 | Bestanden. Bei 320 px für „LF1“ alle Seiten von 60 bis 420, dann 465 von 465 Einträgen erreicht. Seitenbreite blieb 320 px. „LF2“ beginnt erneut bei 60 von 126. Fokus nach Nachladen und kurze Liste geprüft. |
| IT17 | Bestanden. „Meine Fehler (0)“ gesperrt. Nach einem Fehler stimmen Auswahl und Zusammenfassung bei 1 überein. |

## Umfang und Grenzen

Lokal ausgelieferter Build, alle 75 Einträge der Prüfsummenliste aus `docs/sw.js` per SHA-256 abgeglichen. Playwright mit Chromium 158. `intensivtest_korrekturen_test.py` bestand mit **57/57**, einschließlich IT02, IT04 und IT05. `intensivtest_block2_test.py` bestand mit **27/27**. Die zusätzlichen Browserläufe oben ergänzen die 84 Prüfungen. Die neuen Fälle sind als Anleitung dokumentiert und noch nicht in den Repository-Tests enthalten.

Simulierte Schreibfehler und Indexausfälle, Tabs im selben Profil. Keine realen Mobilgeräte, anderen Browser, Livekonten oder zeitgleichen Schreibzugriffe in derselben Millisekunde. Die browserabhängige Schließwarnung wurde nicht separat abgenommen. Keine Wiederholung sämtlicher Projektsuiten oder Altstand-Gegenproben. Block 3 (IT11–IT15, IT18) bleibt separat. Kein Merge.
