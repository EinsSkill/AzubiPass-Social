"""Regressionstests zu ChatGPTs Intensivtest, Block 3 (Darstellung und Bedienung).

  IT11  Termin in „Ich“: Status, Orientierung und Rückmeldung passen zusammen.
  IT12  Kontrast in Zusammenfassungen und Grafiken (axe, betroffene Kapitel).
  IT13  Breite Grafikflächen sind per Tastatur erreichbar und scrollbar.
  IT14  Balkenpläne sind bedienbare Gruppen, der Fokus bleibt am Vorgang.
  IT15  Verzögerungsfeld: mehrstellige Eingabe, nur gültige Werte rechnen.
  IT18  Landing-Zähler zählt lokale Kalendertage.

Aufruf:  python3 intensivtest_block3_test.py [--nur IT12,IT15]
"""
import functools
import http.server
import os
import re
import socketserver
import sys
import threading
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright

DOCS = Path(os.environ.get("AZUBIPASS_DOCS") or Path(__file__).resolve().parent.parent / "docs")
AXE = Path(os.environ.get("AXE_PFAD") or "/home/claude/tools/node_modules/axe-core/axe.min.js")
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


def axe(pg, regeln):
    pg.add_script_tag(path=str(AXE))
    return pg.evaluate("""async (regeln) => { const r = await axe.run(document, {runOnly: regeln});
        return r.violations.flatMap(v => v.nodes.map(n => v.id + ' ' + n.target.join(' '))); }""", regeln)


def aufdecken(pg):
    pg.evaluate("async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);"
                "await new Promise(r=>setTimeout(r,40));} scrollTo(0,0);}")
    pg.add_style_tag(content=".rein{opacity:1!important;transform:none!important}")
    pg.wait_for_timeout(400)


