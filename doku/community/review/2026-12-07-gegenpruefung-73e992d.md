# Gegenprüfung vom 07.12.2026 · Intensivtest Block 1 und Design

**Empfehlung – Block 1 zur Nacharbeit zurückgeben.** IT02, IT04 und IT05 bestehen die Gegenprüfung. IT01 und IT03 bleiben offen. Vier Abläufe führen zum Verlust einer Klausur oder einzelner Eingaben. GP01 hat Vorrang, weil hier selbst erfolgreich gespeicherte Antworten ohne Rückfrage verschwinden. DO01–DO06 bestehen die geprüften Fälle.

Geprüft wurde `73e992d` auf `intensivtest-korrekturen-2026-12-07` gemäß [Übergabe](../uebergabe.md) bei `485fe3b`. Grundlage waren der Intensivtest `af21c4b`, [Block 1](../../audit/2026-12-07-intensivtest-korrekturen.md) und die im Branch enthaltene [Design-Nacharbeit](../../audit/2026-12-04-design-optimierung.md) aus `e36a34e`. Rolle von ChatGPT war die unabhängige Gegenprüfung. Keine Änderung an der App, kein Merge.

## Reproduktion der vier offenen Fälle

Alle Stellen beziehen sich auf `quellen/aufgaben.js` bei `73e992d`. Für jeden Fall ein frisches Browserprofil verwenden. Zwei Tabs teilen sich denselben Ursprung und Speicher. Unter Üben die Probeklausur öffnen, alle Kapitel in Buchführung auswählen, 90 Minuten wählen und bis „Bereit?“ gehen. Die Reihenfolge der Aufgaben variiert. Für Zahlenwerte bis zum ersten sichtbaren Zahlenfeld weitergehen. Den Schlüssel `azubipass:probeklausur:v1` jeweils vor und nach dem kritischen Schritt vergleichen.

### GP01 · Hoch · IT01 · Eine alte Vorschau ersetzt den laufenden Bogen

1. In A und B jeweils die Vorschau „Bereit?“ erreichen, bevor einer der Tabs startet.
2. In A starten, im Zahlenfeld `1234,56` eintragen und die Speicherung kontrollieren.
3. In B auf dem weiterhin angebotenen Knopf „Probeklausur starten“ klicken.

**Beleg.** In A stand unter der ID `pk-mxdamqec-i4r2` für `buchfuehrung-k5-02` der Wert `1234,56`. Danach enthielt der Schlüssel die ID `pk-mxdamqpu-qn9e` mit `antworten: {}`. A meldete „Diese Probeklausur ist hier beendet“. B begann bei Aufgabe 1 mit 90:00. Unabhängig davon verschwand bei einem zweiten Durchlauf mit K3 und 60 Minuten die gespeicherte Markierung für `buchfuehrung-k3-01`. Keine Speicherstörung, kein zeitgleicher Klick.

**Stelle und Vorschlag.** In `starten()` (1768–1798) wird der vorhandene Bogen für die Aufgabenauswahl gelesen. Der frische Zustand darf ihn beim ersten Schreiben ohne Halterprüfung ersetzen (566–581). Direkt vor dem Start einen inzwischen begonnenen Bogen erkennen und Fortsetzen anbieten. Ersetzen nur nach bewusster Verwerfung. Zusätzlich offene Vorschauen bei Speicheränderungen aktualisieren (636–647). Den Start gegen konkurrierende Schreibvorgänge absichern.

**Abnahmetest.** Beide Vorschauen offen lassen, in A speichern, in B starten. Ohne bestätigtes Verwerfen müssen ID, Endzeit, Eingabe und Markierung auch nach Neuladen erhalten bleiben.

### GP02 · Hoch · IT03 · Erster Schreibfehler macht die Wiederholung wirkungslos

Für GP02–GP04 in A unmittelbar vor dem jeweils genannten Schreibfehler diesen Testcode in der Browserkonsole ausführen. Er simuliert ausschließlich abgewiesene Klausurschreibvorgänge. Lesen und andere Schlüssel bleiben verfügbar.

```js
const write = Storage.prototype.setItem
Storage.prototype.setItem = function (key, value) {
  if (key.startsWith('azubipass:probeklausur')) {
    throw new DOMException('quota', 'QuotaExceededError')
  }
  return write.call(this, key, value)
}
```

