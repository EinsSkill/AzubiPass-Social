"""Regressionstests zu ChatGPTs Intensivtest vom 04.12.2026 (IT01–IT05).

Prüft gegen den gebauten Stand in docs/:
  IT01  Zwei Tabs überschreiben keine Klausurantworten mehr.
  IT02  Ein alter Tab holt eine zurückgesetzte Klausur nicht zurück.
  IT03  Fehlgeschlagenes Speichern wird gemeldet (Termin, Klausur).
  IT04  Nach Import und Reset arbeiten Anzeige und Speicher mit demselben Beruf.
  IT05  Die Vokabeleingabe ist auf der hellen Karte lesbar (mind. 4,5:1).
Gegenprüfung 024df3f:
  GP01  Eine alte Vorschau ersetzt keinen laufenden Bogen ohne Rückfrage.
  GP02  Nach einem gescheiterten ersten Speichern klappt „Erneut speichern“.
  GP03  Navigation verwirft keine ungesicherte Korrektur.
  GP04  Übernahme führt ungesicherte Änderungen zusammen, Konflikte zur Wahl.
Gegenprüfung 28567b0:
  GP05  Eine offene Konfliktauswahl überschreibt keine neueren Änderungen und keine Abgabe.

Aufruf:  python3 intensivtest_korrekturen_test.py [--nur IT01,IT03]
"""
import functools
import os
import http.server
import json
import re
import socketserver
import sys
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

# AZUBIPASS_DOCS erlaubt die Gegenprobe gegen einen älteren Bau.
DOCS = Path(os.environ.get("AZUBIPASS_DOCS") or Path(__file__).resolve().parent.parent / "docs")
KLAUSUR = "app.html#ueben/probeklausur?kapitel=buchfuehrung:k3"
KONTO = "azubipass:konto"

ok = fehl = 0


def pruefe(bedingung, text, info=None):
    global ok, fehl
    if bedingung:
        ok += 1
        print(f"  OK    {text}")
    else:
        fehl += 1
        print(f"  FEHL  {text}" + (f"  → {info}" if info is not None else ""))


