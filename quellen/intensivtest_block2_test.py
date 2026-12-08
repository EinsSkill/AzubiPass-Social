"""Regressionstests zu ChatGPTs Intensivtest, Block 2 (Lernen und Eingeben).

  IT06  Suchergebnisse folgen dem Berufswechsel ohne neue Eingabe.
  IT07  Ein vorübergehend fehlender Suchindex wird gemeldet und neu geladen.
  IT08  Englisch → Deutsch akzeptiert nur deutsche Antworten.
  IT09  Enter prüft; nach falscher Eingabe liegt der Fokus auf „Nochmal“.
  IT10  Korrigierte Selbsttests verlieren „als Lücke gemerkt“.
  IT16  Die Suche sagt, wie viele Treffer sie zeigt, und lädt weitere.
  IT17  „Meine Fehler“ zeigt nach einer Sitzung die richtige Zahl.
  GP06  Bruchstücke wie „r“ oder „in“ gelten nicht; ausgeschriebene Kurzformen schon.

Aufruf:  python3 intensivtest_block2_test.py [--nur IT06,IT08]
"""
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

DOCS = Path(os.environ.get("AZUBIPASS_DOCS") or Path(__file__).resolve().parent.parent / "docs")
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


def suche(pg, text):
    feld = pg.locator("#suche input[type=search]")
    feld.fill(text)
    pg.wait_for_timeout(900)


def treffer_links(pg):
    return pg.evaluate("[...document.querySelectorAll('#suche .liste-schlicht a[href]')]"
                       ".map(a => a.getAttribute('href')).filter(h => h !== '#suche')")


def beruf_waehlen(pg, w, name):
    pg.evaluate("location.hash = '#lernen'")
    pg.wait_for_timeout(500)
    pg.locator(".berufswahl-knopf", has_text=name).first.click()
    pg.wait_for_timeout(600)


def vokabeln_starten(pg, w, bereich, richtung="en-de", modus="eingabe", umfang="0"):
    pg.goto(f"{w}/app.html#ueben/vokabeln", wait_until="networkidle")
    pg.wait_for_timeout(700)
    pg.locator("select[aria-label=Vokabelbereich]").select_option(bereich)
    pg.locator("select[aria-label=Abfragerichtung]").select_option(richtung)
    pg.locator("select[aria-label=Abfragemodus]").select_option(modus)
    pg.locator("select[aria-label='Umfang der Vokabelsitzung']").select_option(umfang)
    pg.get_by_role("button", name="Sitzung starten").click()
    pg.wait_for_timeout(400)


def zu_frage(pg, frage):
    """Blättert (mit „Nochmal“) bis zur gesuchten Frage."""
    for _ in range(80):
        if pg.locator(".tr-frage").inner_text().strip() == frage:
            return True
        pg.locator(".voc-eingabe").fill("x")
        pg.get_by_role("button", name="Antwort prüfen").click()
        pg.get_by_role("button", name="Nochmal").click()
        pg.wait_for_timeout(120)
    return False