Mit `Storage.prototype.setItem = write` im selben Tab das Schreiben wieder ermöglichen.

1. Bereits vor „Probeklausur starten“ den Fehler aktivieren. In nur einem Tab starten.
2. Warnung und fehlenden Speichereintrag kontrollieren. Schreiben wieder ermöglichen.
3. „Erneut speichern“ anklicken.

**Beleg.** Der Schlüssel blieb vor und nach dem Klick leer (`null`). Statt der Klausur erschien die Meldung, sie sei in einem anderen Tab beendet worden. Es gab keinen zweiten Tab. Der bestehende Test in `intensivtest_korrekturen_test.py` (232–247) prüft beim Erstfehler die Warnung. Die erfolgreiche Wiederholung wird mit einem bereits zuvor gespeicherten Bogen geprüft.

**Stelle und Vorschlag.** In `schreibeBogen()` (576–581) gilt der Bogen schon vor dem erfolgreichen Schreiben als gespeichert. Beim nächsten Versuch wertet die Halterprüfung den fehlenden Eintrag als Löschung. Den lokalen Erfolgsstatus erst nach erfolgreichem Schreiben setzen oder im Fehlerfall zurücknehmen. Vor der Wiederholung auf einen inzwischen anderen Bogen prüfen, damit GP01 geschlossen bleibt.

**Abnahmetest.** Erstes Schreiben ablehnen, freigeben, erneut speichern und neu laden. Derselbe Bogen muss mit unveränderter Endzeit erscheinen. Einen echten Reset separat weiterhin respektieren.

### GP03 · Hoch · IT03 · Wechsel über die Tab-Leiste verwirft die Korrektur

1. In A `111` erfolgreich speichern. Fehler aktivieren, den Wert durch `1234,56` ersetzen und die Warnung abwarten.
2. Schreiben wieder ermöglichen. Ohne „Erneut speichern“ in der unteren Navigation Heute → Üben → Klausur fortsetzen wählen.

**Beleg.** Vor dem Wechsel war `1234,56` sichtbar, danach wieder `111` ohne Warnung. Kein Neuladen und kein zweiter Browser-Tab. Der Schutz bei „Später weiter“ greift für diesen Weg nicht.

**Stelle und Vorschlag.** `verlassen()` (2547–2550) räumt die Anzeige auf. Beim Wiedereinstieg wird der gespeicherte Stand übernommen (2489–2503). Den ungesicherten Entwurf beim internen Wechsel behalten oder vor dem Verlassen erneut sichern und bei Fehlschlag eine Entscheidung verlangen.

**Abnahmetest.** Den Weg mit weiterhin blockiertem sowie wieder verfügbarem Speicher prüfen. Die Korrektur muss erhalten oder vor dem Verwerfen ausdrücklich bestätigt werden. Browser-Zurück mitprüfen.

### GP04 · Hoch · IT01/IT03 · Übernahme verdrängt die ungesicherte Antwort

1. Wie in GP03 zuerst `111` speichern, dann `1234,56` unter Schreibfehler eingeben. Schreiben wieder ermöglichen, noch keinen erneuten Versuch anklicken.
2. Erst jetzt in B die laufende Probeklausur öffnen. Dort die Aufgabe markieren.
3. In A „Hier weiterbearbeiten“ wählen und anschließend neu laden.

**Beleg.** A wechselte von der Warnung zur Sperre. B sah `111`. Nach Rückübernahme und nach Neuladen zeigte A die neue Markierung aus B und den alten Wert `111`. Die Korrektur aus A war über die Oberfläche nicht mehr erreichbar. B musste die Antwort selbst nie ändern.

**Stelle und Vorschlag.** Speicherereignis und Übernahme (594–600, 624–648, 1826–1833, 2489–2503) müssen einen lokal abweichenden Entwurf berücksichtigen. Bei identischer Bogen-ID den Entwurf bis zur Klärung separat halten. Änderungen an verschiedenen Feldern erhalten, bei Konflikten beide Werte zur Auswahl zeigen. Nach echtem Reset keinen Bogen wiederherstellen.

**Abnahmetest.** Die Markierung aus B und die Korrektur aus A müssen gemeinsam wiederherstellbar sein. Zusätzlich dasselbe Feld in B ändern und den Konflikt prüfen. IT02 erneut ausführen.