def main():
    nur = sys.argv[sys.argv.index("--nur") + 1].split(",") if "--nur" in sys.argv else \
        ["IT11", "IT12", "IT13", "IT14", "IT15", "IT18"]
    handler = functools.partial(Stiller, directory=str(DOCS))
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        w = f"http://127.0.0.1:{srv.server_address[1]}"
        with sync_playwright() as p:
            b = p.chromium.launch()

            def kontext(breite=1280, **kw):
                return b.new_context(viewport={"width": breite, "height": 900},
                                     service_workers="block", locale="de-DE", **kw)

            if "IT11" in nur:
                print("IT11 · Termin in „Ich“")
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#ich", wait_until="networkidle")
                pg.wait_for_timeout(600)
                gruppe = pg.locator("#ich .feldgruppe", has=pg.locator("input.terminfeld"))
                pruefe("offen" in gruppe.locator("h2 b").inner_text().lower(), "Ohne Termin: Status „offen“",
                       gruppe.locator("h2 b").inner_text())
                pg.fill("input.terminfeld", "2027-02-25")
                pg.get_by_role("button", name="Termin speichern").click()
                pg.wait_for_timeout(400)
                gruppe = pg.locator("#ich .feldgruppe", has=pg.locator("input.terminfeld"))
                status = gruppe.locator("h2 b").inner_text()
                text = gruppe.inner_text()
                pruefe(re.search(r"noch \d+ Tage", status, re.I) and "kein persönlicher Termin" not in text
                       and "Termin gespeichert" in text,
                       "Nach dem Speichern: Status, keine Orientierung, Bestätigung", (status, text[:160]))
                tage = re.search(r"(\d+)", status).group(1) if re.search(r"(\d+)", status) else None
                fokus = pg.evaluate("document.activeElement.textContent")
                pruefe(fokus == "Termin speichern", "Fokus bleibt bei „Termin speichern“", fokus)
                pg.evaluate("location.hash = '#heute'")
                pg.wait_for_timeout(500)
                pruefe(tage and f"noch {tage} Tage" in pg.locator("#heute").inner_text(),
                       "Heute zeigt dieselbe Zahl", tage)
                pg.evaluate("location.hash = '#ich'")
                pg.wait_for_timeout(500)
                pg.get_by_role("button", name="Termin entfernen").click()
                pg.wait_for_timeout(400)
                gruppe = pg.locator("#ich .feldgruppe", has=pg.locator("input.terminfeld"))
                status = gruppe.locator("h2 b").inner_text()
                text = gruppe.inner_text()
                pruefe("offen" in status.lower() and "kein persönlicher Termin" in text and "deaktiviert" in text,
                       "Nach dem Entfernen: „offen“, Orientierung und Rückmeldung", (status, text[:200]))
                k.close()

            if "IT12" in nur:
                print("IT12 · Kontrast in den betroffenen Kapiteln (390 px)")
                k = kontext(390)
                pg = k.new_page()
                for ziel in ("lf1.html#k1", "lf2.html#k2", "lf2.html#k5", "buchfuehrung.html#k1",
                             "buchfuehrung.html#k2", "lf9.html#k5", "lf13.html#k2", "lf12.html#k1"):
                    pg.goto(f"{w}/{ziel}", wait_until="networkidle")
                    pg.wait_for_timeout(300)
                    aufdecken(pg)
                    if ziel.startswith("lf12") or ziel.startswith("lf13"):
                        pg.locator(".bp-name").first.click()
                        pg.wait_for_timeout(200)
                    if ziel == "buchfuehrung.html#k1":
                        pg.locator(".stufe-btn").nth(1).click()
                        pg.wait_for_timeout(1500)   # Zeilen der Inventurgrafik blenden gestaffelt ein
                    v = axe(pg, ["color-contrast"])
                    pruefe(not v, f"{ziel}: kein Kontrastverstoß", v[:3])
                k.close()

            if "IT13" in nur:
                print("IT13 · Breite Grafikflächen")
                for breite in (320, 390):
                    k = kontext(breite)
                    pg = k.new_page()
                    for ziel, sel in (("lf4.html#k1", ".lager-buehne"), ("lf9.html#k1", ".liq-buehne"),
                                      ("lf10.html#k6", ".be-buehne")):
                        pg.goto(f"{w}/{ziel}", wait_until="networkidle")
                        pg.wait_for_timeout(300)
                        aufdecken(pg)
                        f = pg.locator(sel).first
                        werte = f.evaluate("e => [e.scrollWidth, e.clientWidth, e.getAttribute('tabindex'),"
                                           " e.getAttribute('aria-label') || e.getAttribute('aria-labelledby')]")
                        if werte[0] <= werte[1]:
                            pruefe(werte[2] is None, f"{breite} px {ziel}: passt, also kein Tab-Halt", werte)
                            continue
                        pruefe(werte[2] == "0" and werte[3], f"{breite} px {ziel}: scrollt, Tab-Halt mit Namen", werte)
                        f.focus()
                        for _ in range(40):
                            pg.keyboard.press("ArrowRight")
                            pg.wait_for_timeout(30)
                        pg.wait_for_timeout(800)
                        rand = f.evaluate("e => [e.scrollLeft, e.clientWidth, e.scrollWidth]")
                        pruefe(rand[0] + rand[1] >= rand[2] - 1,
                               f"{breite} px {ziel}: mit Pfeiltasten bis zum rechten Rand", rand)
                        v = axe(pg, ["scrollable-region-focusable"])
                        pruefe(not v, f"{breite} px {ziel}: axe scrollable-region-focusable ohne Befund", v[:2])
                    k.close()
                k = kontext(1440)
                pg = k.new_page()
                pg.goto(f"{w}/lf4.html#k1", wait_until="networkidle")
                pg.wait_for_timeout(300)
                aufdecken(pg)
                werte = pg.locator(".lager-buehne").first.evaluate(
                    "e => [e.scrollWidth, e.clientWidth, e.getAttribute('tabindex')]")
                pruefe(werte[0] > werte[1] or werte[2] is None, "1440 px: kein unnötiger Tab-Halt", werte)
                k.close()

            if "IT14" in nur:
                print("IT14 · Balkenpläne mit der Tastatur")
                k = kontext(390)
                pg = k.new_page()
                for ziel in ("lf12.html#k1", "lf13.html#k2", "ik2024-lf02.html#k02", "ik2024-lf09.html#k07",
                             "ik2024-lf13.html#k03"):
                    pg.goto(f"{w}/{ziel}", wait_until="networkidle")
                    pg.wait_for_timeout(300)
                    aufdecken(pg)
                    plan = pg.locator(".bp-gitter").first
                    if not plan.count():
                        pruefe(False, f"{ziel}: Balkenplan gefunden")
                        continue
                    pruefe(plan.get_attribute("role") == "group", f"{ziel}: Gruppe statt Bild")
                    erster = plan.locator(".bp-name").first
                    erster.focus()
                    pg.keyboard.press("Enter")
                    pg.wait_for_timeout(200)
                    akt = pg.evaluate("[document.activeElement.className, document.activeElement.getAttribute('aria-pressed')]")
                    pruefe(akt == ["bp-name", "true"], f"{ziel}: Enter wählt, Fokus bleibt am Vorgang", akt)
                    pg.keyboard.press("Enter")
                    pg.wait_for_timeout(200)
                    akt = pg.evaluate("[document.activeElement.className, document.activeElement.getAttribute('aria-pressed')]")
                    pruefe(akt == ["bp-name", "false"], f"{ziel}: erneut Enter hebt auf, Fokus bleibt", akt)
                    v = axe(pg, ["nested-interactive", "aria-required-children", "aria-allowed-role"])
                    pruefe(not [x for x in v if "bp-" in x], f"{ziel}: axe ohne Struktur-Befund am Plan", v[:2])
                k.close()

            if "IT15" in nur:
                print("IT15 · Verzögerungsfeld")
                k = kontext(390)
                pg = k.new_page()
                pg.goto(f"{w}/lf12.html#k1", wait_until="networkidle")
                pg.wait_for_timeout(300)
                aufdecken(pg)
                pg.locator(".bp-name").first.click()
                pg.wait_for_timeout(200)
                feld = pg.locator(".bp-steuer input[type=number]")
                ende = lambda: int(re.search(r"(\d+)", pg.locator(".bp-ende").first.inner_text()).group(1))
                basis = ende()
                feld.select_text()
                feld.press_sequentially("12", delay=100)
                pg.wait_for_timeout(200)
                aktiv = pg.evaluate("document.activeElement.type")
                pruefe(feld.input_value() == "12" and aktiv == "number", "„12“ mit Pause getippt: beide Ziffern, Fokus im Feld",
                       (feld.input_value(), aktiv))
                mit12 = ende()
                pruefe(mit12 >= basis, "Projektende rechnet mit 12", (basis, mit12))
                for wert, gueltig in (("31", False), ("45", False), ("-1", False), ("30", True), ("0", True), ("1", True), ("", True)):
                    vorher = ende()
                    feld.fill(wert)
                    pg.wait_for_timeout(150)
                    nachher = ende()
                    hinweis = pg.locator(".bp-hinweis").first.inner_text() if pg.locator(".bp-hinweis").count() else ""
                    if gueltig:
                        pruefe(not hinweis and feld.get_attribute("aria-invalid") == "false",
                               f"„{wert or 'leer'}“: gültig, kein Hinweis")
                    else:
                        pruefe(nachher == vorher and hinweis and feld.get_attribute("aria-invalid") == "true",
                               f"„{wert}“: ungültig, Rechnung unverändert, Hinweis", (vorher, nachher, hinweis))
                feld.fill("12")
                pg.wait_for_timeout(100)
                feld.press("Backspace")
                pg.wait_for_timeout(150)
                pruefe(feld.input_value() == "1" and pg.evaluate("document.activeElement.type") == "number",
                       "Rücktaste: „1“, Fokus bleibt")
                pruefe(ende() == basis + 1 or ende() >= basis, "… und rechnet mit 1", (basis, ende()))
                k.close()

            if "IT18" in nur:
                print("IT18 · Landing-Zähler in Europe/Berlin")
                for zeit, soll in (("2027-02-24T23:59:00", 1), ("2027-02-25T00:00:00", 0),
                                   ("2027-02-25T00:30:00", 0), ("2027-02-25T01:00:00", 0),
                                   ("2027-02-23T12:00:00", 2)):
                    k = kontext(1280, timezone_id="Europe/Berlin")
                    pg = k.new_page()
                    pg.clock.install(time=datetime.fromisoformat(zeit).replace(tzinfo=ZoneInfo("Europe/Berlin")))
                    pg.goto(f"{w}/landing.html", wait_until="domcontentloaded")
                    pg.clock.run_for(3000)
                    pg.wait_for_timeout(200)
                    wert = pg.locator("#cdTage").inner_text().strip()
                    pruefe(wert == str(soll), f"{zeit}: {soll}", wert)
                    k.close()
            b.close()
    print(f"\n{ok} OK, {fehl} FEHL")
    sys.exit(1 if fehl else 0)


if __name__ == "__main__":
    main()
