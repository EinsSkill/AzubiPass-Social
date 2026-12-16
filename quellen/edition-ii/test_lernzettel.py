#!/usr/bin/env python3
"""Prüft den gebauten Lernzettel-Leser im Browser.

Aufruf:  AXE_PFAD=…/axe.min.js python quellen/edition-ii/test_lernzettel.py
Ohne AXE_PFAD entfällt die Prüfung auf Barrierefreiheit. Braucht Playwright und Chromium.
"""
import os
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

from build_lernzettel import baue

fehler = []


def pruefe(name, ok, info=""):
    print(("  ok    " if ok else "  FEHL  ") + name + (f" · {info}" if info and not ok else ""))
    if not ok:
        fehler.append(name)


RUNDGANG = r"""() => {
  const breite = document.documentElement.clientWidth, main = document.querySelector('main');
  const zu = e => e.closest('details:not([open])') && !e.matches('summary');
  const text = [main.innerText, ...[...main.querySelectorAll('.sig input')].map(i => i.value)].join(' | ');
  const grafik = [...main.querySelectorAll('.sig')].flatMap(g => [g.innerText, ...[...g.querySelectorAll('input')].map(i => i.value)]).join(' | ');
  return {
    breit: document.documentElement.scrollWidth > breite,
    raus: [...main.querySelectorAll('*')].filter(e => !e.closest('.scroll,svg,[hidden]') && !zu(e) && e.getBoundingClientRect().width && e.getBoundingClientRect().right > breite + 1).length,
    roh: (text.match(/\{\{|\*\*|undefined|NaN|\[object/g) || []).length,
    punkt: (grafik.match(/(?<![\d.])\d+\.\d{1,2}(?![\d.])/g) || []).length,
    leer: [...main.querySelectorAll('.buehne')].filter(b => !b.children.length).length,
    klein: [...main.querySelectorAll('*')].filter(e => !e.children.length && e.textContent.trim() && e.getClientRects().length && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 11).length,
  }
}"""

with sync_playwright() as p, tempfile.TemporaryDirectory() as ordner:
    datei = Path(ordner) / "lernzettel.html"
    datei.write_text(baue(), encoding="utf-8")
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    axe = os.environ.get("AXE_PFAD")

    for geraet, b, h in (("Desktop", 1440, 950), ("Handy", 375, 812)):
        seite = browser.new_page(viewport={"width": b, "height": h}, reduced_motion="reduce")
        skript = []
        seite.on("pageerror", lambda e: skript.append(str(e)))
        seite.goto(datei.as_uri())
        if axe:
            seite.evaluate(Path(axe).read_text(encoding="utf-8"))
        ids = seite.evaluate("catalog.map(k => k.id)")
        summe, grund, a11y = {}, {}, []
        for k in ids:
            seite.evaluate("k => { show(all[k]); document.querySelectorAll('main details').forEach(d => d.open = true) }", k)
            seite.wait_for_timeout(60)
            for was, n in seite.evaluate(RUNDGANG).items():
                if n:
                    summe[was] = summe.get(was, 0) + int(n)
                    grund.setdefault(was, k)
            if axe:
                a11y += seite.evaluate("k => axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa']}).then(r => r.violations.map(v => k + ' ' + v.id))", k)
        pruefe(f"{geraet}: 161 Kapitel geladen", len(ids) == 161, len(ids))
        pruefe(f"{geraet}: keine Skriptfehler", not skript, skript[:2])
        for was, name in (("breit", "Seite nicht breiter als der Bildschirm"), ("raus", "nichts ragt rechts hinaus"), ("roh", "keine rohen Platzhalter"), ("punkt", "Dezimalzahlen mit Komma"), ("leer", "keine leere Grafik"), ("klein", "keine Schrift unter 11 px")):
            pruefe(f"{geraet}: {name}", was not in summe, f"{summe.get(was)}× ab {grund.get(was)}")
        if axe:
            pruefe(f"{geraet}: axe ohne Verstöße", not a11y, a11y[:4])
        seite.close()

    # Bedienung
    kontext = browser.new_context(viewport={"width": 1440, "height": 950})
    s = kontext.new_page()
    s.goto(datei.as_uri() + "#kfb-4-3")
    s.click('[data-do="day:11"]')
    pruefe("Praxisfall: Tag 11 kippt auf Angebot B", "B ist 10 € günstiger" in s.inner_text("#verdict"))
    s.click('[data-do="bookmark"]')
    s.click('[data-do="note:0"]')
    s.fill('textarea[data-memo="0"]', "Skonto vor Fracht")
    s.click('dialog [data-do="close"]')
    s.click('[data-do="done:0"]')
    s.locator("#q0 ~ textarea").fill("Meine Antwort")
    s.reload()
    pruefe("Merken, Notiz, Verstanden und Antwort überstehen Neuladen",
           "Gemerkt" in s.inner_text(".bookmarker") and "Skonto vor Fracht" in s.inner_text("#ink0")
           and "Verstanden" in s.inner_text('[data-do="done:0"]') and s.locator("#q0 ~ textarea").input_value() == "Meine Antwort")
    q = s.evaluate("K.quiz.findIndex(q => q.art === 'check')")
    r = s.evaluate("i => K.quiz[i].optionen.findIndex(o => o.richtig)", q)
    s.click(f'[data-do="mc:{q}:{r}"]')
    pruefe("Kurz geprüft: richtige Antwort wird bestätigt", s.locator(".feedback.good").count() == 1)
    s.evaluate("visit('library~kfb')")
    s.fill("#query", "meldebestand")
    s.wait_for_timeout(200)
    pruefe("Suche findet Meldebestand", s.locator("#result .row").count() > 0)
    s.evaluate("visit('kfb-11-3')")
    s.wait_for_timeout(200)
    feld = s.locator(".dl-regler input").first
    pruefe("Rechenfeld startet mit Komma", feld.input_value() == "4,5", feld.input_value())
    feld.fill("1.200,5")
    pruefe("Tausenderpunkt und Komma werden gelesen", "1.200,5 Std" in s.inner_text(".dl-legende"), s.inner_text(".dl-legende"))
    s.click(".sig-zurueck >> nth=0")
    pruefe("Zurücksetzen stellt den Startwert her", s.locator(".dl-regler input").first.input_value() == "4,5")
    s.evaluate("visit('ik-6-1')")
    s.set_viewport_size({"width": 375, "height": 812})
    s.wait_for_timeout(200)
    pruefe("Handy: alle Stufen sichtbar", s.evaluate("[...document.querySelectorAll('.stufe-btn')].every(b => b.getBoundingClientRect().right <= innerWidth && b.scrollWidth <= b.clientWidth + 1)"))
    browser.close()

print(f"\n{'alles in Ordnung' if not fehler else str(len(fehler)) + ' Fehler'}")
sys.exit(bool(fehler))