## Ergebnisse der ursprünglichen Fälle

| Fall | Beobachtung im Nachtest | Urteil |
| --- | --- | --- |
| IT01 | Öffnet B erst nach dem Start, sieht B die Antwort. A zeigt die Sperre ohne laufende Uhr. Rückübernahme erhält Eingabe und Markierung auch nach Neuladen. Die absolute Endzeit läuft weiter. | Teilweise, GP01 und GP04 |
| IT02 | Reset in B beendet den Bogen in A. Auch nach pagehide bleibt der Schlüssel leer. B bietet keine Fortsetzung an. | Bestanden |
| IT03 | Fehlgeschlagener Termin wird als Fehler gemeldet und fehlt nach Neuladen. Bei zuvor gespeicherter Klausur blockiert „Später weiter“ den Ausstieg. Direkter Wiederholungsversuch erhält die Eingabe nach Neuladen. | Teilweise, GP02–GP04 |
| IT04 | IK-Sicherung mit 01.09.2027 in Büromanagement importiert. Änderung auf 11.03.2027 landet nur bei Industriekaufleuten. Büromanagement bleibt leer. Beruf nach Neuladen und Anzeige nach Reset geprüft. | Bestanden |
| IT05 | Eingetippter Text vor und nach dem Prüfen bei 320, 390 und 1440 px dunkel auf hell, #1A1D1A auf #FFFDF7. Kein Treffer der geprüften axe-Kontrastregel am Feld. | Bestanden |

## Design-Nacharbeit im gemeinsamen Stand

| Fall | Gegenprobe und Ergebnis |
| --- | --- |
| DO01 | Eigener Termin 23.11.2027 zeigt „Deine Prüfung“. Am Orientierungstag 25.02.2027 steht „Abschlussprüfung Teil 1“, am 26.02. wieder der neutrale Text. Nach Entfernen entfällt der Countdown. |
| DO02 | LF1 und LF4 K1 bei 390 und 1440 px, alle vier Tabs. Minimum 4,98 zu 1. Gegenprobe mit alter Schriftfarbe #5C6158 erkennt 2,25 zu 1. |
| DO03 | Alle 13 offiziellen KfB-Kopftitel stimmen mit landing.config.json überein, einschließlich LF6 „Werteströme erfassen und beurteilen“. |
| DO04 | Bei reduzierter Bewegung zeigen Haken, Buchzeilen und Karte 0,01 ms Dauer und keine Verzögerung. Inventurposten sind sofort sichtbar. |
| DO05 | LF4 K1 zeigt „Kurz geprüft“, „Zusammenfassung“ und „Nächstes Kapitel“ mit IBM Plex Mono, 11 px und 1,32 px Zeichenabstand. |
| DO06 | In der Community-Ansicht sind die Farbvariablen für Erfolg und Warnschrift mit #7FC4A0 und #E8A594 belegt. |

## Testumfang und Grenzen

Lokale Auslieferung der geprüften Dateien, 75 Prüfsummen abgeglichen. Playwright mit Chromium 158, getrennte Testprofile je Szenario, für Tab-Tests gemeinsames Profil. Eigene Browserabläufe zusätzlich zu `intensivtest_korrekturen_test.py` (32 erfolgreich, 0 fehlgeschlagen) und `lernkern_audit_test.py --nur BF` (bestanden). Die vier zusätzlichen Abläufe sind hier als Reproduktionsanleitung dokumentiert und noch keine automatisierten Repository-Tests.

Keine vollständige Wiederholung aller bisherigen Suiten, keine echten Mobilgeräte, anderen Browser, Livekonten oder Serverprüfungen. Speicherfehler simuliert. Gleichzeitige Schreibzugriffe in derselben Millisekunde wurden nicht geprüft. IT06–IT18 bleiben außerhalb dieser Abnahme, einschließlich des eigenen Nachtests für IT11.

**Nächster Schritt.** GP01–GP04 mit Regressionstests bearbeiten und erneut zur Gegenprüfung vorlegen. Block 2 kann getrennt weiterlaufen. Änderungen an gemeinsam genutzten Dateien wie `app.js` abstimmen. Die Merge-Entscheidung bleibt bei Lukes.