class Stiller(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def klausur_starten(pg, w):
    if KLAUSUR in pg.url:
        pg.goto("about:blank")
    pg.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
    pg.wait_for_timeout(900)
    pg.locator("#ueben .pk--zonknopf").click()
    pg.wait_for_timeout(400)
    pg.get_by_role("button", name="Probeklausur starten").click()
    pg.wait_for_timeout(700)


TEXTFELD = ("#ueben .pk--bogen input:not([type=checkbox]):not([type=radio]):not([type=range]),"
            " #ueben .pk--bogen textarea")


def zu_textfeld(pg):
    """Blättert bis zur ersten Aufgabe mit freiem Eingabefeld; gibt deren Nummer zurück."""
    for _ in range(25):
        if pg.locator(TEXTFELD).count():
            return pg.locator(".pk--aufgabennr").inner_text()
        weiter = pg.get_by_role("button", name="Weiter ›")
        if not weiter.count():
            return None
        weiter.click()
        pg.wait_for_timeout(300)
    return None


def klausur_mit_textfeld(pg, w):
    """Startet Klausuren, bis eine Ziehung eine Aufgabe mit freiem Feld enthält."""
    for _ in range(6):
        klausur_starten(pg, w)
        nr = zu_textfeld(pg)
        if nr:
            return nr
        pg.evaluate("localStorage.removeItem('azubipass:probeklausur:v1')")
        pg.goto("about:blank")
    return None


def bogen(pg):
    roh = pg.evaluate("localStorage.getItem('azubipass:probeklausur:v1')")
    return json.loads(roh) if roh else None


PK_VOLL = """(() => { const s = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (window.__pkvoll && String(k).startsWith('azubipass:probeklausur'))
      throw new DOMException('quota', 'QuotaExceededError');
    return s.call(this, k, v); }; })();"""


def feldwert(pg):
    return pg.locator(TEXTFELD).first.input_value() if pg.locator(TEXTFELD).count() else None


def aktuelle_aufgabe(pg):
    z = bogen(pg)
    return z["aufgaben"][z["aktuell"]] if z else None


def kontrast(fg, bg):
    def leuchte(c):
        def k(v):
            v /= 255
            return v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4
        return .2126 * k(c[0]) + .7152 * k(c[1]) + .0722 * k(c[2])
    a, b = leuchte(fg), leuchte(bg)
    return (max(a, b) + .05) / (min(a, b) + .05)


def main():
    nur = sys.argv[sys.argv.index("--nur") + 1].split(",") if "--nur" in sys.argv else \
        ["IT01", "IT02", "IT03", "IT04", "IT05", "GP01", "GP02", "GP03", "GP04", "GP05"]
    handler = functools.partial(Stiller, directory=str(DOCS))
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        w = f"http://127.0.0.1:{srv.server_address[1]}"
        with sync_playwright() as p:
            b = p.chromium.launch()

            def kontext():
                return b.new_context(viewport={"width": 1280, "height": 900},
                                     service_workers="block", locale="de-DE")

            # ------------------------------------------------------------ IT01
            if "IT01" in nur:
                print("IT01 · Zwei Tabs, ein Bogen")
                k = kontext()
                a = k.new_page()
                fehler = []
                a.on("pageerror", lambda e: fehler.append(str(e)))
                nr = klausur_mit_textfeld(a, w)
                pruefe(nr is not None, "Klausur läuft, Aufgabe mit Textfeld gefunden", nr)
                a.locator(TEXTFELD).first.fill("111")
                a.wait_for_timeout(200)

                bb = k.new_page()
                bb.on("pageerror", lambda e: fehler.append(str(e)))
                bb.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
                bb.wait_for_timeout(900)
                # B landet im laufenden Bogen und übernimmt ihn bewusst über den Einstieg.
                zu_textfeld(bb)
                pruefe(bb.locator(TEXTFELD).first.input_value() == "111",
                       "B sieht die Eingabe aus A (nichts verloren)", bb.locator(TEXTFELD).first.input_value())
                a.wait_for_timeout(500)
                text_a = a.locator("#ueben").inner_text()
                pruefe("in einem anderen Tab offen" in text_a and a.locator(TEXTFELD).count() == 0,
                       "A zeigt sofort die Sperre statt weiter Felder", text_a[:120])
                pruefe(a.locator("#pk-uhr").count() == 0, "A: Uhr steht in der Sperre")

                bb.locator(TEXTFELD).first.fill("1234,56")
                bb.locator("#pk-merk").click()
                bb.wait_for_timeout(300)
                gespeichert = bogen(bb)
                werte = json.dumps(gespeichert.get("antworten", {})) if gespeichert else ""
                pruefe("1234,56" in werte, "B speichert seine Eingabe", werte[:120])

                # A versucht über alte Knöpfe nichts – es gibt sie nicht mehr. Bewusste Übernahme:
                a.get_by_role("button", name="Hier weiterbearbeiten").click()
                a.wait_for_timeout(500)
                zu_textfeld(a)
                pruefe(a.locator(TEXTFELD).first.input_value() == "1234,56",
                       "A übernimmt den aktuellen Bogen mit Bs Eingabe", a.locator(TEXTFELD).first.input_value())
                bb.wait_for_timeout(500)
                pruefe("in einem anderen Tab offen" in bb.locator("#ueben").inner_text(),
                       "Danach ist B gesperrt")
                a.reload(wait_until="networkidle")
                a.wait_for_timeout(1000)
                zu_textfeld(a)
                pruefe(a.locator(TEXTFELD).first.input_value() == "1234,56",
                       "Nach dem Neuladen ist die Eingabe noch da")
                pruefe(not fehler, "Keine Skriptfehler", fehler[:2])
                k.close()

            # ------------------------------------------------------------ IT02
            if "IT02" in nur:
                print("IT02 · Reset in Tab B, alter Tab A")
                k = kontext()
                a = k.new_page()
                klausur_mit_textfeld(a, w)
                a.locator(TEXTFELD).first.fill("alt")
                a.wait_for_timeout(200)
                bb = k.new_page()
                bb.goto(f"{w}/app.html#ich", wait_until="networkidle")
                bb.wait_for_timeout(600)
                bb.once("dialog", lambda d: d.accept())
                bb.get_by_role("button", name="Alles zurücksetzen").click()
                bb.wait_for_timeout(800)
                a.wait_for_timeout(500)
                pruefe("hier beendet" in a.locator("#ueben").inner_text(),
                       "A zeigt: Klausur wurde anderswo beendet/zurückgesetzt")
                # Jeder Weg in A darf den alten Bogen nicht zurückschreiben.
                a.evaluate("window.dispatchEvent(new Event('pagehide'))")
                a.wait_for_timeout(200)
                pruefe(bogen(a) is None, "Kein Klausurbogen nach dem Reset im Speicher")
                bb.goto(f"{w}/app.html#ueben", wait_until="networkidle")
                bb.wait_for_timeout(700)
                pruefe(bb.get_by_text("Laufende Probeklausur").count() == 0,
                       "B bietet keine laufende Probeklausur mehr an")
                a.get_by_role("button", name="Zur Auswahl").click()
                a.wait_for_timeout(500)
                pruefe(bogen(a) is None and "hier beendet" not in a.locator("#ueben").inner_text(),
                       "A kehrt ohne Bogen zur Auswahl zurück")
                k.close()

            # ------------------------------------------------------------ IT03
            if "IT03" in nur:
                print("IT03 · Voller Speicher")
                voll = """() => { const s = Storage.prototype.setItem;
                    Storage.prototype.setItem = function (k, v) {
                      if (String(v).length > 40) { const e = new Error('voll'); e.name = 'QuotaExceededError'; throw e; }
                      return s.call(this, k, v); }; }"""
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#ich", wait_until="networkidle")
                pg.wait_for_timeout(600)
                pg.evaluate(voll)
                pg.fill("input.terminfeld", "2027-04-01")
                pg.get_by_role("button", name="Termin speichern").click()
                pg.wait_for_timeout(400)
                m = pg.locator("#ich .meldung").first.inner_text()
                pruefe("Nicht gespeichert" in m and "gespeichert —" not in m,
                       "Termin: Fehlschlag wird gemeldet statt „gespeichert“", m)
                pg.reload(wait_until="networkidle")
                pg.wait_for_timeout(600)
                pruefe(pg.locator("input.terminfeld").input_value() == "",
                       "Termin war wirklich nicht gespeichert (Meldung stimmte)")

                klausur_mit_textfeld(pg, w)
                pg.evaluate(voll)
                pg.locator(TEXTFELD).first.fill("geht verloren?")
                pg.wait_for_timeout(300)
                pruefe(pg.locator("#pk-speicherfehler").is_visible(),
                       "Klausur: Fehlerkasten erscheint beim Schreibfehler")
                pg.get_by_role("button", name="Später weiter").click()
                pg.wait_for_timeout(400)
                pruefe(pg.locator("#pk-uhr").count() == 1,
                       "„Später weiter“ bleibt im Bogen, statt ihn stillschweigend zu verlassen")
                k.close()
                # Zweiter Kontext: Schalter über einen kurzen Schlüssel, damit er ein Neuladen übersteht.
                k = kontext()
                pg = k.new_page()
                pg.add_init_script("""(() => { window.__voll = localStorage.getItem('testvoll') === '1';
                    const s = Storage.prototype.setItem;
                    Storage.prototype.setItem = function (k, v) {
                      if (window.__voll && String(v).length > 40) { const e = new Error('voll'); e.name = 'QuotaExceededError'; throw e; }
                      return s.call(this, k, v); }; })();""")
                pg.goto(f"{w}/app.html#heute", wait_until="networkidle")
                pg.evaluate("localStorage.setItem('testvoll', '1'); window.__voll = true")
                klausur_starten(pg, w)
                pruefe(pg.locator("#pk-uhr").count() == 1 and pg.locator("#pk-speicherfehler").is_visible(),
                       "Schon das erste Speichern schlägt fehl: Bogen bleibt offen, Fehler wird gezeigt")
                pg.evaluate("window.__voll = false; localStorage.setItem('testvoll', '0');"
                            " localStorage.removeItem('azubipass:probeklausur:v1')")
                pg.goto("about:blank")
                nr = klausur_mit_textfeld(pg, w)
                pg.evaluate("window.__voll = true")
                pg.locator(TEXTFELD).first.fill("98,7")
                pg.wait_for_timeout(200)
                pruefe(nr and pg.locator("#pk-speicherfehler").is_visible(),
                       "Schreibfehler mitten in der Klausur wird gezeigt")
                pg.evaluate("window.__voll = false")
                pg.get_by_role("button", name="Erneut speichern").click()
                pg.wait_for_timeout(300)
                pruefe(not pg.locator("#pk-speicherfehler").is_visible(),
                       "Nach Freigabe: erneut speichern klappt, Kasten verschwindet")
                pg.reload(wait_until="networkidle")
                pg.wait_for_timeout(1000)
                zu_textfeld(pg)
                pruefe(pg.locator(TEXTFELD).count() and pg.locator(TEXTFELD).first.input_value() == "98,7",
                       "… und die Eingabe überlebt das Neuladen")
                k.close()

            # ------------------------------------------------------------ IT04
            if "IT04" in nur:
                print("IT04 · Beruf nach Import und Reset")
                tmp = Path(tempfile.mkdtemp())
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#ich", wait_until="networkidle")
                pg.wait_for_timeout(600)
                # Sicherung eines IK-Profils mit Termin 01.09.2027 erzeugen
                sicherung = pg.evaluate("""() => { const s = JSON.parse(JSON.stringify(AP.stand));
                    s.beruf = 'ik'; s.berufe = s.berufe || {};
                    s.berufe.ik = { zuletzt: null, pruefungstermin: '2027-09-01' };
                    s.geaendertAm = new Date(Date.now() + 60000).toISOString(); return s; }""")
                datei = tmp / "ik.json"
                datei.write_text(json.dumps(sicherung), encoding="utf-8")
                pg.set_input_files("#ich input[type=file]", str(datei))
                pg.wait_for_timeout(1500)
                pruefe(pg.evaluate("AP.beruf()") == "ik", "Nach Import ist IK aktiv")
                aktiv = pg.locator(".berufswahl-knopf.an").inner_text() if pg.locator(".berufswahl-knopf.an").count() else ""
                pruefe("Industrie" in aktiv, "Auswahl zeigt Industriekaufleute", aktiv)
                pruefe(pg.locator("input.terminfeld").input_value() == "2027-09-01",
                       "Feld zeigt den IK-Termin")
                pg.fill("input.terminfeld", "2027-03-11")
                pg.get_by_role("button", name="Termin speichern").click()
                pg.wait_for_timeout(400)
                st = pg.evaluate("JSON.parse(localStorage.getItem('azubipass:konto'))")
                pruefe(st["berufe"]["ik"]["pruefungstermin"] == "2027-03-11",
                       "Änderung landet beim IK-Termin", st["berufe"]["ik"])
                pruefe(st.get("pruefungstermin") in (None, ""),
                       "Büromanagement bleibt unverändert", st.get("pruefungstermin"))
                # Reset aus IK heraus: Ansicht muss ohne Neuladen KfB zeigen
                pg.once("dialog", lambda d: d.accept())
                pg.get_by_role("button", name="Alles zurücksetzen").click()
                pg.wait_for_timeout(1200)
                pruefe(pg.evaluate("AP.beruf()") == "kfb", "Nach Reset ist Büromanagement aktiv")
                aktiv = pg.locator(".berufswahl-knopf.an").inner_text() if pg.locator(".berufswahl-knopf.an").count() else ""
                pruefe("Büro" in aktiv, "Auswahl zeigt ohne Neuladen Büromanagement", aktiv)
                pg.evaluate("location.hash = '#lernen'")
                pg.wait_for_timeout(600)
                links = pg.evaluate("[...document.querySelectorAll('#lernen a[href]')].map(a => a.getAttribute('href'))")
                pruefe(any(h.startswith("lf1.html") for h in links) and not any(h.startswith("ik2024") for h in links),
                       "Lernen zeigt nach Reset die Büromanagement-Lernfelder, keine IK-Seiten",
                       [h for h in links if h.endswith(".html")][:4])
                k.close()

            # ------------------------------------------------------------ IT05
            if "IT05" in nur:
                print("IT05 · Vokabeleingabe lesbar")
                for breite in (320, 390, 1440):
                    k = b.new_context(viewport={"width": breite, "height": 900}, service_workers="block", locale="de-DE")
                    pg = k.new_page()
                    pg.goto(f"{w}/app.html#ueben/vokabeln", wait_until="networkidle")
                    pg.wait_for_timeout(800)
                    pg.locator("#ueben select:has(option[value=eingabe])").select_option("eingabe")
                    pg.get_by_role("button", name="Sitzung starten").click()
                    pg.wait_for_timeout(600)
                    f = pg.locator(".voc-eingabe")
                    if not f.count():
                        pruefe(False, f"{breite} px: Eingabefeld gefunden")
                        k.close()
                        continue
                    f.fill("Meine Testantwort 1234")
                    farben = pg.evaluate("""() => { const e = document.querySelector('.voc-eingabe');
                        const c = getComputedStyle(e); return [c.color, c.backgroundColor]; }""")
                    fg = [int(x) for x in farben[0].replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",")[:3]]
                    bg = [int(float(x)) for x in farben[1].replace("rgba(", "").replace("rgb(", "").replace(")", "").split(",")[:3]]
                    wert = round(kontrast(fg, bg), 2)
                    pruefe(wert >= 4.5, f"{breite} px: Eingabe mindestens 4,5:1", (farben, wert))
                    k.close()
            # ------------------------------------------------------------ GP01
            if "GP01" in nur:
                print("GP01 · Alte Vorschau gegen laufenden Bogen")
                k = kontext()
                k.add_init_script(PK_VOLL)
                bb = k.new_page()
                bb.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
                bb.wait_for_timeout(900)
                bb.locator("#ueben .pk--zonknopf").click()
                bb.wait_for_timeout(400)
                pruefe(bb.get_by_role("button", name="Probeklausur starten").count() == 1, "B steht in der Vorschau „Bereit?“")
                a = k.new_page()
                klausur_mit_textfeld(a, w)
                a.locator(TEXTFELD).first.fill("1234,56")
                a.locator("#pk-merk").click()
                a.wait_for_timeout(300)
                vorher = bogen(a)
                bb.wait_for_timeout(500)
                pruefe(bb.get_by_role("button", name="Probeklausur starten").count() == 0
                       and bb.get_by_role("button", name="Weiterschreiben").count() == 1,
                       "Offene Vorschau in B wechselt zur laufenden Klausur (Fortsetzen statt Start)")
                # Auch eine erneut geöffnete Vorschau startet nicht still über den Bogen hinweg.
                bb.locator("#ueben .pk--zonknopf").click()
                bb.wait_for_timeout(400)
                gefragt = []
                bb.once("dialog", lambda d: (gefragt.append(d.message), d.dismiss()))
                bb.get_by_role("button", name="Probeklausur starten").click()
                bb.wait_for_timeout(500)
                nachher = bogen(a)
                pruefe(gefragt and "verworfen" in gefragt[0], "Start fragt vor dem Verwerfen", gefragt[:1])
                pruefe(nachher and nachher["id"] == vorher["id"] and nachher["ende"] == vorher["ende"]
                       and nachher["antworten"] == vorher["antworten"] and nachher["markiert"] == vorher["markiert"],
                       "Abbrechen: ID, Endzeit, Eingabe und Markierung bleiben")
                a.reload(wait_until="networkidle")
                a.wait_for_timeout(1000)
                zu_textfeld(a)
                pruefe(feldwert(a) == "1234,56" and bogen(a)["id"] == vorher["id"], "… auch nach Neuladen in A")
                bb.goto(f"{w}/app.html#heute")
                bb.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
                bb.wait_for_timeout(600)
                k.close()

            # ------------------------------------------------------------ GP02
            if "GP02" in nur:
                print("GP02 · Erstes Speichern scheitert, dann erneut speichern")
                k = kontext()
                k.add_init_script(PK_VOLL)
                pg = k.new_page()
                pg.goto(f"{w}/app.html#heute", wait_until="networkidle")
                pg.evaluate("window.__pkvoll = true")
                klausur_starten(pg, w)
                pg.wait_for_timeout(300)
                pruefe(pg.locator("#pk-speicherfehler").is_visible() and bogen(pg) is None,
                       "Warnung sichtbar, kein Eintrag gespeichert")
                pg.evaluate("window.__pkvoll = false")
                pg.get_by_role("button", name="Erneut speichern").click()
                pg.wait_for_timeout(300)
                z = bogen(pg)
                pruefe(z is not None and not pg.locator("#pk-speicherfehler").is_visible()
                       and "beendet" not in pg.locator("#ueben").inner_text(),
                       "Erneut speichern legt den Bogen an, keine falsche „beendet“-Meldung",
                       pg.locator("#ueben").inner_text()[:80])
                pg.reload(wait_until="networkidle")
                pg.wait_for_timeout(1000)
                z2 = bogen(pg)
                pruefe(z and z2 and z2["id"] == z["id"] and z2["ende"] == z["ende"]
                       and pg.locator("#pk-uhr").count() == 1,
                       "Nach Neuladen derselbe Bogen mit unveränderter Endzeit")
                k.close()

            # ------------------------------------------------------------ GP03
            if "GP03" in nur:
                print("GP03 · Navigation mit ungesicherter Korrektur")
                k = kontext()
                k.add_init_script(PK_VOLL)
                pg = k.new_page()
                klausur_mit_textfeld(pg, w)
                pg.locator(TEXTFELD).first.fill("111")
                pg.wait_for_timeout(200)
                pg.evaluate("window.__pkvoll = true")
                pg.locator(TEXTFELD).first.fill("1234,56")
                pg.wait_for_timeout(200)
                pruefe(pg.locator("#pk-speicherfehler").is_visible(), "Warnung nach Schreibfehler")

                def hin_und_zurueck():
                    pg.evaluate("location.hash = '#heute'")
                    pg.wait_for_timeout(500)
                    pg.evaluate("location.hash = '#ueben/probeklausur'")
                    pg.wait_for_timeout(1000)
                    zu_textfeld(pg)

                hin_und_zurueck()
                pruefe(feldwert(pg) == "1234,56" and pg.locator("#pk-speicherfehler").is_visible(),
                       "Speicher weiter blockiert: Korrektur bleibt, Warnung auch", feldwert(pg))
                pg.evaluate("window.__pkvoll = false")
                hin_und_zurueck()
                pruefe(feldwert(pg) == "1234,56" and "1234,56" in json.dumps(bogen(pg)["antworten"]),
                       "Speicher wieder frei: Korrektur sichtbar und gespeichert", feldwert(pg))
                pg.evaluate("window.__pkvoll = true")
                pg.locator(TEXTFELD).first.fill("777")
                pg.wait_for_timeout(200)
                pg.evaluate("location.hash = '#heute'")
                pg.wait_for_timeout(500)
                pg.go_back()
                pg.wait_for_timeout(1000)
                zu_textfeld(pg)
                pruefe(feldwert(pg) == "777", "Browser-Zurück: Korrektur bleibt", feldwert(pg))
                pg.evaluate("window.__pkvoll = false")
                pg.get_by_role("button", name="Erneut speichern").click()
                pg.wait_for_timeout(300)
                k.close()

            # ------------------------------------------------------------ GP04
            if "GP04" in nur:
                for variante in ("verschieden", "konflikt-hier", "konflikt-dort"):
                    print(f"GP04 · Übernahme mit ungesicherter Änderung ({variante})")
                    k = kontext()
                    k.add_init_script(PK_VOLL)
                    a = k.new_page()
                    klausur_mit_textfeld(a, w)
                    a.locator(TEXTFELD).first.fill("111")
                    a.wait_for_timeout(200)
                    aufgabe = aktuelle_aufgabe(a)
                    a.evaluate("window.__pkvoll = true")
                    a.locator(TEXTFELD).first.fill("1234,56")
                    a.wait_for_timeout(200)
                    a.evaluate("window.__pkvoll = false")
                    bb = k.new_page()
                    bb.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
                    bb.wait_for_timeout(900)
                    # B springt zur selben Aufgabe
                    for _ in range(25):
                        if aktuelle_aufgabe(bb) == aufgabe:
                            break
                        bb.get_by_role("button", name="Weiter ›").click()
                        bb.wait_for_timeout(250)
                    pruefe(feldwert(bb) == "111", "B sieht den gespeicherten Stand 111", feldwert(bb))
                    if variante == "verschieden":
                        bb.locator("#pk-merk").click()
                    else:
                        bb.locator(TEXTFELD).first.fill("999")
                    bb.wait_for_timeout(300)
                    a.wait_for_timeout(300)
                    pruefe("1 ungesicherte Änderung" in a.locator("#ueben").inner_text(),
                           "A zeigt Sperre mit Hinweis auf die ungesicherte Änderung")
                    a.get_by_role("button", name="Hier weiterbearbeiten").click()
                    a.wait_for_timeout(500)
                    if variante == "verschieden":
                        zu = bogen(a)
                        pruefe(aufgabe in zu["markiert"] and "1234,56" in json.dumps(zu["antworten"].get(aufgabe)),
                               "Markierung aus B und Korrektur aus A gemeinsam gespeichert")
                        soll = "1234,56"
                    else:
                        txt = a.locator("#ueben").inner_text()
                        pruefe("Zwei Stände zusammenführen" in txt and "„1234,56“" in txt and "„999“" in txt,
                               "Konflikt: beide Werte stehen zur Wahl", txt[150:420])
                        if variante == "konflikt-dort":
                            a.get_by_label(re.compile("Anderer Tab")).check()
                        a.get_by_role("button", name="Übernehmen").click()
                        a.wait_for_timeout(500)
                        soll = "1234,56" if variante == "konflikt-hier" else "999"
                    a.reload(wait_until="networkidle")
                    a.wait_for_timeout(1000)
                    for _ in range(25):
                        if aktuelle_aufgabe(a) == aufgabe:
                            break
                        a.get_by_role("button", name="Weiter ›").click()
                        a.wait_for_timeout(250)
                    pruefe(feldwert(a) == soll, f"Nach Neuladen gilt {soll}", feldwert(a))
                    if variante == "verschieden":
                        pruefe(aufgabe in bogen(a)["markiert"], "… und die Markierung aus B")
                    k.close()
            # ------------------------------------------------------------ GP05
            if "GP05" in nur:
                for variante in ("markieren", "neuer-wert", "abgabe", "reset"):
                    print(f"GP05 · Offene Konfliktauswahl, dann {variante} in B")
                    k = kontext()
                    k.add_init_script(PK_VOLL)
                    a = k.new_page()
                    klausur_mit_textfeld(a, w)
                    a.locator(TEXTFELD).first.fill("111")
                    a.wait_for_timeout(200)
                    aufgabe = aktuelle_aufgabe(a)
                    a.evaluate("window.__pkvoll = true")
                    a.locator(TEXTFELD).first.fill("222")
                    a.wait_for_timeout(200)
                    a.evaluate("window.__pkvoll = false")
                    bb = k.new_page()
                    bb.goto(f"{w}/{KLAUSUR}", wait_until="networkidle")
                    bb.wait_for_timeout(900)
                    for _ in range(25):
                        if aktuelle_aufgabe(bb) == aufgabe:
                            break
                        bb.get_by_role("button", name="Weiter ›").click()
                        bb.wait_for_timeout(250)
                    bb.locator(TEXTFELD).first.fill("333")
                    bb.wait_for_timeout(300)
                    a.get_by_role("button", name="Hier weiterbearbeiten").click()
                    a.wait_for_timeout(400)
                    txt = a.locator("#ueben").inner_text()
                    pruefe("Zwei Stände zusammenführen" in txt and "„222“" in txt and "„333“" in txt,
                           "Auswahl zeigt 222 und 333")
                    if variante == "markieren":
                        bb.locator("#pk-merk").click()
                    elif variante == "neuer-wert":
                        bb.locator(TEXTFELD).first.fill("444")
                    elif variante == "abgabe":
                        for _ in range(30):
                            if bb.get_by_role("button", name="Abgeben").count():
                                break
                            bb.get_by_role("button", name="Weiter ›").click()
                            bb.wait_for_timeout(150)
                        bb.once("dialog", lambda d: d.accept())
                        bb.get_by_role("button", name="Abgeben").click()
                    else:
                        bb.goto(f"{w}/app.html#ich", wait_until="networkidle")
                        bb.wait_for_timeout(500)
                        bb.once("dialog", lambda d: d.accept())
                        bb.get_by_role("button", name="Alles zurücksetzen").click()
                    bb.wait_for_timeout(500)
                    a.wait_for_timeout(400)
                    if variante == "neuer-wert":
                        txt = a.locator("#ueben").inner_text()
                        pruefe("„444“" in txt and "„333“" not in txt, "444 ist vor der Entscheidung sichtbar", txt[:300])
                    if variante in ("markieren", "neuer-wert"):
                        a.get_by_label(re.compile("Anderer Tab")).check()
                        a.get_by_role("button", name="Übernehmen").click()
                        a.wait_for_timeout(400)
                    if variante == "abgabe":
                        tx = a.locator("#ueben").inner_text()
                        pruefe("Auswertung" in tx and "in einem anderen Tab abgegeben" in tx,
                               "A wechselt zur Auswertung und nennt die Abgabe im anderen Tab", tx[:200])
                        if a.get_by_role("button", name="Übernehmen").count():
                            a.get_by_role("button", name="Übernehmen").click()
                    a.wait_for_timeout(300)
                    z = bogen(a)
                    if variante == "markieren":
                        pruefe(z and aufgabe in z["markiert"] and "333" in json.dumps(z["antworten"].get(aufgabe)),
                               "Neue Markierung aus B bleibt, gewählter Wert 333 gilt", z and z["markiert"])
                    elif variante == "neuer-wert":
                        pruefe(z and "444" in json.dumps(z["antworten"].get(aufgabe)), "Bestätigte Eingabe 444 bleibt",
                               z and z["antworten"].get(aufgabe))
                    elif variante == "abgabe":
                        pruefe(z and z["abgegeben"] and z["ende"] is None and z.get("beendetAm")
                               and "222" not in json.dumps(z["antworten"]),
                               "Abgabe bleibt abgeschlossen, 222 nicht nachgetragen",
                               z and (z["abgegeben"], z["ende"], z.get("beendetAm")))
                    else:
                        pruefe(z is None, "Nach Reset bleibt der Klausurschlüssel leer")
                    a.reload(wait_until="networkidle")
                    a.wait_for_timeout(900)
                    z2 = bogen(a)
                    if variante == "abgabe":
                        pruefe(z2 and z2["abgegeben"] and a.locator("#pk-uhr").count() == 0,
                               "… auch nach Neuladen abgeschlossen, keine laufende Uhr")
                    elif variante == "reset":
                        pruefe(z2 is None, "… auch nach Neuladen leer")
                    else:
                        pruefe(z2 == z or (z2 and z2["antworten"] == z["antworten"] and z2["markiert"] == z["markiert"]),
                               "… auch nach Neuladen gleich")
                    k.close()
            b.close()
    print(f"\n{ok} OK, {fehl} FEHL")
    sys.exit(1 if fehl else 0)


if __name__ == "__main__":
    main()
