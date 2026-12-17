#!/usr/bin/env python3
"""Prüft die gebaute Edition II (docs/edition-2/) im Browser.

Aufruf:  AXE_PFAD=…/axe.min.js python quellen/edition-ii/test_edition.py
Ohne AXE_PFAD entfällt die Barrierefreiheit. Die Community wird simuliert:
Es gehen keine Anfragen an Supabase.
"""
import functools
import http.server
import json
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

from build_edition import DOCS, baue

fehler = []


def pruefe(name, ok, info=""):
    print(("  ok    " if ok else "  FEHL  ") + name + (f" · {info}" if info and not ok else ""))
    if not ok:
        fehler.append(name)


class Still(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def copyfile(self, *a):
        try:
            super().copyfile(*a)
        except (BrokenPipeError, ConnectionResetError):
            pass                                  # Seite wurde vorher verlassen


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
NAMEN = (("breit", "Seite nicht breiter als der Bildschirm"), ("raus", "nichts ragt rechts hinaus"), ("roh", "keine rohen Platzhalter"),
         ("punkt", "Dezimalzahlen mit Komma"), ("leer", "keine leere Grafik"), ("klein", "keine Schrift unter 11 px"))

# Server im Speicher mit denselben Funktionen und Feldern wie mittel/community.js
SERVER = r"""(() => {
  const db = window.DB = {konto: null, frei: true, beruf: 'kfb', gruppen: [], posts: [], antworten: [], meldungen: [], gesendet: [], stoerung: 0};
  const f = (m, art) => Object.assign(Error(m), {art}); let n = 0; const id = () => 'id-' + (++n);
  const namen = {u1: 'Lukes', u2: 'Mia'};
  window.AP = {community: {
    CFG: {}, sitzung: async () => db.konto && {user: {id: db.konto}},
    anmeldenMitPasswort: async (m, p) => { if (p !== 'richtig') throw f('E-Mail-Adresse oder Passwort stimmen nicht.', 'zugang'); db.konto = 'u1' },
    abmelden: async () => { db.konto = null },
    profil: async () => db.ohneProfil ? null : {id: db.konto, anzeigename: namen[db.konto], rolle: 'azubi', beruf: db.beruf},
    profilAendern: async x => { Object.assign(db, x) }, beitraegeFrei: async () => db.frei,
    gruppen: async () => db.gruppen.filter(g => g.m.includes(db.konto)).map(g => ({...g, meine_rolle: g.m[0] === db.konto ? 'leitung' : 'mitglied'})),
    gruppeGruenden: async x => { const g = {id: id(), name: x.name, code: 'K7Q2M9XA', m: [db.konto]}; db.gruppen.push(g); return g.id },
    gruppeBeitreten: async c => { const g = db.gruppen.find(g => g.code === c); if (!g) throw f('Zu diesem Code gibt es keine Gruppe.', 'eingabe'); g.m.push(db.konto); return g.id },
    gruppeVerlassen: async i => { const g = db.gruppen.find(g => g.id === i); g.m = g.m.filter(x => x !== db.konto) },
    gruppenCode: async i => db.gruppen.find(g => g.id === i).code,
    mitglieder: async i => db.gruppen.find(g => g.id === i).m.map((u, k) => ({nutzer_id: u, rolle: k ? 'mitglied' : 'leitung', profil: {anzeigename: namen[u]}})),
    mitgliedEntfernen: async (i, u) => { const g = db.gruppen.find(g => g.id === i); g.m = g.m.filter(x => x !== u) },
    beitragSeite: async x => ({zeilen: db.posts.filter(p => p.gruppe_id === x.gruppe).map(p => ({...p, antworten: db.antworten.filter(a => a.beitrag_id === p.id).length, hilfreich_zahl: p.h.length, von_mir_hilfreich: p.h.includes(db.konto)})).reverse(), weiter: null}),
    neueVorgangskennung: () => crypto.randomUUID(),
    veroeffentlichen: async x => { db.gesendet.push(x); if (x.titel.length < 3) throw f('Der Titel braucht 3 bis 120 Zeichen.', 'eingabe');
      if (!db.posts.some(p => p.id === x.vorgang)) db.posts.push({id: x.vorgang, autor_id: db.konto, autor_name: namen[db.konto], gruppe_id: x.gruppe, art: x.art, titel: x.titel, text: x.text, lernfeld: x.lernfeld, kapitel: x.kapitel, beruf: db.beruf, erstellt_am: new Date().toISOString(), geloest: false, h: []});
      if (db.stoerung-- > 0) throw f('Wir konnten nicht prüfen, ob dein Beitrag veröffentlicht wurde.', 'unklar') },
    antworten: async i => db.antworten.filter(a => a.beitrag_id === i),
    antwortSchreiben: async (i, t, v) => { db.antworten.push({id: v, beitrag_id: i, autor_id: db.konto, autor: {anzeigename: namen[db.konto]}, text: t, beste: false, erstellt_am: new Date().toISOString()}) },
    besteAntwort: async (i, an) => { const a = db.antworten.find(a => a.id === i); a.beste = an; db.posts.find(p => p.id === a.beitrag_id).geloest = an },
    hilfreich: async (i, an) => { const p = db.posts.find(p => p.id === i); p.h = an ? [...p.h, db.konto] : p.h.filter(u => u !== db.konto) },
    beitragLoeschen: async i => { db.posts = db.posts.filter(p => p.id !== i) }, antwortLoeschen: async i => { db.antworten = db.antworten.filter(a => a.id !== i) },
    meldungSenden: async x => { db.meldungen.push(x) },
  }}
})()"""

baue()
dienst = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Still, directory=str(DOCS)))
threading.Thread(target=dienst.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{dienst.server_port}/edition-2/"
axe = os.environ.get("AXE_PFAD") and Path(os.environ["AXE_PFAD"]).read_text(encoding="utf-8")
AXE = "() => axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa']}).then(r => r.violations.map(v => v.id + ': ' + v.nodes[0].target + ' ' + (v.nodes[0].any[0]?.message || '')))"
STAND = "b => JSON.parse(localStorage.getItem('azubipass2-' + b))"

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME") or None)
    skript = []

    def neu(b=1440, h=950, simuliert=True, start=True, **mehr):
        k = browser.new_context(viewport={"width": b, "height": h}, reduced_motion="reduce", **mehr)
        if simuliert:
            k.route("**/mittel/community.js", lambda r: r.fulfill(body=SERVER, content_type="text/javascript"))
            k.route("**/sw.js", lambda r: r.abort())
        k.on("page", lambda s: s.on("pageerror", lambda e: skript.append(str(e))))
        s = k.new_page()
        if start:
            s.goto(URL)
            s.fill("#profileform [name=name]", "Lukes")
            s.select_option("#profileform [name=year]", "2")
            s.click("#profileform .primary")
        return s

    def stand(s, b="kfb"):
        return s.evaluate(STAND, b)

    # 1 · Alle Kapitel und Ansichten
    for geraet, b, h in (("Desktop", 1440, 950), ("Handy", 375, 812)):
        s = neu(b, h)
        summe, grund, a11y, zahl = {}, {}, [], 0

        def blick(wo):
            for was, n in s.evaluate(RUNDGANG).items():
                if n:
                    summe[was] = summe.get(was, 0) + int(n)
                    grund.setdefault(was, wo)
            if axe:
                if not s.evaluate("() => !!window.axe"):
                    s.evaluate(axe)
                a11y.extend(f"{wo} {v}" for v in s.evaluate(AXE))

        for v in ("home", "learn", "field/4", "practice", "exam", "community", "plan", "collection", "progress", "settings", "idea"):
            s.goto(URL + "#" + v)
            s.wait_for_timeout(250)
            blick(v)
        for beruf in ("kfb", "ik"):
            s.goto(URL + f"lernzettel.html#library~{beruf}")
            s.wait_for_function("b => window.Leser?.catalog[0].book === b", arg=beruf)
            for k in s.evaluate("() => Leser.catalog.map(k => k.id)"):
                s.evaluate("k => { Leser.show(Leser.all[k]); document.querySelectorAll('main details').forEach(d => d.open = true) }", k)
                s.wait_for_timeout(50)
                blick(k)
                zahl += 1
        pruefe(f"{geraet}: 161 Kapitel geladen", zahl == 161, zahl)
        for was, name in NAMEN:
            pruefe(f"{geraet}: {name}", was not in summe, f"{summe.get(was)}× ab {grund.get(was)}")
        if axe:
            pruefe(f"{geraet}: axe ohne Verstöße", not a11y, (len(a11y), a11y[:6]))
        s.context.close()

    # 2 · App und Lernzettel teilen den Lernstand
    s = neu()
    s.goto(URL + "#field/4")
    s.click('[data-a="chapter:lf4.html#k3"]')
    s.wait_for_selector("#p0")
    s.click('[data-do="day:11"]')
    pruefe("Praxisfall: Tag 11 kippt auf Angebot B", "B ist 10 € günstiger" in s.inner_text("#verdict"))
    s.click('[data-do="bookmark"]')
    s.click('[data-do="note:0"]')
    s.fill('textarea[data-memo="0"]', "Skonto vor Fracht")
    s.click('dialog [data-do="close"]')
    s.click('.part [data-do="done:0"]')
    s.locator("#q0 ~ textarea").fill("Meine Antwort")
    s.reload()
    s.wait_for_selector("#p0")
    pruefe("Merken, Notiz, Verstanden und Antwort überstehen Neuladen",
           "Gemerkt" in s.inner_text(".bookmarker") and "Skonto vor Fracht" in s.inner_text("#ink0")
           and "markieren" not in s.inner_text('[data-do="done:0"]') and s.locator("#q0 ~ textarea").input_value() == "Meine Antwort")
    s.goto(URL + "#collection")
    s.wait_for_timeout(200)
    t = s.inner_text("main")
    pruefe("Sammlung zeigt Lesezeichen, Notiz und Fortschritt", "Angebote vergleichen" in t and "Skonto vor Fracht" in t and "1/3 verstanden" in t, t[:300])
    s.goto(URL + "lernzettel.html#kfb-4-3")
    s.wait_for_selector(".rail")
    s.click('.rail [data-do="app:check"]')
    s.wait_for_selector(".work")
    pruefe("Wissenscheck startet aus dem Lernzettel", "Wissenscheck" in s.inner_text(".work"))

    def richtig(s):
        """Löst die angezeigte Aufgabe richtig."""
        q = s.evaluate("() => { const r = current(), q = question(r, r.i); return {kind: q.kind, ok: q.optionen?.findIndex(o => o.richtig), l: q.aufgaben?.map(a => a.loesung), v: q.value} }")
        if q["kind"] == "mc":
            s.click(f'[data-a="choose:{q["ok"]}"]')
        elif q["kind"] == "map":
            for i, l in enumerate(q["l"]):
                s.select_option(f'[data-map="{i}"]', l)
        else:
            s.fill("#amount", f'{q["v"]:.2f}'.replace(".", ","))
    while s.locator(".work").count():
        richtig(s)
        s.click('[data-a="verify"]')
        s.click('[data-a="next"]')
    pruefe("Alle Quizaufgaben richtig: Kapitel bestanden", s.evaluate("() => ready(S, M, 'lf4.html#k3')") and "100 %" in s.inner_text("main"))
    for weg, feld in (("einplanen", '#eventform [name=title]'), ("karte", '#ownform [name=frage]')):
        s.goto(URL + "lernzettel.html#kfb-4-3")
        s.wait_for_selector(".rail")
        s.click(f'.rail [data-do="app:{weg}"]')
        s.wait_for_selector(feld)
        pruefe(f"Lernzettel → {weg} mit Kapitel", "lf4.html#k3" in [s.locator(x).input_value() for x in ("#eventform [name=key]", "#ownform [name=zu]") if s.locator(x).count()])
        s.click('dialog [data-a="close"]')

    # Frisches Profil für den Wechsel zwischen Leser und Training.
    for breite in (375, 1440):
        w = neu(b=breite)
        w.goto(URL + "lernzettel.html#kfb-4-5")
        w.fill("#q0 ~ textarea", "Liefertermin prüfen")
        w.locator(".self summary").first.click()
        w.click('[data-do="rate:0:again"]')
        w.fill("#q0 ~ textarea", "Liefertermin und Mahnung prüfen")
        w.reload()
        w.wait_for_selector("#q0")
        pruefe(f"{breite}: Vormerkung bleibt beim Bearbeiten", "Jetzt im Training" in w.locator(".self").first.inner_text())
        w.goto(URL + "#practice")
        w.wait_for_selector('[data-a="mode:due"]')
        pruefe(f"{breite}: genau eine Aufgabe, kein Fehler",
               "1 Aufgabe ist fällig" in w.inner_text('[data-a="mode:due"]')
               and "0 offene Fehler" in w.inner_text('[data-a="mode:weak"]'))
        w.click('[data-a="mode:due"]')
        w.wait_for_selector("#response")
        pruefe(f"{breite}: richtige Frage", "Voraussetzungen des Lieferungsverzugs" in w.inner_text(".work"))
        w.click('[data-a="flip"]')
        w.click('[data-a="rate:1"]')
        w.click('[data-a="next"]')
        w.wait_for_selector('[data-a="chapter:lf4.html#k5"]')
        w.goto(URL + "#practice")
        w.wait_for_selector('[data-a="mode:due"]')
        pruefe(f"{breite}: Wiederholung erledigt", "0 Aufgaben sind fällig" in w.inner_text('[data-a="mode:due"]'))
        w.goto(URL + "lernzettel.html#kfb-4-5")
        w.wait_for_selector("#q0")
        pruefe(f"{breite}: Selbsttest aktualisiert, Entwurf erhalten",
               "Als gewusst markiert" in w.locator(".self").first.inner_text()
               and w.locator("#q0 ~ textarea").input_value() == "Liefertermin und Mahnung prüfen")
        w.context.close()

    # Eigenständige Klausur mit einheitlichem Kapitel, auch im schmalen Layout.
    for breite in (375, 1440):
        w = neu(b=breite)
        w.goto(URL + "#exam")
        w.select_option("#paperform [name=scope]", "lf1")
        w.select_option("#paperform [name=chapter]", "lf1.html#k1")
        w.select_option("#paperform [name=minutes]", "15")
        w.click("#paperform [type=submit]")
        w.wait_for_selector(".sheetbody")
        run = stand(w)["exam"]
        pruefe(f"{breite}: Probeklausur aus eigenem Pool", run["format"] == "praxis-1" and len(run["ids"]) == 3)
        idx = w.evaluate("() => S.exam.ids.findIndex(id => Klausur.isText(Klausur.index(D.pruefung).get(id)))")
        w.click(f'[data-a="jump:{idx}"]')
        w.fill(".sheetbody textarea", "Eine Antwort zum dualen System")
        w.click('[data-a="markq"]')
        w.reload()
        w.wait_for_selector(".sheetbody textarea")
        pruefe(f"{breite}: Klausurentwurf und Deadline", w.input_value(".sheetbody textarea") == "Eine Antwort zum dualen System"
               and stand(w)["exam"]["end"] == run["end"] and idx in stand(w)["exam"]["marks"])
        pruefe(f"{breite}: Klausur passt", not w.evaluate("() => document.documentElement.scrollWidth > innerWidth"))
        w.click('.papernav [data-a="submit"]')
        w.click('dialog [data-a="confirm"]')
        w.wait_for_selector("#paperscore")
        pruefe(f"{breite}: Textwertung ausstehend", "vorläufig" in w.inner_text("#paperscore"))
        w.click(f'[data-a="paper-rate:{idx}:0"]')
        w.reload()
        w.wait_for_selector("#paperscore")
        pruefe(f"{breite}: Selbstbewertung gespeichert", "vorläufig" not in w.inner_text("#paperscore")
               and stand(w)["history"][0]["rubric"][str(idx)] == [0])
        w.click('[data-a="paper-missed"]')
        w.wait_for_selector(".sheetbody")
        w.evaluate("() => {S.exam.end = Date.now() - 1; tick()}")
        w.wait_for_selector("#paperscore")
        pruefe(f"{breite}: Ablauf im zweiten Versuch", "Zeit abgelaufen" in w.inner_text("#paperscore")
               and len(stand(w)["history"]) == 2 and stand(w)["exam"] is None)
        w.context.close()

    # 3 · Training, Klausur, Plan
    s.goto(URL + "#home")
    s.reload()
    s.goto(URL + "#practice")
    s.click('[data-a="mode:number"]')
    s.click('[data-a="office:0"]')
    for _ in range(5):
        richtig(s)
        s.click('[data-a="verify"]')
        s.click('[data-a="next"]')
    pruefe("Praxisbüro: alle fünf Rechnungen richtig", "5 von 5" in s.inner_text("main"), s.inner_text("main")[:200])
    s.goto(URL + "#exam")
    s.click(".kurztest summary")
    s.select_option("#examform [name=count]", "5")
    s.click("#examform .primary")
    s.wait_for_selector("#timer")
    for i in range(5):
        if i < 4:
            richtig(s)
            s.click('.work [data-a="next"]')
    s.reload()
    s.wait_for_selector("#timer")
    pruefe("Klausur übersteht Neuladen", s.locator(".gridnums .tint").count() == 4)
    s.click('[data-a="submit"] >> nth=0')
    s.click('dialog [data-a="confirm"]')
    pruefe("Klausur: 4 von 5, offene Aufgabe zählt als falsch", "4 von 5" in s.inner_text("main"), s.inner_text("main")[:200])
    s.goto(URL + "#plan")
    s.click('[data-a="auto"]')
    s.click('[data-a="addweek"]')
    pruefe("Wochenplan wird eingetragen", len(stand(s)["events"]) >= 1)
    s.keyboard.press("Control+k")
    s.fill("#query", "meldebestand")
    pruefe("Suche findet Kapitel und Begriff", "Kapitel" in s.inner_text("#matches") and "Meldebestand" in s.inner_text("#matches"))
    s.keyboard.press("Escape")

    # 4 · Zwei Tabs: kein stilles Überschreiben
    zwei = s.context.new_page()
    zwei.goto(URL + "lernzettel.html#kfb-4-1")
    zwei.wait_for_selector("#p0")
    drei = s.context.new_page()
    drei.goto(URL + "lernzettel.html#kfb-4-2")
    drei.wait_for_selector("#p0")
    zwei.click('.part [data-do="done:0"]')
    drei.click('.part [data-do="done:0"]')
    d = stand(drei)["leser"]["done"]
    pruefe("Zwei Lernzettel-Tabs: beide Stände bleiben", all(x in d for x in ("kfb-4-1p0", "kfb-4-2p0", "kfb-4-3p0")), d)
    s.wait_for_timeout(200)
    pruefe("Offene App meldet neueren Stand", "in einem anderen Tab geändert" in s.inner_text("dialog"))
    zwei.close()
    drei.close()
    s.reload()

    # 5 · Sicherung, Reset, Berufswechsel
    s.goto(URL + "#settings")
    s.wait_for_timeout(200)
    with s.expect_download() as dl:
        s.click('main [data-a="export"]')
    sicherung = Path(dl.value.path()).read_bytes()
    s.click('[data-a="reset"]')
    s.click('dialog [data-a="confirm"]')
    s.wait_for_timeout(500)
    pruefe("Zurücksetzen leert auch Notizen und Lesezeichen", not stand(s)["notes"] and not stand(s)["saved"] and not stand(s).get("leser"))
    s.goto(URL + "#settings")
    s.set_input_files("#file", {"name": "s.json", "mimeType": "application/json", "buffer": sicherung})
    s.click('dialog [data-a="confirm"]')
    s.wait_for_timeout(500)
    n = stand(s)
    pruefe("Sicherung stellt alles wieder her", n["notes"].get("lf4.html#k3") == "Skonto vor Fracht" and "kfb-4-3p0" in n["leser"]["done"] and len(n["history"]) == 3, list(n["notes"]))
    s.set_input_files("#file", {"name": "x.json", "mimeType": "application/json", "buffer": b'{"job":"kfb","state":{}}'})
    s.wait_for_timeout(200)
    pruefe("Ungültige Sicherung wird abgelehnt", "Ungültige Sicherung" in s.inner_text("#notice"))
    s.goto(URL + "lernzettel.html#kfb-4-3")
    s.wait_for_selector("#p0")
    s.click('[data-do="profession"]')
    s.click('dialog [data-do="book:ik"]')
    s.wait_for_function("() => window.Leser?.catalog[0].book === 'ik'")
    s.goto(URL + "#home")
    s.wait_for_timeout(300)
    pruefe("Berufswechsel im Lernzettel gilt in der App, Stände getrennt", "Industriekaufleute" in s.inner_text("main") and "Lukes" in s.inner_text("main") and not stand(s, "ik")["notes"] and stand(s)["notes"])
    s.context.close()

    # 6 · Rechenfelder und Handy-Grafiken
    s = neu()
    s.goto(URL + "lernzettel.html#kfb-11-3")
    s.wait_for_selector(".dl-regler input")
    feld = s.locator(".dl-regler input").first
    pruefe("Rechenfeld startet mit Komma", feld.input_value() == "4,5", feld.input_value())
    feld.fill("1.200,5")
    pruefe("Tausenderpunkt und Komma werden gelesen", "1.200,5 Std" in s.inner_text(".dl-legende"))
    s.goto(URL + "lernzettel.html#ik-6-1")
    s.wait_for_function("() => window.Leser?.catalog[0].book === 'ik'")
    s.set_viewport_size({"width": 375, "height": 812})
    s.wait_for_timeout(200)
    pruefe("Handy: alle Stufen sichtbar", s.evaluate("[...document.querySelectorAll('.stufe-btn')].length && [...document.querySelectorAll('.stufe-btn')].every(b => b.getBoundingClientRect().right <= innerWidth && b.scrollWidth <= b.clientWidth + 1)"))
    s.context.close()

    # 7 · Community (simulierter Server)
    s = neu()
    s.goto(URL + "lernzettel.html#kfb-4-3")
    s.wait_for_selector(".rail")
    s.click('.rail [data-do="ask:0"], .rail [data-do="ask"]')
    s.fill("dialog textarea", "Warum kommt die Fracht nach dem Skonto?")
    s.click('dialog [data-do="app:fragen"]')
    s.wait_for_selector('[data-social="login"]')
    pruefe("Frage aus dem Lernzettel ist vor der Anmeldung vorgemerkt", "vorgemerkt" in s.inner_text("#socialarea"))
    s.fill("[name=mail]", "a@b.de")
    s.fill("[name=password]", "falsch")
    s.click('[data-social="login"] .primary')
    pruefe("Falsches Passwort: klare Meldung", "stimmen nicht" in s.inner_text('[data-social="login"] [role=alert]'))
    s.evaluate("() => { DB.frei = false }")
    s.fill("[name=password]", "richtig")
    s.click('[data-social="login"] .primary')
    s.wait_for_function("() => document.querySelector('#socialarea').innerText.includes('noch nicht freigeschaltet')")
    s.evaluate("() => { DB.frei = true; return loadSocial() }")
    s.wait_for_selector('[data-a="soc-create"]')
    s.click('[data-a="soc-create"]')
    s.fill("dialog [name=name]", "Klasse B2")
    s.click("dialog .primary")
    s.wait_for_selector('dialog [data-social="post"]')
    pruefe("Nach dem Gründen geht die vorgemerkte Frage auf", s.input_value("dialog [name=title]") == "Warum kommt die Fracht nach dem Skonto?" and s.input_value("dialog [name=topic]") == "lf4.html#k3")
    s.fill("dialog [name=body]", "Ich hätte alles addiert. <b>fett</b>")
    s.evaluate("() => { DB.stoerung = 1 }")
    s.click("dialog .primary")
    s.wait_for_function("() => document.querySelector('dialog [role=alert]').textContent.includes('gefahrlos')")
    s.click("dialog .primary")
    s.wait_for_selector(".thread")
    pruefe("Unklarer Ausgang: erneutes Senden erzeugt keinen zweiten Beitrag", s.evaluate("() => DB.posts.length") == 1 and s.locator(".thread").count() == 1)
    g = s.evaluate("() => DB.gesendet[0]")
    pruefe("Beitrag trägt Lernfeld und Kapitel der Datenbank", (g["art"], g["lernfeld"], g["kapitel"]) == ("frage", "lf4", "k3"), g)
    pruefe("Text wird als Text gezeigt", "<b>fett</b>" in s.inner_text(".thread") and "Angebote vergleichen" in s.inner_text(".thread"))
    s.click('[data-a^="soc-compose:card"]')
    s.fill("dialog [name=title]", "Skonto?")
    s.fill("dialog [name=body]", "Nachlass bei schneller Zahlung")
    s.click("dialog .primary")
    s.wait_for_function("() => document.querySelectorAll('.thread').length === 2")
    pruefe("Lernkarte erscheint als Karte", "LERNKARTE" in s.inner_text(".thread >> nth=0").upper() and s.inner_text(".thread h3 >> nth=0") == "Skonto?")
    s.click('[data-a^="soc-copycard"]')
    s.click("dialog .primary")
    pruefe("Karte landet im eigenen Stapel", stand(s)["cards"][0]["frage"] == "Skonto?")
    # Zweite Person tritt bei und antwortet
    s.evaluate("() => { DB.konto = 'u2'; DB.gruppen[0].m.push('u2'); return loadSocial() }")
    frage = s.evaluate("() => DB.posts[0].id")
    s.click(f'[data-a="soc-like:{frage}"]')
    s.wait_for_selector(".liked")
    s.click(f'[data-a="soc-reply:{frage}"]')
    s.fill("dialog [name=body]", "Skonto gibt es nur auf die Ware.")
    s.click("dialog .primary")
    s.wait_for_selector(".reply")
    s.click(f'[data-a="soc-report:{frage}:beitrag"]')
    s.click("dialog .primary")
    s.wait_for_function("() => DB.meldungen.length === 1")
    pruefe("Hilfreich, Antwort und Meldung", s.evaluate("() => DB.posts[0].h.length === 1 && DB.antworten.length === 1 && DB.meldungen[0].art === 'beitrag'"))
    pruefe("Fremde Beiträge ohne Löschen-Knopf", s.locator(f'[data-a="soc-delete:{frage}:beitrag"]').count() == 0)
    s.evaluate("() => { DB.konto = 'u1'; return loadSocial() }")
    s.click('[data-a^="soc-best"]')
    s.wait_for_function("() => document.querySelector('#socialarea').innerText.includes('Beste Antwort')")
    if os.environ.get("BILD"):
        s.screenshot(path=os.environ["BILD"], full_page=True)
    pruefe("Beste Antwort markiert die Frage als gelöst", "GELÖST" in s.inner_text(f'[id="thread-{frage}"]').upper())
    if axe:
        s.evaluate(axe)
        v = s.evaluate(AXE)
        pruefe("Gruppe: axe ohne Verstöße", not v, v[:4])
    s.set_viewport_size({"width": 375, "height": 812})
    pruefe("Gruppe am Handy passt in die Breite", not s.evaluate("() => document.documentElement.scrollWidth > innerWidth"))
    s.set_viewport_size({"width": 1440, "height": 950})
    s.click('[data-a="soc-members"]')
    pruefe("Gruppencode und Mitglieder sichtbar", "K7Q2M9XA" in s.inner_text("dialog") and "Mia" in s.inner_text("dialog"))
    s.click('dialog [data-a^="soc-exclude"]')
    s.click('dialog [data-a="confirm"]')
    s.wait_for_function("() => DB.gruppen[0].m.length === 1")
    s.wait_for_timeout(200)
    s.click(f'[data-a="soc-delete:{frage}:beitrag"]')
    s.click('dialog [data-a="confirm"]')
    s.wait_for_function("() => document.querySelectorAll('.thread').length === 1")
    s.click('[data-a="soc-duel"]')
    s.fill("dialog [name=second]", "Mia")
    s.click("dialog .primary")
    for _ in range(2):
        s.click('[data-a="soc-play"]')
        for _ in range(5):
            s.click("dialog .choice >> nth=0")
    pruefe("Quizduell bis zur Auswertung", "Auswertung" in s.inner_text("dialog") and s.locator("dialog details").count() == 5)
    s.context.close()

    # 8 · Offline und Nachbarschaft zur bisherigen App (echte community.js, kein Server)
    s = neu(simuliert=False)
    s.context.route("**/*supabase.co/**", lambda r: r.abort())
    s.evaluate("() => navigator.serviceWorker.ready")
    s.wait_for_function("async () => (await caches.keys()).some(k => k.startsWith('ap-edition2-'))")
    s.evaluate("() => localStorage.setItem('azubipass:konto', 'alt')")
    s.reload()
    s.goto(URL + "#community")
    s.wait_for_selector('[data-social="login"]')
    pruefe("Echte Datenschicht lädt, ohne Sitzung kommt die Anmeldung", True)
    s.context.set_offline(True)
    s.goto(URL)
    s.wait_for_selector(".hero")
    s.goto(URL + "lernzettel.html#kfb-4-3")
    s.wait_for_selector("#p0")
    pruefe("Offline: App und Lernzettel öffnen", "Angebote vergleichen" in s.inner_text("h1"))
    pruefe("Lernstand der bisherigen App unberührt", s.evaluate("() => localStorage.getItem('azubipass:konto')") == "alt")
    s.context.close()
    pruefe("Keine Skriptfehler in allen Abläufen", not skript, skript[:4])
    browser.close()

print(f"\n{'alles in Ordnung' if not fehler else str(len(fehler)) + ' Fehler: ' + json.dumps(fehler, ensure_ascii=False)}")
sys.exit(bool(fehler))
