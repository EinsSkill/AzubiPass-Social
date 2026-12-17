#!/usr/bin/env python3
"""Baut die Edition II als zweite Variante nach docs/edition-2/.

Aufruf:  python quellen/edition-ii/build_edition.py
Danach unter <Seite>/edition-2/ erreichbar; die bisherige App bleibt unberührt.
Community und Anmeldung nutzt die Edition aus docs/mittel/ (build_app.py).
"""
import hashlib
import json
import shutil
from pathlib import Path

HIER = Path(__file__).resolve().parent
DOCS = HIER.parents[1] / "docs"
ZIEL = DOCS / "edition-2"
APP, LZ, SCHRIFTEN = HIER / "app", HIER / "lernzettel", HIER / "schriften"

KOPIEN = {
    **{n: APP / n for n in ("index.html", "style.css", "fonts.css", "icons.js", "engine.js", "app.js",
                            "klausur.js", "pruefung.js", "pruefung.css", "social.js", "logo.svg", "route.webp", "manifest.webmanifest")},
    "lernzettel.html": LZ / "vorlage.html", "lernzettel.css": LZ / "stil.css", "lernzettel.js": LZ / "leser.js",
    **{p.name: p for p in sorted(SCHRIFTEN.iterdir())},
    "icon192.png": DOCS / "mittel" / "symbol-v1-192.png", "icon512.png": DOCS / "mittel" / "symbol-v1-512.png",
}
GETEILT = ["../mittel/community.js", "../mittel/supabase.js"]


def inhalt(beruf):
    """Glossar und Vokabeln plus alle 13 Lernfelder in der Reihenfolge ihrer Nummer."""
    def lies(name):
        return json.loads((HIER / "data" / f"{name}.json").read_text(encoding="utf-8"))
    daten = {**lies(beruf), "lernfelder": [lies(f"{beruf}-{n}") for n in range(1, 14)]}
    # Neue Fälle nur im Check, Quiz und Duell. Im Lesetext bleibt die Lösung verborgen.
    faelle = {k: v for k, v in lies("transfer").items() if k.startswith(beruf + "-")}
    for lf in daten["lernfelder"]:
        for kapitel in lf["kapitel"]:
            key = f"{beruf}-{lf['nummer']}-{kapitel['nummer']}"
            if key in faelle:
                kapitel["quiz"].append(zusatzfrage(key, faelle.pop(key), kapitel, lf))
            if len(kapitel["quiz"]) < 2:
                raise ValueError(f"{key} hat zu wenige Quizaufgaben")
    if faelle:
        raise ValueError(f"Unbekannte Kapitel: {list(faelle)}")
    daten["pruefung"] = pruefungsbestand(beruf, daten["lernfelder"])
    return daten


def pruefungsbestand(beruf, felder):
    """Gemeinsamer Bestand aus build_app.py. Keine zweite Pflege der 532 Aufgaben."""
    quelle = DOCS / "mittel" / "aufgaben.json"
    pool = json.loads(quelle.read_text(encoding="utf-8"))
    kapitel = {k["schluessel"]: k["zu"] for k in pool["kapitel"] if k["beruf"] == beruf}
    ziele = {k["key"] for lf in felder for k in lf["kapitel"]}
    aufgaben = [q for q in pool["bausteine"] if q["beruf"] == beruf]
    for q in aufgaben:
        q["zu"] = kapitel[q["lernfeld"] + ":" + q["kapitel"]]
        # Dieselben Fallannahmen wie im korrigierten Lernzettel zu LF 4.
        if q["id"] == "lf4-k5-01":
            q["anzeige"][0]["inhalt"] += " Der Termin wurde vertraglich vereinbart. Der Lieferer hat die Verzögerung zu vertreten."
        elif q["id"] == "lf4-k5-02":
            q["anzeige"][0]["inhalt"] += " Gehen Sie davon aus, dass keine Ausnahme von der Fristsetzung vorliegt."
            q["erklaerung"] = "Die fällige Lieferung folgt aus dem Vertrag. Ersatzfähige Verzögerungsschäden setzen Verzug voraus. Für den Rücktritt ist hier eine erfolglos verstrichene angemessene Nachfrist nötig."
        elif q["id"] == "lf4-k5-03":
            q["erklaerung"] = "Prüfe, ob eine Nachfrist nötig ist. Im Regelfall muss eine angemessene Frist erfolglos verstreichen, bevor MAKEL den Rücktritt erklären kann."
    if {q["zu"] for q in aufgaben} != ziele or len({q["id"] for q in aufgaben}) != len(aufgaben):
        raise ValueError(f"{beruf}: Klausurabdeckung oder Aufgaben-IDs prüfen")
    return {"aufgaben": aufgaben, "kontenplan": pool["kontenplan"], "belege": pool["belege"]}


def zusatzfrage(key, fall, kapitel, lf):
    """IDs und Reihenfolge für laufende Runden und gespeicherte Ergebnisse stabil halten."""
    qid = f"transfer-{key}"
    texte = [fall["richtig"], *fall["alternativen"]]
    if len(texte) != 3 or len(set(texte)) != 3 or not all(texte):
        raise ValueError(f"Antworten in {key} prüfen")
    optionen = [
        {"id": f"{qid}-{i}", "text": text, "richtig": i == 0, "echo": fall["erklaerung"]}
        for i, text in enumerate(texte)
    ]
    # Auch im lokalen Duell soll die richtige Option nicht immer zuerst stehen.
    optionen.sort(key=lambda o: hashlib.sha256(o["id"].encode()).digest())
    return {
        "id": qid, "art": "check", "transfer": True, "beruf": lf["beruf"],
        "lernfeld": lf["id"], "kapitel": f"K{kapitel['nummer']} · {kapitel['titel']}",
        "zu": kapitel["key"], "frage": fall["frage"], "optionen": optionen,
    }


def baue(ziel=ZIEL):
    ziel.mkdir(parents=True, exist_ok=True)
    for alt in ziel.iterdir():
        alt.unlink()
    for name, quelle in KOPIEN.items():
        shutil.copyfile(quelle, ziel / name)
    for beruf in ("kfb", "ik"):
        (ziel / f"{beruf}.json").write_text(
            json.dumps(inhalt(beruf), ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="")
    dateien = ["./"] + [n for n in sorted(p.name for p in ziel.iterdir()) if not n.startswith("LIZENZ")] + GETEILT
    summe = hashlib.sha256()
    for n in dateien[1:]:
        summe.update(n.encode() + (ziel / n).read_bytes())
    sw = (APP / "sw.js").read_text(encoding="utf-8")
    sw = sw.replace("%%FASSUNG%%", summe.hexdigest()[:12]).replace("%%DATEIEN%%", json.dumps(dateien))
    (ziel / "sw.js").write_text(sw, encoding="utf-8", newline="")
    return ziel


if __name__ == "__main__":
    z = baue()
    print(f"{z} · {len(list(z.iterdir()))} Dateien · {sum(p.stat().st_size for p in z.iterdir()) / 1e6:.1f} MB")
