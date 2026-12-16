#!/usr/bin/env python3
"""Baut den Lernzettel-Leser der Edition II als eine eigenständige HTML-Datei.

Aufruf:  python quellen/edition-ii/build_lernzettel.py [Zieldatei]
Quellen: lernzettel/ (Vorlage, Stil, Schriften, Leser) und data/ (Inhalte).
"""
import base64
import json
import re
import sys
from pathlib import Path

HIER = Path(__file__).resolve().parent
LZ = HIER / "lernzettel"


def lies(name):
    return (LZ / name).read_text(encoding="utf-8")


def inhalte():
    """Alle Lernfelder je Beruf in der Reihenfolge ihrer Nummer."""
    return {
        beruf: [json.loads((HIER / "data" / f"{beruf}-{n}.json").read_text(encoding="utf-8"))
                for n in range(1, 14)]
        for beruf in ("kfb", "ik")
    }


def baue():
    def schrift(treffer):
        roh = (LZ / "schriften" / treffer.group(1)).read_bytes()
        return "url(data:font/woff2;base64," + base64.b64encode(roh).decode() + ")"

    stil = re.sub(r"url\(schriften/([\w.-]+)\)", schrift, lies("stil.css"))
    daten = json.dumps(inhalte(), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    html = lies("vorlage.html")
    for marke, text in (("%%STIL%%", stil), ("%%DATEN%%", daten), ("%%LESER%%", lies("leser.js"))):
        assert html.count(marke) == 1, marke
        html = html.replace(marke, text)
    return html


if __name__ == "__main__":
    ziel = Path(sys.argv[1]) if len(sys.argv) > 1 else HIER / "AzubiPass-Lernzettel.html"
    ziel.write_text(baue(), encoding="utf-8", newline="")
    print(f"{ziel} · {ziel.stat().st_size / 1e6:.1f} MB")
