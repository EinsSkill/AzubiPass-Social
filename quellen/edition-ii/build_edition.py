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
                            "social.js", "logo.svg", "route.webp", "manifest.webmanifest")},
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
    return daten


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