def main():
    nur = sys.argv[sys.argv.index("--nur") + 1].split(",") if "--nur" in sys.argv else \
        ["IT06", "IT07", "IT08", "IT09", "IT10", "IT16", "IT17", "GP06"]
    handler = functools.partial(Stiller, directory=str(DOCS))
    with socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        w = f"http://127.0.0.1:{srv.server_address[1]}"
        with sync_playwright() as p:
            b = p.chromium.launch()

            def kontext(breite=1280):
                return b.new_context(viewport={"width": breite, "height": 900},
                                     service_workers="block", locale="de-DE")

            if "IT06" in nur:
                print("IT06 · Suche nach Berufswechsel")
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#suche", wait_until="networkidle")
                pg.wait_for_timeout(500)
                suche(pg, "LF1")
                l = treffer_links(pg)
                pruefe(l and l[0].startswith("lf1.html"), "KfB: erster Treffer auf lf1.html", l[:1])
                beruf_waehlen(pg, w, "Industrie")
                pg.evaluate("location.hash = '#suche'")
                pg.wait_for_timeout(700)
                l = treffer_links(pg)
                pruefe(l and all(h.startswith("ik2024") for h in l if h.endswith(".html") or ".html#" in h),
                       "Nach Wechsel zu IK: Treffer ohne neue Eingabe auf IK-Seiten", l[:2])
                pg.go_back()
                pg.wait_for_timeout(300)
                beruf_waehlen(pg, w, "Büro")
                pg.evaluate("location.hash = '#suche'")
                pg.wait_for_timeout(700)
                l = treffer_links(pg)
                pruefe(l and l[0].startswith("lf1.html"), "Zurück zu KfB: wieder lf1.html", l[:1])
                k.close()

            if "IT07" in nur:
                print("IT07 · Suchindex fällt einmal aus")
                k = kontext()
                pg = k.new_page()
                k.route("**/mittel/suche.json", lambda r: r.abort())
                pg.goto(f"{w}/app.html#suche", wait_until="networkidle")
                pg.wait_for_timeout(500)
                suche(pg, "LF1")
                text = pg.locator("#suche").inner_text()
                pruefe("ließ sich nicht laden" in text and "Nichts gefunden" not in text,
                       "Ausfall wird gemeldet statt „Nichts gefunden“", text[:200])
                k.unroute("**/mittel/suche.json")
                pg.get_by_role("button", name="Erneut laden").click()
                pg.wait_for_timeout(900)
                l = treffer_links(pg)
                pruefe(len(l) >= 60 and "ließ sich nicht laden" not in pg.locator("#suche").inner_text(),
                       "Erneut laden ohne Seitenreload: volle Treffer", len(l))
                k.close()
                # Zweiter Weg: neue Eingabe statt Knopf
                k = kontext()
                pg = k.new_page()
                k.route("**/mittel/suche.json", lambda r: r.abort())
                pg.goto(f"{w}/app.html#suche", wait_until="networkidle")
                pg.wait_for_timeout(500)
                suche(pg, "Skont")
                k.unroute("**/mittel/suche.json")
                suche(pg, "Skonto")
                pruefe("ließ sich nicht laden" not in pg.locator("#suche").inner_text()
                       and any(".html" in h for h in treffer_links(pg)),
                       "Neue Eingabe versucht erneut und findet Kapiteltexte")
                k.close()

            if "IT16" in nur:
                print("IT16 · Begrenzte Trefferliste")
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#suche", wait_until="networkidle")
                pg.wait_for_timeout(500)
                suche(pg, "LF1")
                zahl = pg.locator("#suche .such-zahl").inner_text()
                m = re.match(r"60 von (\d+) Treffern", zahl)
                pruefe(m and int(m.group(1)) > 60 and len(treffer_links(pg)) == 60,
                       "Über der Grenze: „60 von N“ und 60 Einträge", zahl)
                gesamt = int(m.group(1)) if m else 0
                pg.get_by_role("button", name=re.compile(r"Weitere \d+ zeigen")).click()
                pg.wait_for_timeout(400)
                pruefe(len(treffer_links(pg)) == min(120, gesamt), "„Weitere zeigen“ lädt nach",
                       len(treffer_links(pg)))
                fokus = pg.evaluate("document.activeElement && document.activeElement.getAttribute('href')")
                pruefe(fokus is not None, "Fokus springt auf den ersten neuen Treffer", fokus)
                # Genau an oder unter der Grenze: kein Knopf, keine „von“-Angabe
                suche(pg, "Kleinbetragsrechnung")
                zahl = pg.locator("#suche .such-zahl").inner_text()
                n = int(re.match(r"(\d+)", zahl).group(1)) if re.match(r"(\d+)", zahl) else -1
                pruefe(0 < n <= 60 and " von " not in zahl, "Unter der Grenze: alle Treffer, keine Kürzung", zahl)
                pruefe(pg.get_by_role("button", name=re.compile("Weitere")).count() == (1 if " von " in zahl else 0),
                       "Knopf nur, wenn wirklich gekürzt")
                k.close()

            if "IT08" in nur:
                print("IT08 · Zielsprache der Alternativen")
                k = kontext()
                pg = k.new_page()
                vokabeln_starten(pg, w, "grund-kunden")
                pruefe(zu_frage(pg, "quotation"), "Frage „quotation“ erreicht")
                pg.locator(".voc-eingabe").fill("quote")
                pg.get_by_role("button", name="Antwort prüfen").click()
                echo = pg.locator(".voc-echo").inner_text()
                pruefe("Noch einmal" in echo and "quote" not in echo,
                       "„quote“ gilt bei Englisch → Deutsch nicht und wird nicht als Lösung gezeigt", echo)
                k.close()
                k = kontext()
                pg = k.new_page()
                vokabeln_starten(pg, w, "grund-kunden", richtung="de-en")
                pruefe(zu_frage(pg, "Angebot"), "Frage „Angebot“ erreicht")
                pg.locator(".voc-eingabe").fill("quote")
                pg.get_by_role("button", name="Antwort prüfen").click()
                pruefe("Richtig" in pg.locator(".voc-echo").inner_text(),
                       "Deutsch → Englisch: englische Variante „quote“ bleibt richtig")
                k.close()
                k = kontext()
                pg = k.new_page()
                vokabeln_starten(pg, w, "woche-1-unit-1")
                pruefe(zu_frage(pg, "to include"), "Frage „to include“ erreicht")
                pg.locator(".voc-eingabe").fill("beinhalten")
                pg.get_by_role("button", name="Antwort prüfen").click()
                pruefe("Richtig" in pg.locator(".voc-echo").inner_text(),
                       "Eine von mehreren deutschen Bedeutungen genügt („beinhalten“)")
                k.close()

            if "IT09" in nur:
                print("IT09 · Tastatur im Eingabemodus")
                k = kontext()
                pg = k.new_page()
                vokabeln_starten(pg, w, "grund-kunden", umfang="5")
                vid = pg.evaluate("""() => { const t = document.querySelector('.tr-frage').textContent.trim();
                    return t; }""")
                pg.locator(".voc-eingabe").fill("XXX")
                pg.locator(".voc-eingabe").press("Enter")
                pg.wait_for_timeout(200)
                pruefe("Noch einmal" in pg.locator(".voc-echo").inner_text(), "Enter im Feld prüft die Antwort")
                fokus = pg.evaluate("document.activeElement.textContent")
                pruefe(fokus == "Nochmal", "Fokus nach Fehler auf „Nochmal“", fokus)
                pruefe(pg.get_by_role("button", name=re.compile("Doch gewusst")).count() == 1,
                       "Abweichende Selbsteinstufung heißt ausdrücklich „Doch gewusst“")
                pg.keyboard.press("Enter")
                pg.wait_for_timeout(300)
                st = pg.evaluate("JSON.parse(localStorage.getItem('azubipass:konto')).vokabeln")
                eintrag = [v for v in st.values() if v.get("fehler")]
                pruefe(len(eintrag) == 1 and eintrag[0]["fach"] == 1, "Enter danach zählt als Fehler (Fach 1)", st)
                k.close()

            if "IT17" in nur:
                print("IT17 · Zahl „Meine Fehler“")
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/app.html#ueben/vokabeln", wait_until="networkidle")
                pg.wait_for_timeout(700)
                opt = pg.locator("select[aria-label=Vokabelbereich] option[value=fehler]")
                pruefe(opt.inner_text() == "Meine Fehler (0)" and opt.evaluate("o => o.disabled"),
                       "Frisches Profil: „Meine Fehler (0)“, nicht wählbar", opt.inner_text())
                vokabeln_starten(pg, w, "grund-kunden", modus="karte", umfang="5")
                erstes = True
                for _ in range(20):
                    if pg.get_by_role("button", name="Neue Sitzung wählen").count():
                        break
                    pg.get_by_role("button", name="Antwort zeigen").click()
                    pg.get_by_role("button", name="Nochmal" if erstes else "Wusste ich").click()
                    erstes = False
                    pg.wait_for_timeout(120)
                pg.get_by_role("button", name="Neue Sitzung wählen").click()
                pg.wait_for_timeout(300)
                info = pg.locator(".tr-wahl-info").inner_text()
                pruefe(opt.inner_text() == "Meine Fehler (1)" and not opt.evaluate("o => o.disabled") and "1 mit Fehlern" in info,
                       "Nach der Sitzung: Auswahl und Zusammenfassung zeigen beide 1", (opt.inner_text(), info))
                k.close()

            if "IT10" in nur:
                print("IT10 · Selbsttest: Lücke, dann eigene Antwort")
                k = kontext()
                pg = k.new_page()
                pg.goto(f"{w}/lf1.html#k1", wait_until="networkidle")
                pg.wait_for_timeout(900)
                frage = pg.locator(".frage:has(.loesung)").first
                frage.scroll_into_view_if_needed()
                frage.locator(".kn-neben").click()
                pg.wait_for_timeout(200)
                lk = frage.locator(".loesung .lk")
                pruefe("als Lücke gemerkt" in lk.text_content(), "Lücke: Beschriftung „als Lücke gemerkt“")
                frage.locator("textarea").fill("Meine eigene Antwort dazu")
                frage.locator(".kn-haupt").click()
                pg.wait_for_timeout(200)
                pruefe("als Lücke gemerkt" not in lk.text_content()
                       and "luecke" not in (frage.locator(".loesung").get_attribute("class") or ""),
                       "Eigene Antwort verglichen: Beschriftung und Klasse wieder normal", lk.text_content())
                frage.locator(".kn-neben").click()
                pg.wait_for_timeout(200)
                pruefe("als Lücke gemerkt" in lk.text_content(), "Wieder Lücke: Beschriftung stimmt wieder")
                frage.locator("textarea").fill("Noch einmal anders beantwortet")
                frage.locator(".kn-haupt").click()
                pg.reload(wait_until="networkidle")
                pg.wait_for_timeout(900)
                frage = pg.locator(".frage:has(.loesung)").first
                pruefe("als Lücke gemerkt" not in frage.locator(".loesung .lk").text_content(),
                       "Nach Neuladen: normale Beschriftung")
                k.close()
            if "GP06" in nur:
                print("GP06 · Vollständige deutsche Antworten")
                faelle = [("woche-1-unit-1", "trainee", "r", False),
                          ("woche-3", "managing director", "in", False),
                          ("woche-1-unit-1", "trainee", "Auszubildender", True),
                          ("woche-1-unit-1", "trainee", "Auszubildende", True),
                          ("woche-1-unit-1", "office administration clerk", "Bürokauffrau", True),
                          ("woche-1-unit-1", "office administration clerk", "frau", False),
                          ("woche-3", "managing director", "Geschäftsführerin", True),
                          ("woche-1-unit-1", "to include", "einschließen", True),
                          ("woche-2", "to advise", "benachrichtigen", True),
                          ("woche-4", "private limited company", "die vergleichbar mit der deutschen GmbH ist", False),
                          ("woche-4", "brand", "Handelsmarke", True),
                          # Lukes 08.12.: Kontextbedeutung behalten, Synonyme und Vollformen zulassen
                          ("grund-personal", "trainee", "Auszubildende", True),
                          ("grund-personal", "trainee", "Azubi", True),
                          ("grund-marketing", "competitor", "Konkurrentin", True),
                          ("woche-5", "competitor", "Wettbewerberin", True),
                          ("grund-kunden", "supplier", "Lieferantin", True),
                          ("grund-marketing", "promotion", "Beförderung", False),
                          ("woche-2", "promotion", "Verkaufsförderung", False),
                          ("woche-2", "promotion", "Beförderung", True)]
                for bereich, frage, eingabe, soll in faelle:
                    k = kontext()
                    pg = k.new_page()
                    vokabeln_starten(pg, w, bereich)
                    if not zu_frage(pg, frage):
                        pruefe(False, f"Frage „{frage}“ erreicht")
                        k.close()
                        continue
                    pg.locator(".voc-eingabe").fill(eingabe)
                    pg.get_by_role("button", name="Antwort prüfen").click()
                    richtig = "Richtig" in pg.locator(".voc-echo").inner_text()
                    pruefe(richtig == soll, f"„{frage}“ → „{eingabe}“: {'richtig' if soll else 'falsch'}")
                    k.close()
            b.close()
    print(f"\n{ok} OK, {fehl} FEHL")
    sys.exit(1 if fehl else 0)


if __name__ == "__main__":
    main()
