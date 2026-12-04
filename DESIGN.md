---
name: AzubiPass
reference_surface: Heute
direction: Heute-Stil auf die App übertragen
colors:
  home: "#12301F"
  forest: "#1B4332"
  forest_mid: "#2A5A44"
  gold: "#C9A227"
  gold_light: "#E3C558"
  light: "#F5F5F0"
  paper: "#FBFBF8"
  text: "#1A1D1A"
  text_secondary: "#63685F"
  line: "#DDDCD2"
  gold_text: "#7A5F0E"
  gold_matt: "#A88A2C"
  card: "#FAF6E7"
  good: "#2A6B4A"
  warn: "#8C3A2B"
  good_on_green: "#7FC4A0"
  warn_on_green: "#E8A594"
  graphic_step_1: "#3A6E55"
  graphic_step_2: "#4A7D62"
  graphic_gold_dark: "#7A6420"
type_scale:
  text: [11, 12, 13, 14, 15, 16, 17, 19]
  headings: [22, 24, 26, 30]
  display: "clamp()-Titel sowie 42, 48, 56, 76, 118 px für einzelne Zahlen und Kopfzeilen"
fonts:
  content: Source Serif 4
  interface: IBM Plex Sans
  metadata: IBM Plex Mono
---

# 1. Overview

Der bestehende Heute-Bildschirm ist die verbindliche visuelle Referenz. AzubiPass wird nicht neu erfunden. Seine ruhige tiefgrüne Fläche, der großzügige Raum, feine Linien, klare Typografie und sparsame Goldeinsätze werden auf Lernen, Üben und Ich übertragen. Kapitel bleiben lesefreundliche Fachbuchseiten innerhalb derselben grünen App-Hülle.

# 2. Colors

- `#12301F`: App-Grund, Kopf- und Navigationswelt
- `#1B4332`: Aktionen und fachliche dunkle Flächen
- `#2A5A44`: aktive Grünabstufung
- `#C9A227`: aktuelle Position, Fortschritt und primäre Aktion
- `#E3C558`: Fokus und Gold auf tiefem Grün
- `#F5F5F0`: Text auf Grün
- `#FBFBF8`: Lesefläche im hellen Kapitelmodus

Gold ist Orientierung, keine Dekoration. Helle Hauptbereiche mit salbeigrünen Karten gehören ausdrücklich nicht zum System.

Lesefläche der Kapitel (hell):

- `#1A1D1A` Text, `#63685F` Nebentext, `#DDDCD2` Haarlinien
- `#7A5F0E` Gold als Schrift auf Hell (Gold `#C9A227` erreicht dort keine 4,5:1)
- `#A88A2C` mattes Gold für Linien, `#FAF6E7` Merke- und Kartengrund
- `#2A6B4A` richtig, `#8C3A2B` falsch bzw. Warnung

Auf dunklem Grün:

- Creme-Text mindestens mit 62 % Deckkraft (ergibt ≥ 4,5:1 auf `#12301F` und `#1B4332`); Nebentext `rgba(245,245,240,.66)`, Haarlinien `rgba(245,245,240,.17)`
- `#7FC4A0` richtig, `#E8A594` falsch bzw. Warnung – jeweils nur dieser eine Ton
- Fachgrafik-Stufen `#2A5A44`, `#3A6E55`, `#4A7D62` und `#7A6420`; Werte darauf in voller Creme ohne zusätzliche Transparenz
- Texte auf hellen Karten innerhalb dunkler Schirme (Trainer) nutzen feste Werte (`#1A1D1A`, `#6C5208`), weil die Variablen dort auf Creme umgestellt sind

# 3. Typography

- Source Serif 4: Lerninhalte, Seitentitel und inhaltliche Überschriften
- IBM Plex Sans: Navigation, Buttons, Formulare und Hilfstexte
- IBM Plex Mono: Lernfeldkennungen, Termine, Zahlen und kurze Metadaten

Die Rollen des Heute-Bildschirms bleiben erhalten. Keine dekorative neue Schriftmischung.

Schriftgrößen-Skala: Fließ- und Bedientext nur in 11, 12, 13, 14, 15, 16, 17 oder 19 px, Überschriften in 22, 24, 26 oder 30 px, große Titel über `clamp()`. Funktionale Schrift ist nie kleiner als 11 px (SVG-Grafiken rechnen in eigenen Einheiten).

Augenbraue über einem Titel und Abschnittsbeschriftung: IBM Plex Mono, 11 px, Versalien, Laufweite `.12em`. Gold über Schirm- und Kapitelköpfen, gedämpftes Creme für Abschnitte auf Grün. Auf hellen Flächen Gold-Text (`--gold-text`, „Kurz geprüft“) oder Sekundärtext („Nächstes Kapitel“; der Kapiteltitel darunter bleibt Serif). Andere Augenbrauen-Stile gibt es nicht. Dazu zählen auch die Kennungen der Kästen (Achtung, Praxistipp, Karteikarte), „Lernziele“, „Inhalt“, Kapitelnummer, Fragetyp und Lösung. Keine Augenbrauen sind funktionale Beschriftungen in Grafiken, Tabellenköpfen, Formularfeldern, Schaltern und der Probeklausur: Sie bleiben in Plex Sans, Versalien, 11–12 px.

# 4. Elevation

Tiefe entsteht durch offene Flächen, Tonstufen und Haarlinien. Karten werden nur eingesetzt, wenn ein Inhalt tatsächlich eine eigenständige Einheit ist. Keine Glassflächen und fast keine Schatten.

# 5. Components

- Kopf und Vierer-Tab-Leiste entsprechen dem Heute-Bildschirm, auf allen Seiten grün – auch über der hellen Lesefläche der Kapitel und am Desktop, wo die Leiste oben rechts sitzt.
- Listen bestehen aus offenen Zeilen mit Haarlinien.
- Primäraktionen sind gold auf tiefem Grün.
- Kapitel nutzen Lesefläche, Abschnittsfortschritt und grüne Fachgrafik-Inseln.
- `mark` füllt die gesamte Phrase sanft aus.
- Begriffe erhalten eine durchgehende feine Linie; Paragraphen eine kompakte Mono-Kennung.
- Touchziele sind mindestens 44 × 44 px groß.

# 6. Do's and Don'ts

Do: Bestehenden Heute-Stil kopieren, vorhandene Kapitelstruktur bewahren, lange echte Titel testen, Gold sparsam verwenden.

Don't: salbeigrüne Dashboard-Karten, fünften Kapitel-Tab, Glassmorphism, Neon, große Rundungen, halbe Textmarker, gepunktete Begriffsunterstreichungen oder dekorative KI-Optik einführen.
