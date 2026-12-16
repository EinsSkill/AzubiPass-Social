# AzubiPass

> Lernen, üben und sicherer in die Prüfung gehen – als installierbare Lernplattform für Kaufleute für Büromanagement.

AzubiPass bündelt Lernzettel, Kapitel, Karteikarten und interaktive Übungsfragen in einer offlinefähigen Web-App. Das Projekt ist auf verständliches Lernen, eigenständiges Üben und einen praktischen Prüfungssimulator ausgerichtet.

[![Projekt öffnen](https://img.shields.io/badge/GitHub-Projekt_öffnen-173f35?style=for-the-badge&logo=github&logoColor=white)](https://github.com/EinsSkill/AzubiPass)

## Was steckt drin?

- alle 13 Lernfelder des KMK-Rahmenlehrplans
- 75 Kapitel und 96 interaktive Fachgrafiken
- 139 Karteikarten und 138 Übungsfragen
- Probeklausur mit eigenem Aufgabenbestand
- Suche, Offline-Speicher und installierbare App-Struktur
- Inhalte und Darstellung sauber voneinander getrennt

## Projektstatus

**In Arbeit – Pilot Release 0.1**

AzubiPass wird kontinuierlich als persönliches, nichtkommerzielles Open-Source-Lernprojekt weiterentwickelt. Das Repository und die Projektseite dürfen angesehen, geteilt und als Projekt gezeigt werden.

> AzubiPass ist nicht mit der IHK, AkA oder einem Prüfungsausschuss verbunden. Die Inhalte sind nicht amtlich geprüft und ersetzen keine offiziellen Unterlagen.

## Für Interessierte

Der Einstieg in die Projektstruktur:

```
quellen/        Inhalte, Aufgaben und Build-Werkzeuge
docs/           gebaute App und Projektseite
doku/           Bedienung, Formatregeln und Konzeptdokumente
```

Inhalt und Darstellung sind getrennt. Ein neues Kapitel wird als strukturierte Quelldatei ergänzt und anschließend gebaut – HTML wird nicht von Hand gepflegt.

## Lokal bauen

Voraussetzung: Python 3.
Für App-Icons und Browserprüfungen werden außerdem Playwright und Chromium benötigt:

```bash
python -m pip install playwright
python -m playwright install chromium
```

```bash
cd quellen
python schriften.py
python build.py
python build_app.py
python build_landing.py
```

## Lokal prüfen

```bash
python pruefe.py
python funktionstest.py
python lernkern_audit_test.py   # Korrekturen zum Gesamtaudit (A01–A11)
```

Community (AzubiPass Social, braucht Internet und die Demo-Konten – Zugangsdaten
nicht im Repo, siehe `supabase/README.md`):

```bash
COMMUNITY_TEST_PASSWORT=… COMMUNITY_TEST_CODE=DEMO-… python community_test.py
COMMUNITY_TEST_PASSWORT=… COMMUNITY_TEST_CODE=DEMO-… \
  COMMUNITY_TEST_NEU=konto1,…,konto9 python community_zugang_test.py   # neun Konten ohne Profil
COMMUNITY_TEST_PASSWORT=… python community_beitraege_test.py            # Beiträge lesen (C04/C05)
COMMUNITY_TEST_PASSWORT=… AXE_PFAD=…/axe.min.js python community_schreiben_test.py   # Schreiben, Antworten, Sperre (Spec 05)
AXE_PFAD=…/axe.min.js python community_korrekturen_test.py            # G03–G05, simulierte Serverantworten, ohne Zugangsdaten
AXE_PFAD=…/axe.min.js python community_moderation_test.py            # Spec 06 Melden/Moderation, simuliert, ohne Zugangsdaten
```

Für die lokale Ansicht:

```bash
cd docs
python -m http.server 4502
```

Danach öffnet `http://localhost:4502/` direkt das Home-Menü „Heute“.
`app.html` bleibt als bestehender App-Einstieg erhalten; die optionale
Projektvorstellung ist unter `landing.html` erreichbar.

## Edition II (zweite Variante)

Neue Oberfläche mit eigenem Lernstand unter `edition-2/`, neben der bisherigen App.
Quellen in `quellen/edition-ii/`, Ausgabe in `docs/edition-2/`:

```bash
python quellen/edition-ii/build_edition.py
AXE_PFAD=…/axe.min.js python quellen/edition-ii/test_edition.py   # Community simuliert, ohne Zugangsdaten
```

## Rechtliches und Datenschutz

- Lernen und Üben ohne Konto: Der Lernfortschritt bleibt lokal im Browser
- Nur die Community (AzubiPass Social, Beta) braucht ein Konto – Anmeldung per
  Mail, Profil mit Beta-Zugangscode, Mindestalter 16, Internet. Ihre Daten liegen
  bei Supabase (Region Frankfurt); der Lernfortschritt wird nicht hochgeladen
- keine Werbung und kein Verkauf
- kein Tracking
- Lernfortschritt bleibt im Browser des jeweiligen Geräts
- Schriften werden lokal ausgeliefert

Vor einer geschäftsmäßigen oder kommerziellen Veröffentlichung müssten die rechtlichen Angaben angepasst werden.

## Markenlogo

Das freigegebene Logo und das korrigierte Symbol liegen in
[doku/marke/](doku/marke/README.md). Die Builds übernehmen diese Originale in
die Website; `build_app.py` erzeugt daraus Browser-, Apple- und PWA-Icons.

---

Ein Lernprojekt mit echtem Nutzwert – gebaut für die Ausbildung und offen dokumentiert für alle, die sich den Aufbau ansehen möchten.
