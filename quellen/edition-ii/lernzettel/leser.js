const drawGraph=(()=>{
  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  /* Auszeichnungssyntax — dieselbe wie im Fließtext, hier für Texte, die erst
     im Browser entstehen (Karten, Suchtreffer, Grafikbeschriftungen). */
  function mk(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\{\{(?:begriff|par):[a-z0-9-]+\|(.+?)\}\}/g, "$1")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(?<!\w)\*(.+?)\*(?!\w)/g, "<em>$1</em>")
      .replace(/==(.+?)==/g, "<mark>$1</mark>");
  }

  function mkEl(tag, klasse, text) {
    var e = el(tag, klasse);
    e.innerHTML = mk(text);
    return e;
  }

  /* Zahl aus einem Eingabefeld — mit Komma.

     Am deutschen Handy tippt man „12,5". <input type=number> nimmt aber nur den
     Punkt und liefert dann einen leeren Wert: Der Rechner rechnet einfach nicht
     und niemand sieht, warum. Deshalb stehen die Rechenfelder auf type=text mit
     inputmode=decimal — Zahlentastatur, aber wir lesen selbst. */
  function zahl(feld, ersatz) {
    /* Deutsche Schreibweise: Punkt trennt Tausender, Komma die Nachkommastellen.
       Ein einzelner Punkt wie in 4.5 gilt weiter als Dezimalzeichen. */
    var roh = String(feld && feld.value != null ? feld.value : "").trim();
    if (roh.indexOf(",") >= 0 || /^-?\d{1,3}(\.\d{3})+$/.test(roh)) roh = roh.replace(/\./g, "");
    roh = roh.replace(",", ".");
    var n = parseFloat(roh);
    return isNaN(n) ? (ersatz === undefined ? 0 : ersatz) : n;
  }

  /* Macht aus einem Zahlenfeld eines, das Komma versteht. */
  function kommafeld(input, schritt) {
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    if (schritt) input.dataset.schritt = schritt;
    return input;
  }
const AP={zahl,kommafeld};
  var eur = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
  var geld = function (n) { return eur.format(Math.round(n * 100) / 100) + " €"; };

  /* Sichtbare Beschriftung und Eingabefeld der Fachgrafiken gehören zusammen
     (for/id, WCAG H44). Die Nummer zählt seitenweit weiter, auch beim
     Zurücksetzen einer Grafik — so entstehen nie doppelte IDs. */
  var feldNummer = 0;
  function verbinde(label, input) {
    var id = "ap-feld-" + (++feldNummer);
    input.id = id;
    label.htmlFor = id;
  }
  function zuruecksetzknopf(wrap) {
    if (wrap.querySelector(".sig-zurueck")) return;
    var b = mkEl("button", "sig-zurueck", "Zurücksetzen");
    b.type = "button";
    var titel = wrap.querySelector("h4");
    b.setAttribute("aria-label",
      "Grafik zurücksetzen" + (titel ? ": " + titel.textContent : ""));
    b.addEventListener("click", function () {
      baueGrafik(wrap);
      b.focus();
    });
    wrap.insertBefore(b, wrap.querySelector(".buehne"));
  }

  function baueGrafik(wrap) {
    var daten = JSON.parse(wrap.querySelector("script[type='application/json']").textContent);
    var buehne = wrap.querySelector(".buehne");
    buehne.innerHTML = "";
    zuruecksetzknopf(wrap);
    var bauer = {
      "stufen": gStufen,
      "veraenderung": gVeraenderung,
      "t-konto": gTKonto,
      "kette": gKette,
      "kalkulationsleiter": gLeiter,
      "vergleich": gVergleich,
      "organigramm": gOrganigramm,
      "kreislauf": gKreislauf,
      "staffel": gStaffel,
      "brief": gBrief,
      "lagerkurve": gLagerkurve,
      "matrix": gMatrix,
      "liquiditaet": gLiquiditaet,
      "breakeven": gBreakeven,
      "durchlauf": gDurchlauf,
      "balkenplan": gBalkenplan,
      "epk": gEpk,
      "pauschale": gPauschale,
      "bestellmenge": gBestellmenge
    }[daten.variante];
    if (bauer) bauer(buehne, daten);
    else buehne.appendChild(mkEl("p", "echo", "Bauteil „" + daten.variante + "“ ist noch nicht gebaut."));
    buehne.querySelectorAll("input[inputmode='decimal']").forEach(function (i) {
      i.value = i.value.replace(".", ",");   /* Startwerte kommen als JS-Zahl */
    });
  }

  function wahlLeiste(buehne, texte, beim) {
    var leiste = el("div", "wahl");
    texte.forEach(function (t, i) {
      var b = el("button", null, t);
      b.addEventListener("click", function () {
        leiste.querySelectorAll("button").forEach(function (x) { x.classList.remove("an"); });
        b.classList.add("an");
        beim(i);
      });
      leiste.appendChild(b);
    });
    buehne.appendChild(leiste);
    return leiste;
  }

  /* ---------- 1 · Stufen (Inventur → Inventar → Bilanz) ---------- */

  function gStufen(buehne, d) {
    var tabs = el("div", "stufen");
    var koerper = el("div");
    d.stufen.forEach(function (s, i) {
      var b = el("button", "stufe-btn" + (i === 0 ? " an" : ""));
      b.appendChild(el("b", null, "Stufe " + (i + 1)));
      b.appendChild(document.createTextNode(s.name));
      b.addEventListener("click", function () {
        tabs.querySelectorAll("button").forEach(function (x) { x.classList.remove("an"); });
        b.classList.add("an");
        zeichne(i);
      });
      tabs.appendChild(b);
    });
    buehne.appendChild(tabs);
    buehne.appendChild(koerper);

    function zeichne(i) {
      var s = d.stufen[i];
      koerper.innerHTML = "";
      koerper.appendChild(mkEl("p", "szene-text", s.text));

      if (s.darstellung === "zaehlen") {
        var g = el("div", "zaehl");
        s.posten.forEach(function (p, k) {
          var box = el("div", "posten");
          box.style.animationDelay = (k * .09) + "s";
          var tick = el("span", "tick");
          tick.style.animationDelay = (k * .09 + .3) + "s";
          box.appendChild(tick);
          box.appendChild(document.createTextNode(p.name));
          box.appendChild(el("span", "wert", eur.format(p.wert)));
          g.appendChild(box);
        });
        koerper.appendChild(g);

      } else if (s.darstellung === "verzeichnis") {
        var l = el("div", "liste"), z = 0;
        function zeile(name, wert, klasse) {
          var r = el("div", "zeile" + (klasse ? " " + klasse : ""));
          r.style.animationDelay = (z++ * .07) + "s";
          r.appendChild(el("span", null, name));
          r.appendChild(el("span", null, wert === null ? "" : geld(wert)));
          l.appendChild(r);
        }
        s.gruppen.forEach(function (g) {
          zeile(g.titel, null, "gruppe");
          g.posten.forEach(function (p) { zeile(p.name, p.wert); });
          zeile(g.summe.name, g.summe.wert, "summe");
        });
        zeile(s.ergebnis.name, s.ergebnis.wert, "summe");
        koerper.appendChild(l);

      } else if (s.darstellung === "bilanz-rechner") {
        rechnerBilanz(koerper, s);
      }
    }
    zeichne(0);
  }

  function rechnerBilanz(koerper, s) {
    var regler = el("div", "regler");
    var felder = {};
    s.eingaben.forEach(function (e) {
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, e.label));
      var i = document.createElement("input");
      AP.kommafeld(i); i.step = "5000"; i.min = "0"; i.value = e.start;
      f.appendChild(i);
      verbinde(lab, i);
      felder[e.id] = { input: i, seite: e.seite };
      regler.appendChild(f);
    });
    koerper.appendChild(regler);

    var bil = el("div", "bilanz");
    var aktiva = el("div"), passiva = el("div");
    aktiva.appendChild(el("div", "saeule-kopf", "Aktiva · Mittelverwendung"));
    passiva.appendChild(el("div", "saeule-kopf", "Passiva · Mittelherkunft"));
    var sA = el("div", "saeule"), sP = el("div", "saeule");
    aktiva.appendChild(sA); passiva.appendChild(sP);
    bil.appendChild(aktiva); bil.appendChild(passiva);
    koerper.appendChild(bil);

    var waage = el("div", "waage");
    var wl = el("span"), wm = el("span", null, "="), wr = el("span");
    waage.appendChild(wl); waage.appendChild(wm); waage.appendChild(wr);
    koerper.appendChild(waage);

    var warn = el("p", "echo");
    warn.style.display = "none";
    koerper.appendChild(warn);

    function balkenBauen(saeule, teile) {
      saeule.innerHTML = "";
      var summe = teile.reduce(function (a, t) { return a + Math.max(t.wert, 0); }, 0);
      teile.forEach(function (t, i) {
        var b = el("div", "block f" + (i + 1));
        b.appendChild(el("span", null, t.name));
        b.appendChild(el("span", "b-wert", geld(t.wert)));
        saeule.appendChild(b);
        requestAnimationFrame(function () {
          b.style.height = (gesamt > 0 ? Math.max(t.wert, 0) / gesamt * 200 : 0) + "px";
        });
      });
      return summe;
    }

    var gesamt = 0;
    function rechne() {
      var v = {};
      Object.keys(felder).forEach(function (k) {
        var n = AP.zahl(felder[k].input, NaN);
        v[k] = isNaN(n) || n < 0 ? 0 : n;
      });
      var akt = s.eingaben.filter(function (e) { return e.seite === "aktiva"; });
      var pas = s.eingaben.filter(function (e) { return e.seite === "passiva"; });
      var vermoegen = akt.reduce(function (a, e) { return a + v[e.id]; }, 0);
      var schulden = pas.reduce(function (a, e) { return a + v[e.id]; }, 0);
      var ek = vermoegen - schulden;
      gesamt = Math.max(vermoegen, schulden);

      var linkeSeite = akt.map(function (e) { return { name: e.label, wert: v[e.id] }; });
      if (ek < 0) linkeSeite.push({ name: "Nicht durch EK gedeckter Fehlbetrag", wert: -ek });
      balkenBauen(sA, linkeSeite);
      balkenBauen(sP, [{ name: "Eigenkapital", wert: Math.max(ek, 0) },
                       { name: "Fremdkapital", wert: schulden }]);

      wl.textContent = "Aktiva " + geld(gesamt);
      wr.textContent = geld(gesamt) + " Passiva";
      if (ek < 0) { warn.innerHTML = mk(s.hinweis_negativ); warn.style.display = ""; }
      else warn.style.display = "none";
    }

    Object.keys(felder).forEach(function (k) {
      felder[k].input.addEventListener("input", rechne);
    });
    rechne();
  }

  /* ---------- 2 · Bilanzveränderungen ---------- */

  /* Aktiva in Grüntönen, Passiva in Goldtönen — die Seite ist an der Farbe erkennbar */
  var TON = {
    aktiva:  ["#2A5A44", "#356B52", "#3B7358", "#4D8D6E"],
    passiva: ["#CFA829", "#B8931F", "#B08D22", "#8A6D14"]
  };

  function saeuleZeichnen(saeule, rest, posten, gesamt, seite, bewegt) {
    saeule.innerHTML = "";
    rest.innerHTML = "";
    posten.forEach(function (p, i) {
      var px = gesamt > 0 ? Math.max(p.wert, 0) / gesamt * 250 : 0;
      var b = el("div", "blk" + (bewegt.indexOf(p.id) >= 0 ? " bewegt" : ""));
      b.style.background = TON[seite][i % TON[seite].length];
      b.style.color = seite === "passiva" ? "#0E2517" : "var(--creme)";
      /* Beschriftung nur, wenn sie hineinpasst — sonst unter die Säule */
      if (px >= 38) {
        b.appendChild(el("span", "blk-name", p.name));
        b.appendChild(el("span", "blk-wert", geld(p.wert)));
      } else if (px >= 21) {
        b.appendChild(el("span", "blk-eng", p.name + " · " + geld(p.wert)));
      } else {
        var z = el("div", "rest-zeile");
        z.appendChild(el("i", null, ""));
        z.querySelector("i").style.background = TON[seite][i % TON[seite].length];
        z.appendChild(el("span", null, p.name + " · " + geld(p.wert)));
        rest.appendChild(z);
      }
      saeule.appendChild(b);
      requestAnimationFrame(function () { b.style.height = px + "px"; });
    });
  }

  function gVeraenderung(buehne, d) {
    var bil = el("div", "bilanz");
    var aktiva = el("div"), passiva = el("div");
    aktiva.appendChild(el("div", "saeule-kopf", "Aktiva"));
    passiva.appendChild(el("div", "saeule-kopf", "Passiva"));
    var sA = el("div", "saeule"), sP = el("div", "saeule");
    var rA = el("div", "saeule-rest"), rP = el("div", "saeule-rest");
    aktiva.appendChild(sA); aktiva.appendChild(rA);
    passiva.appendChild(sP); passiva.appendChild(rP);
    bil.appendChild(aktiva); bil.appendChild(passiva);

    var waage = el("div", "waage");
    var wl = el("span"), wr = el("span");
    waage.appendChild(wl); waage.appendChild(el("span", null, "=")); waage.appendChild(wr);

    var art = el("p", "art-marke");
    var echo = el("p", "echo");

    var stand = JSON.parse(JSON.stringify(d.ausgang));
    var bewegt = [];

    var leiste = wahlLeiste(buehne,
      d.vorfaelle.map(function (v) { return v.text; }).concat(["Ausgangsbilanz"]),
      function (i) {
        stand = JSON.parse(JSON.stringify(d.ausgang));
        if (i < d.vorfaelle.length) {
          var v = d.vorfaelle[i];
          bewegt = v.bewegungen.map(function (x) { return x.posten; });
          v.bewegungen.forEach(function (x) {
            ["aktiva", "passiva"].forEach(function (seite) {
              stand[seite].forEach(function (p) { if (p.id === x.posten) p.wert += x.delta; });
            });
          });
          art.textContent = v.art;
          echo.innerHTML = mk(v.echo);
        } else {
          bewegt = [];
          art.textContent = "Ausgangsbilanz";
          echo.textContent = "";
        }
        zeichne();
      });
    leiste.lastElementChild.classList.add("zurueck");

    buehne.appendChild(bil);
    buehne.appendChild(waage);
    buehne.appendChild(art);
    buehne.appendChild(echo);

    function zeichne() {
      var sa = stand.aktiva.reduce(function (a, p) { return a + p.wert; }, 0);
      var sp = stand.passiva.reduce(function (a, p) { return a + p.wert; }, 0);
      var g = Math.max(sa, sp);
      saeuleZeichnen(sA, rA, stand.aktiva, g, "aktiva", bewegt);
      saeuleZeichnen(sP, rP, stand.passiva, g, "passiva", bewegt);
      wl.textContent = "Aktiva " + geld(sa);
      wr.textContent = geld(sp) + " Passiva";
    }

    art.textContent = "Ausgangsbilanz";
    zeichne();
  }

  /* ---------- 3 · T-Konten ---------- */

  function gTKonto(buehne, d) {
    var satz = el("p", "satz");
    var gitter = el("div", "konten");
    var echo = el("p", "echo");

    var kontenEl = {};
    d.konten.forEach(function (k) {
      var box = el("div", "tk");
      box.appendChild(el("div", "tk-name", k.name));
      var koerper = el("div", "tk-koerper");
      var links = el("div", "tk-seite"), rechts = el("div", "tk-seite");
      links.appendChild(el("div", "tk-kopf", "Soll"));
      rechts.appendChild(el("div", "tk-kopf", "Haben"));
      koerper.appendChild(links); koerper.appendChild(rechts);
      box.appendChild(koerper);
      gitter.appendChild(box);
      kontenEl[k.id] = { box: box, soll: links, haben: rechts, art: k.art, ab: k.ab };
    });

    function grundstellung() {
      d.konten.forEach(function (k) {
        var e = kontenEl[k.id];
        e.box.classList.remove("beteiligt");
        e.soll.innerHTML = '<div class="tk-kopf">Soll</div>';
        e.haben.innerHTML = '<div class="tk-kopf">Haben</div>';
        if (k.ab) {
          var seite = (k.art === "aktiv" || k.art === "aufwand") ? e.soll : e.haben;
          seite.appendChild(el("div", "tk-pos", "AB " + eur.format(k.ab)));
        }
      });
    }

    wahlLeiste(buehne, d.vorfaelle.map(function (v) { return v.text; }), function (i) {
      var v = d.vorfaelle[i];
      grundstellung();
      satz.textContent = v.satz;
      echo.innerHTML = mk(v.echo);
      [["soll", v.soll], ["haben", v.haben]].forEach(function (paar) {
        paar[1].forEach(function (b) {
          var e = kontenEl[b.konto];
          if (!e) return;
          e.box.classList.add("beteiligt");
          e[paar[0]].appendChild(el("div", "tk-pos neu", eur.format(b.betrag)));
        });
      });
    });

    buehne.appendChild(satz);
    buehne.appendChild(gitter);
    buehne.appendChild(echo);
    grundstellung();
    satz.textContent = "Wähle oben einen Geschäftsvorfall.";
  }

  /* ---------- 4 · Abschlusskette ---------- */

  /* Gesamtaudit A06: Jede Stufe hat einen echten Knopf – mit Tab erreichbar,
     Enter/Leertaste wie Klick, aria-expanded sagt, ob sie offen ist. Noch
     gesperrte Stufen bleiben erreichbar, melden sich aber als nicht
     verfügbar (aria-disabled), damit man weiß, dass es weitergeht. */
  var aufNr = 0;
  function gKette(buehne, d) {
    var kette = el("div", "kette");
    var frei = 1;
    var knoepfe = [];
    d.schritte.forEach(function (s, i) {
      var g = el("div", "kglied" + (i === 0 ? " frei" : ""));
      g.appendChild(el("div", "knr", String(s.nr)));
      var rechts = el("div");
      var k = el("button", "kkopf");
      k.type = "button";
      k.appendChild(mkEl("span", "ktitel", s.titel));
      k.appendChild(mkEl("span", "ksatz", s.satz));
      var text = mkEl("div", "ktext", s.text);
      text.id = "ap-auf-" + (++aufNr);
      text.setAttribute("aria-hidden", "true");
      k.setAttribute("aria-controls", text.id);
      k.setAttribute("aria-expanded", "false");
      if (i !== 0) k.setAttribute("aria-disabled", "true");
      rechts.appendChild(k);
      rechts.appendChild(text);
      g.appendChild(rechts);
      knoepfe.push(k);
      g.addEventListener("click", function () {
        if (!g.classList.contains("frei")) return;
        var offen = g.classList.toggle("offen");
        k.setAttribute("aria-expanded", offen ? "true" : "false");
        text.setAttribute("aria-hidden", offen ? "false" : "true");
        if (i + 1 === frei && frei < d.schritte.length) {
          kette.children[frei].classList.add("frei");
          knoepfe[frei].removeAttribute("aria-disabled");
          frei++;
        }
      });
      kette.appendChild(g);
    });
    buehne.appendChild(kette);
  }

  /* ---------- 5 · Kalkulationsleiter ---------- */

  function gLeiter(buehne, d) {
    var leiter = el("div", "leiter");
    var startInput, saetze = {};
    var einheit = d.einheit || "\u20AC";
    function zeigeWert(w) {
      return einheit === "\u20AC" ? geld(w)
        : eur.format(Math.round(w * 100) / 100) + " " + einheit;
    }

    var spalten = el("div", "lz lz-spalten");
    spalten.appendChild(el("div", null, ""));
    spalten.appendChild(el("div", null, d.spaltenkopf || "Satz"));
    spalten.appendChild(el("div", null, "Ergebnis"));
    leiter.appendChild(spalten);

    var zStart = el("div", "lz lzkopf");
    zStart.appendChild(el("div", "lz-name", d.start.name));
    zStart.appendChild(el("div", "lz-eingabe"));
    var wStart = el("div", "lz-wert");
    startInput = document.createElement("input");
    AP.kommafeld(startInput); startInput.value = d.start.wert;
    startInput.setAttribute("aria-label", d.start.name);
    wStart.appendChild(startInput);
    zStart.appendChild(wStart);
    leiter.appendChild(zStart);

    d.stufen.forEach(function (s, i) {
      var letzte = i === d.stufen.length - 1;
      var z = el("div", "lz" + (s.marke ? " marke" : "") + (letzte ? " ende" : ""));
      z.appendChild(el("div", "lz-name", s.ergebnis));
      var mitte = el("div", "lz-eingabe");
      var absolut = s.art === "zuschlag-absolut";
      var ip = document.createElement("input");
      AP.kommafeld(ip);
      ip.step = absolut ? "1" : "0.1";
      ip.value = absolut ? s.betrag : s.satz;
      ip.setAttribute("aria-label", s.name);
      mitte.appendChild(ip);
      mitte.appendChild(el("span", "lz-einheit", absolut ? einheit : "%"));
      saetze[s.id] = ip;
      z.appendChild(mitte);
      z.appendChild(el("div", "lz-wert", "—"));
      z.dataset.stufe = s.id;
      leiter.appendChild(z);
    });
    buehne.appendChild(leiter);

    function rechne() {
      var wert = AP.zahl(startInput, 0);
      var basiswerte = { __start: wert };
      var abzuege = {};
      d.stufen.forEach(function (s) {
        var p = AP.zahl(saetze[s.id], 0);
        var vorher = wert;
        if (s.art === "abzug") { abzuege[s.id] = wert * p / 100; wert -= abzuege[s.id]; }
        else if (s.art === "abzug-vom-start") { abzuege[s.id] = basiswerte.__start * p / 100; wert -= abzuege[s.id]; }
        else if (s.art === "abzug-von") { abzuege[s.id] = (abzuege[s.basis] || 0) * p / 100; wert -= abzuege[s.id]; }
        else if (s.art === "zuschlag-absolut") { wert += p; }
        else if (s.art === "aufschlag") { wert += wert * p / 100; }
        else if (s.art === "im-hundert") { wert = p < 100 ? wert / (1 - p / 100) : vorher; }
        leiter.querySelector('[data-stufe="' + s.id + '"] .lz-wert').textContent = zeigeWert(wert);
      });
    }

    startInput.addEventListener("input", rechne);
    Object.keys(saetze).forEach(function (k) {
      saetze[k].addEventListener("input", rechne);
    });
    rechne();
  }

  /* ---------- 10 · Geschäftsbrief ---------- */

  function gBrief(buehne, d) {
    var NSB = "http://www.w3.org/2000/svg";
    var B = 210, H = 297;                       // Seitenmaße in Millimetern
    var svg = document.createElementNS(NSB, "svg");
    svg.setAttribute("viewBox", "-22 -6 " + (B + 30) + " " + (H + 12));
    svg.setAttribute("class", "brief-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Aufbau eines Geschäftsbriefs nach DIN 5008");

    var blatt = document.createElementNS(NSB, "rect");
    blatt.setAttribute("x", 0); blatt.setAttribute("y", 0);
    blatt.setAttribute("width", B); blatt.setAttribute("height", H);
    blatt.setAttribute("class", "brief-blatt");
    svg.appendChild(blatt);

    var notiz = el("div", "brief-notiz");
    var felder = {};

    d.zonen.forEach(function (z) {
      var g = document.createElementNS(NSB, "g");
      g.setAttribute("class", "brief-zone" + (z.art ? " " + z.art : ""));
      g.setAttribute("tabindex", "0");
      var r = document.createElementNS(NSB, "rect");
      r.setAttribute("x", z.x); r.setAttribute("y", z.y);
      r.setAttribute("width", z.b); r.setAttribute("height", z.h);
      g.appendChild(r);
      var t = document.createElementNS(NSB, "text");
      t.setAttribute("x", z.x + 3);
      t.setAttribute("y", z.y + Math.min(z.h / 2 + 2.2, 7));
      t.textContent = z.name;
      g.appendChild(t);
      svg.appendChild(g);
      felder[z.id] = g;

      function waehlen() {
        Object.keys(felder).forEach(function (k) { felder[k].classList.remove("an"); });
        g.classList.add("an");
        notiz.innerHTML = "<b>" + z.name + "</b> " + mk(z.notiz || "");
      }
      g.addEventListener("click", waehlen);
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); waehlen(); }
      });
    });

    /* Maßlinien am linken Rand */
    (d.masse || []).forEach(function (m) {
      var l = document.createElementNS(NSB, "path");
      l.setAttribute("d", "M-16 " + m.bei + "H-3");
      l.setAttribute("class", "brief-mass");
      svg.appendChild(l);
      var t = document.createElementNS(NSB, "text");
      t.setAttribute("x", -17); t.setAttribute("y", m.bei + 2.4);
      t.setAttribute("text-anchor", "end");
      t.setAttribute("class", "brief-masstext");
      t.textContent = m.text;
      svg.appendChild(t);
    });

    buehne.appendChild(svg);
    notiz.innerHTML = mk("Klick auf einen Bereich des Briefs.");
    buehne.appendChild(notiz);
  }

  /* ---------- 11 · Lagerkurve ----------
     Der Sägezahn. Bestand fällt gleichmäßig, springt bei Lieferung hoch.
     Der Meldebestand ist keine willkürliche Zahl, sondern genau der Punkt,
     an dem der Vorrat noch für die Lieferzeit reicht — das sieht man erst,
     wenn man die Lieferzeit verschiebt und die Linie mitwandert.            */

  function gLagerkurve(buehne, d) {
    var NSL = "http://www.w3.org/2000/svg";
    var e = d.eingaben;
    var regler = el("div", "staffel-regler");
    var felder = {};

    ["verbrauch", "lieferzeit", "mindest", "menge"].forEach(function (schl) {
      if (!e[schl]) return;
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, e[schl].label));
      var i = document.createElement("input");
      AP.kommafeld(i);
      i.min = e[schl].min; i.max = e[schl].max; i.step = e[schl].schritt || 1;
      i.value = e[schl].start;
      f.appendChild(i);
      verbinde(lab, i);
      regler.appendChild(f);
      felder[schl] = i;
    });
    buehne.appendChild(regler);

    var huelle = el("div", "lager-buehne weit");
    buehne.appendChild(huelle);
    var ergebnis = el("div", "lager-ergebnis");
    buehne.appendChild(ergebnis);

    var B = 620, H = 260, LI = 58, RE = 14, OB = 18, UN = 34;

    function zahl(i, fallback) {
      var v = AP.zahl(i, NaN);
      return isNaN(v) || v < 0 ? fallback : v;
    }

    function zeichne() {
      var verbrauch = Math.max(1, zahl(felder.verbrauch, 50));
      var lieferzeit = Math.max(0, zahl(felder.lieferzeit, 5));
      var mindest = zahl(felder.mindest, 100);
      var menge = Math.max(1, zahl(felder.menge, 1000));

      var meldebestand = verbrauch * lieferzeit + mindest;
      var hoechst = mindest + menge;
      var tageProZyklus = menge / verbrauch;
      var tageGesamt = tageProZyklus * 2.6;

      huelle.innerHTML = "";
      var svg = document.createElementNS(NSL, "svg");
      svg.setAttribute("viewBox", "0 0 " + B + " " + H);
      svg.setAttribute("class", "lager-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label",
        "Lagerbestand über die Zeit. Meldebestand " + Math.round(meldebestand) + " Stück.");

      var obenWert = Math.max(hoechst, meldebestand) * 1.12;
      function x(tag) { return LI + (tag / tageGesamt) * (B - LI - RE); }
      function y(wert) { return OB + (1 - wert / obenWert) * (H - OB - UN); }

      function linie(wert, klasse, text) {
        var l = document.createElementNS(NSL, "line");
        l.setAttribute("x1", LI); l.setAttribute("x2", B - RE);
        l.setAttribute("y1", y(wert)); l.setAttribute("y2", y(wert));
        l.setAttribute("class", klasse);
        svg.appendChild(l);
        var t = document.createElementNS(NSL, "text");
        t.setAttribute("x", LI - 6); t.setAttribute("y", y(wert) + 3.5);
        t.setAttribute("text-anchor", "end");
        t.setAttribute("class", klasse + "-schrift");
        t.textContent = text;
        svg.appendChild(t);
      }

      // Achsen
      var achse = document.createElementNS(NSL, "path");
      achse.setAttribute("d", "M" + LI + " " + OB + "V" + y(0) + "H" + (B - RE));
      achse.setAttribute("class", "lager-achse");
      svg.appendChild(achse);

      linie(mindest, "lager-mindest", "Mindest");
      linie(meldebestand, "lager-melde", "Melde");
      linie(hoechst, "lager-hoechst", "Höchst");

      // Sägezahn
      var punkte = [], tag = 0, bestand = hoechst;
      punkte.push([0, hoechst]);
      while (tag < tageGesamt) {
        var bisMindest = (bestand - mindest) / verbrauch;
        if (tag + bisMindest >= tageGesamt) {
          punkte.push([tageGesamt, bestand - (tageGesamt - tag) * verbrauch]);
          break;
        }
        tag += bisMindest;
        punkte.push([tag, mindest]);
        bestand = hoechst;
        punkte.push([tag, hoechst]);
      }
      var zug = document.createElementNS(NSL, "path");
      zug.setAttribute("d", punkte.map(function (p, i) {
        return (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1);
      }).join(""));
      zug.setAttribute("class", "lager-zug");
      svg.appendChild(zug);

      // Lieferzeit-Fenster im ersten Zyklus
      var tMelde = (hoechst - meldebestand) / verbrauch;
      if (tMelde >= 0 && tMelde <= tageGesamt) {
        var band = document.createElementNS(NSL, "rect");
        band.setAttribute("x", x(tMelde));
        band.setAttribute("y", OB);
        band.setAttribute("width", Math.max(0, x(tMelde + lieferzeit) - x(tMelde)));
        band.setAttribute("height", y(0) - OB);
        band.setAttribute("class", "lager-band");
        svg.insertBefore(band, svg.firstChild);

        var marke = document.createElementNS(NSL, "circle");
        marke.setAttribute("cx", x(tMelde)); marke.setAttribute("cy", y(meldebestand));
        marke.setAttribute("r", 4.5);
        marke.setAttribute("class", "lager-punkt");
        svg.appendChild(marke);

        var bt = document.createElementNS(NSL, "text");
        bt.setAttribute("x", x(tMelde) + 7);
        bt.setAttribute("y", OB + 13);
        bt.setAttribute("class", "lager-bandschrift");
        bt.textContent = "Lieferzeit " + lieferzeit + " Tage";
        svg.appendChild(bt);
      }

      var zeit = document.createElementNS(NSL, "text");
      zeit.setAttribute("x", B - RE); zeit.setAttribute("y", H - 10);
      zeit.setAttribute("text-anchor", "end");
      zeit.setAttribute("class", "lager-achsschrift");
      zeit.textContent = "Zeit in Tagen";
      svg.appendChild(zeit);

      huelle.appendChild(svg);

      ergebnis.innerHTML = "";
      var rechnung = el("div", "lager-rechnung");
      rechnung.innerHTML = "Meldebestand = " + verbrauch + " × " + lieferzeit +
        " + " + Math.round(mindest) + " = <b>" + Math.round(meldebestand) + " Stück</b>";
      ergebnis.appendChild(rechnung);

      if (meldebestand >= hoechst) {
        ergebnis.appendChild(mkEl("p", "lager-warnung",
          "Der Meldebestand liegt über dem Höchstbestand: Die Lieferzeit ist länger, " +
          "als die Bestellmenge reicht. Du müsstest nachbestellen, bevor die vorige " +
          "Lieferung da ist. **Bestellmenge erhöhen oder Lieferzeit verkürzen.**"));
      }
    }

    Object.keys(felder).forEach(function (k) {
      felder[k].addEventListener("input", zeichne);
    });
    zeichne();
  }

  /* ---------- 12 · Entscheidungsmatrix ----------
     Zwei Achsen, vier Felder, Aufgaben einsortieren. Gebaut für Eisenhower,
     aber nicht darauf festgelegt — die Achsen und Felder kommen aus den Daten.

     Bewusst per Klick statt Ziehen: Das funktioniert am Handy zuverlässig
     und lässt sich mit der Tastatur bedienen.                                */

  function gMatrix(buehne, d) {
    var offen = d.aufgaben.map(function (a, i) { return i; });
    var gewaehlt = null;
    var richtig = 0;

    var kopf = el("div", "mx-kopf");
    var zaehler = el("span", "mx-zahl");
    zaehler.innerHTML = "<b>0</b>/" + d.aufgaben.length + " richtig";
    kopf.appendChild(el("span", null, "Aufgabe wählen, dann Feld anklicken"));
    kopf.appendChild(zaehler);
    buehne.appendChild(kopf);

    var stapel = el("div", "mx-stapel");
    buehne.appendChild(stapel);

    var raster = el("div", "mx-raster");
    var yAchse = el("div", "mx-achse-y", d.achsen.y);
    var xAchse = el("div", "mx-achse-x", d.achsen.x);
    raster.appendChild(yAchse);

    var netz = el("div", "mx-netz");
    var felder = {};
    d.felder.forEach(function (f) {
      var k = el("button", "mx-feld");
      k.setAttribute("type", "button");
      k.style.gridColumn = (f.x ? 2 : 1);
      k.style.gridRow = (f.y ? 1 : 2);
      k.appendChild(el("span", "mx-feld-name", f.name));
      var korb = el("div", "mx-korb");
      k.appendChild(korb);
      k.addEventListener("click", function () { ablegen(f, korb); });
      netz.appendChild(k);
      felder[f.id] = { knopf: k, korb: korb, daten: f };
    });
    raster.appendChild(netz);
    raster.appendChild(xAchse);
    buehne.appendChild(raster);

    var echo = el("p", "mx-echo");
    buehne.appendChild(echo);

    function zeichneStapel() {
      stapel.innerHTML = "";
      if (!offen.length) {
        stapel.appendChild(el("div", "mx-fertig",
          "Alle Aufgaben einsortiert — " + richtig + " von " + d.aufgaben.length + " richtig."));
        return;
      }
      offen.forEach(function (i) {
        var a = d.aufgaben[i];
        var chip = el("button", "mx-chip" + (gewaehlt === i ? " an" : ""), a.text);
        chip.setAttribute("type", "button");
        chip.addEventListener("click", function () {
          gewaehlt = (gewaehlt === i ? null : i);
          zeichneStapel();
        });
        stapel.appendChild(chip);
      });
    }

    function ablegen(f, korb) {
      if (gewaehlt === null) {
        echo.textContent = "Wähle zuerst eine Aufgabe oben aus.";
        echo.className = "mx-echo da";
        return;
      }
      var i = gewaehlt;
      var a = d.aufgaben[i];
      var passt = a.feld === f.id;
      if (passt) richtig++;

      var karte = el("div", "mx-abgelegt" + (passt ? " gut" : " schlecht"), a.text);
      var ziel = passt ? korb : felder[a.feld].korb;
      if (!passt) karte.title = "gehört hierher";
      ziel.appendChild(karte);

      echo.innerHTML = "";
      echo.appendChild(mkEl("span", null,
        (passt ? "**Richtig.** " : "**Gehört ins Feld „" + felder[a.feld].daten.name + "\".** ") + a.echo));
      echo.className = "mx-echo da " + (passt ? "gut" : "schlecht");

      offen = offen.filter(function (x) { return x !== i; });
      gewaehlt = null;
      zaehler.querySelector("b").textContent = richtig;
      zeichneStapel();
    }

    zeichneStapel();
  }

  /* ---------- 13 · Liquiditätsverlauf ----------
     Monatsbalken plus Bestandslinie. Der Lerneffekt steckt im Regler für das
     Zahlungsziel: Der Gewinn bleibt gleich, der Bestand kippt trotzdem ins
     Minus. Genau daran scheitern Betriebe — nicht an fehlendem Ertrag.       */

  function gLiquiditaet(buehne, d) {
    var NSQ = "http://www.w3.org/2000/svg";
    var regler = el("div", "staffel-regler");
    var felder = {};

    [["start", d.eingaben.start], ["ziel", d.eingaben.ziel]].forEach(function (paar) {
      if (!paar[1]) return;
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, paar[1].label));
      var i = document.createElement("input");
      AP.kommafeld(i);
      i.min = paar[1].min; i.max = paar[1].max; i.step = paar[1].schritt || 1;
      i.value = paar[1].start;
      f.appendChild(i);
      verbinde(lab, i);
      regler.appendChild(f);
      felder[paar[0]] = i;
    });
    buehne.appendChild(regler);

    var huelle = el("div", "liq-buehne weit");
    buehne.appendChild(huelle);
    var ergebnis = el("div", "liq-ergebnis");
    buehne.appendChild(ergebnis);

    var B = 620, H = 250, LI = 62, RE = 12, OB = 16, UN = 40;

    function zeichne() {
      var start = AP.zahl(felder.start, 0);
      var verzug = felder.ziel ? (parseInt(felder.ziel.value, 10) || 0) : 0;
      // Ein voller Monat Verzug schiebt eine Einzahlung nach hinten
      var schub = Math.round(verzug / 30);

      var bestand = start, verlauf = [], tiefster = start, tiefMonat = -1;
      d.monate.forEach(function (m, i) {
        var quelle = i - schub;
        var ein = quelle >= 0 ? d.monate[quelle].ein : 0;
        bestand += ein - m.aus;
        verlauf.push({ name: m.name, ein: ein, aus: m.aus, bestand: bestand });
        if (bestand < tiefster) { tiefster = bestand; tiefMonat = i; }
      });

      var werte = verlauf.map(function (v) { return v.bestand; }).concat([0, start]);
      var max = Math.max.apply(null, werte), min = Math.min.apply(null, werte);
      var spanne = (max - min) || 1;
      var oben = max + spanne * 0.15, unten = min - spanne * 0.15;

      function x(i) { return LI + (i + 0.5) * ((B - LI - RE) / verlauf.length); }
      function y(w) { return OB + (1 - (w - unten) / (oben - unten)) * (H - OB - UN); }

      huelle.innerHTML = "";
      var svg = document.createElementNS(NSQ, "svg");
      svg.setAttribute("viewBox", "0 0 " + B + " " + H);
      svg.setAttribute("class", "liq-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Liquiditätsverlauf über " + verlauf.length +
        " Monate, tiefster Stand " + Math.round(tiefster) + " Euro.");

      // Nulllinie
      var null0 = document.createElementNS(NSQ, "line");
      null0.setAttribute("x1", LI); null0.setAttribute("x2", B - RE);
      null0.setAttribute("y1", y(0)); null0.setAttribute("y2", y(0));
      null0.setAttribute("class", "liq-null");
      svg.appendChild(null0);
      var nt = document.createElementNS(NSQ, "text");
      nt.setAttribute("x", LI - 6); nt.setAttribute("y", y(0) + 3.5);
      nt.setAttribute("text-anchor", "end");
      nt.setAttribute("class", "liq-nullschrift");
      nt.textContent = "0 €";
      svg.appendChild(nt);

      var breite = (B - LI - RE) / verlauf.length * 0.44;
      verlauf.forEach(function (v, i) {
        var hoch = document.createElementNS(NSQ, "rect");
        var oben2 = Math.min(y(v.bestand), y(0));
        hoch.setAttribute("x", x(i) - breite / 2);
        hoch.setAttribute("y", oben2);
        hoch.setAttribute("width", breite);
        hoch.setAttribute("height", Math.abs(y(v.bestand) - y(0)));
        hoch.setAttribute("class", "liq-balken" + (v.bestand < 0 ? " minus" : ""));
        svg.appendChild(hoch);

        var mt = document.createElementNS(NSQ, "text");
        mt.setAttribute("x", x(i)); mt.setAttribute("y", H - 22);
        mt.setAttribute("text-anchor", "middle");
        mt.setAttribute("class", "liq-monat");
        mt.textContent = v.name;
        svg.appendChild(mt);

        var wt = document.createElementNS(NSQ, "text");
        wt.setAttribute("x", x(i));
        wt.setAttribute("y", v.bestand < 0 ? y(0) - 5 : oben2 - 5);
        wt.setAttribute("text-anchor", "middle");
        wt.setAttribute("class", "liq-wert" + (v.bestand < 0 ? " minus" : ""));
        wt.textContent = Math.round(v.bestand / 100) / 10 + "k";
        svg.appendChild(wt);
      });

      huelle.appendChild(svg);

      ergebnis.innerHTML = "";
      var summeEin = verlauf.reduce(function (s, v) { return s + v.ein; }, 0);
      var summeAus = verlauf.reduce(function (s, v) { return s + v.aus; }, 0);
      var gesamtEin = d.monate.reduce(function (s, m) { return s + m.ein; }, 0);
      var spaeter = gesamtEin - summeEin;

      var zeile = el("div", "liq-rechnung");
      zeile.innerHTML = "Einzahlungen im Zeitraum " + geld(summeEin) +
        " · Auszahlungen " + geld(summeAus) +
        " · tiefster Stand <b>" + geld(tiefster) + "</b>";
      ergebnis.appendChild(zeile);

      if (spaeter > 0) {
        // Wichtig fürs Verständnis: Das Geld ist nicht weg, es liegt hinter dem Fenster
        ergebnis.appendChild(mkEl("p", "liq-hinweis",
          "Durch die Verschiebung fallen " + geld(spaeter) + " hinter den geplanten " +
          "Zeitraum. Verloren ist davon nichts — der Betrieb sieht das Geld nur " +
          "später, und genau deshalb muss der Plan weit genug reichen."));
      }

      if (tiefster < 0) {
        ergebnis.appendChild(mkEl("p", "liq-warnung",
          "Im Monat **" + verlauf[tiefMonat].name + "** fehlen " + geld(-tiefster) +
          ". Der Betrieb ist nicht unrentabel — er ist **illiquid**. Nötig ist eine " +
          "Kreditlinie in dieser Höhe, ein kürzeres Zahlungsziel oder eine gestreckte Auszahlung."));
      } else {
        ergebnis.appendChild(mkEl("p", "liq-gut",
          "Der Bestand bleibt durchgehend positiv. Zahlungsfähigkeit ist gesichert."));
      }
    }

    Object.keys(felder).forEach(function (k) {
      felder[k].addEventListener("input", zeichne);
    });
    zeichne();
  }

  /* ---------- 14 · Break-Even ----------
     Erlös- und Kostengerade, dazu der Schnittpunkt. Der Lerneffekt: Nur die
     Fixkosten verschieben die Menge stark — am Preis zu drehen wirkt anders
     als an den variablen Kosten, obwohl beides "einen Euro" ausmacht.        */

  function gBreakeven(buehne, d) {
    var NSB2 = "http://www.w3.org/2000/svg";
    var regler = el("div", "staffel-regler");
    var felder = {};

    ["fix", "var", "preis"].forEach(function (schl) {
      if (!d.eingaben[schl]) return;
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, d.eingaben[schl].label));
      var i = document.createElement("input");
      AP.kommafeld(i);
      i.min = d.eingaben[schl].min; i.max = d.eingaben[schl].max;
      i.step = d.eingaben[schl].schritt || 1;
      i.value = d.eingaben[schl].start;
      f.appendChild(i);
      verbinde(lab, i);
      regler.appendChild(f);
      felder[schl] = i;
    });
    buehne.appendChild(regler);

    var huelle = el("div", "be-buehne weit");
    buehne.appendChild(huelle);
    var ergebnis = el("div", "be-ergebnis");
    buehne.appendChild(ergebnis);

    var B = 620, H = 260, LI = 66, RE = 14, OB = 18, UN = 34;

    function zeichne() {
      var fix = Math.max(0, AP.zahl(felder.fix, 0));
      var vari = Math.max(0, AP.zahl(felder["var"], 0));
      var preis = Math.max(0, AP.zahl(felder.preis, 0));

      var db = preis - vari;                       // Deckungsbeitrag je Stück
      var menge = db > 0 ? fix / db : null;
      var maxMenge = menge ? Math.ceil(menge * 1.8 / 50) * 50 : 1000;
      var maxWert = Math.max(preis * maxMenge, fix + vari * maxMenge) * 1.05 || 1;

      function x(m) { return LI + (m / maxMenge) * (B - LI - RE); }
      function y(w) { return OB + (1 - w / maxWert) * (H - OB - UN); }

      huelle.innerHTML = "";
      var svg = document.createElementNS(NSB2, "svg");
      svg.setAttribute("viewBox", "0 0 " + B + " " + H);
      svg.setAttribute("class", "be-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", menge
        ? "Break-Even bei " + Math.ceil(menge) + " Stück."
        : "Kein Break-Even: Der Preis deckt die variablen Kosten nicht.");

      var achse = document.createElementNS(NSB2, "path");
      achse.setAttribute("d", "M" + LI + " " + OB + "V" + y(0) + "H" + (B - RE));
      achse.setAttribute("class", "be-achse");
      svg.appendChild(achse);

      function gerade(x1, y1, x2, y2, klasse) {
        var l = document.createElementNS(NSB2, "line");
        l.setAttribute("x1", x1); l.setAttribute("y1", y1);
        l.setAttribute("x2", x2); l.setAttribute("y2", y2);
        l.setAttribute("class", klasse);
        svg.appendChild(l);
      }
      function schrift(px, py, text, klasse, anker) {
        var t = document.createElementNS(NSB2, "text");
        t.setAttribute("x", px); t.setAttribute("y", py);
        if (anker) t.setAttribute("text-anchor", anker);
        t.setAttribute("class", klasse);
        t.textContent = text;
        svg.appendChild(t);
      }

      // Gewinnfläche rechts vom Schnittpunkt
      if (menge && menge < maxMenge) {
        var flaeche = document.createElementNS(NSB2, "polygon");
        flaeche.setAttribute("points", [
          x(menge) + "," + y(preis * menge),
          x(maxMenge) + "," + y(preis * maxMenge),
          x(maxMenge) + "," + y(fix + vari * maxMenge)
        ].join(" "));
        flaeche.setAttribute("class", "be-gewinn");
        svg.appendChild(flaeche);
      }

      gerade(x(0), y(fix), x(maxMenge), y(fix), "be-fix");
      schrift(LI - 6, y(fix) + 3.5, "Fixkosten", "be-fixschrift", "end");

      gerade(x(0), y(fix), x(maxMenge), y(fix + vari * maxMenge), "be-kosten");
      schrift(x(maxMenge) - 4, y(fix + vari * maxMenge) - 6, "Gesamtkosten", "be-kostenschrift", "end");

      gerade(x(0), y(0), x(maxMenge), y(preis * maxMenge), "be-erloes");
      schrift(x(maxMenge) - 4, y(preis * maxMenge) + 14, "Erlöse", "be-erloesschrift", "end");

      if (menge && menge <= maxMenge) {
        var punkt = document.createElementNS(NSB2, "circle");
        punkt.setAttribute("cx", x(menge)); punkt.setAttribute("cy", y(preis * menge));
        punkt.setAttribute("r", 5);
        punkt.setAttribute("class", "be-punkt");
        svg.appendChild(punkt);
        gerade(x(menge), y(preis * menge), x(menge), y(0), "be-lot");
        schrift(x(menge), H - 12, Math.ceil(menge) + " Stück", "be-punktschrift", "middle");
      }

      huelle.appendChild(svg);

      ergebnis.innerHTML = "";
      if (db <= 0) {
        ergebnis.appendChild(mkEl("p", "be-warnung",
          "Der Preis deckt nicht einmal die variablen Kosten. Der Deckungsbeitrag ist " +
          geld(db) + " je Stück — **jedes verkaufte Stück vergrößert den Verlust.** " +
          "Hier hilft keine Menge, nur ein höherer Preis oder niedrigere variable Kosten."));
        return;
      }
      var zeile = el("div", "be-rechnung");
      zeile.innerHTML = "Deckungsbeitrag " + geld(db) + " je Stück · Break-Even = " +
        geld(fix) + " ÷ " + geld(db) + " = <b>" + Math.ceil(menge) + " Stück</b>";
      ergebnis.appendChild(zeile);
      ergebnis.appendChild(mkEl("p", "be-hinweis",
        "Ab dem " + (Math.ceil(menge) + 1) + ". Stück verdient jedes weitere " +
        geld(db) + " — die Fixkosten sind dann bereits gedeckt."));
    }

    Object.keys(felder).forEach(function (k) {
      felder[k].addEventListener("input", zeichne);
    });
    zeichne();
  }

  /* ---------- 15 · Durchlaufzeit ----------
     Ein Balken, in Abschnitte zerlegt. Die Erkenntnis, die jeden überrascht:
     Der Anteil echter Bearbeitung ist winzig. Wer den Prozess beschleunigen
     will, muss an die Liegezeiten — nicht an die Leute.                      */

  function gDurchlauf(buehne, d) {
    var kopf = el("div", "dl-kopf");
    kopf.appendChild(el("span", null, "Werte anpassen und den Flussgrad beobachten"));
    buehne.appendChild(kopf);

    var regler = el("div", "dl-regler");
    var felder = [];
    d.abschnitte.forEach(function (a, i) {
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, a.name + " (" + d.einheit + ")"));
      var inp = document.createElement("input");
      AP.kommafeld(inp); inp.min = "0";
      inp.value = a.wert;
      f.appendChild(inp);
      verbinde(lab, inp);
      regler.appendChild(f);
      felder.push(inp);
    });
    buehne.appendChild(regler);

    var balken = el("div", "dl-balken");
    balken.setAttribute("role", "img");
    buehne.appendChild(balken);
    var legende = el("div", "dl-legende");
    buehne.appendChild(legende);
    var ergebnis = el("div", "dl-ergebnis");
    buehne.appendChild(ergebnis);

    function zeichne() {
      var werte = felder.map(function (i) { return Math.max(0, AP.zahl(i, 0)); });
      var gesamt = werte.reduce(function (s, w) { return s + w; }, 0);
      if (!gesamt) gesamt = 1;

      balken.innerHTML = "";
      legende.innerHTML = "";
      d.abschnitte.forEach(function (a, i) {
        var anteil = werte[i] / gesamt * 100;
        var teil = el("div", "dl-teil " + a.art);
        teil.style.width = anteil + "%";
        if (anteil >= 8) teil.appendChild(el("span", null, Math.round(anteil) + " %"));
        teil.title = a.name + ": " + eur.format(werte[i]) + " " + d.einheit;
        balken.appendChild(teil);

        var l = el("div", "dl-eintrag");
        l.appendChild(el("span", "dl-punkt " + a.art));
        l.appendChild(el("span", "dl-name", a.name));
        l.appendChild(el("span", "dl-wert", eur.format(werte[i]) + " " + d.einheit));
        legende.appendChild(l);
      });
      balken.setAttribute("aria-label",
        "Durchlaufzeit " + eur.format(gesamt) + " " + d.einheit + ", davon " +
        eur.format(werte[0]) + " " + d.einheit + " Bearbeitung.");

      var wert = werte.reduce(function (s, w, i) {
        return s + (d.abschnitte[i].art === "wert" ? w : 0);
      }, 0);
      var flussgrad = wert / gesamt * 100;

      ergebnis.innerHTML = "";
      var zeile = el("div", "dl-rechnung");
      zeile.innerHTML = "Durchlaufzeit " + eur.format(Math.round(gesamt * 10) / 10) + " " + d.einheit +
        " · davon wertschöpfend " + eur.format(Math.round(wert * 10) / 10) + " " + d.einheit +
        " · Flussgrad <b>" + eur.format(Math.round(flussgrad * 10) / 10) + " %</b>";
      ergebnis.appendChild(zeile);

      ergebnis.appendChild(mkEl("p", "dl-hinweis", flussgrad < 25
        ? "Über **" + Math.round(100 - flussgrad) + " %** der Durchlaufzeit wird nicht gearbeitet, " +
          "sondern gewartet, transportiert oder geprüft. Wer schneller werden will, kürzt hier — " +
          "nicht bei der Bearbeitung."
        : "Ein Flussgrad in dieser Höhe ist für Büroprozesse ungewöhnlich hoch. Prüfe, ob wirklich " +
          "alle Liege- und Transportzeiten erfasst sind — sie werden regelmäßig unterschätzt."));
    }

    felder.forEach(function (i) { i.addEventListener("input", zeichne); });
    zeichne();
  }

  /* ---------- 17 · Ereignisgesteuerte Prozesskette ----------
     Ereignisse als Sechsecke, Funktionen als abgerundete Rechtecke,
     Konnektoren als Kreise; Organisationseinheit optional als Oval an der
     Funktion. Ein Zweig teilt sich nach einem Konnektor in nebeneinander
     liegende Wege. Jedes Element erklärt sich auf Klick; der Ablauf steht
     zusätzlich als Text für Bildschirmleser bereit.                        */

  function gEpk(buehne, d) {
    var ARTNAME = { ereignis: "Ereignis", funktion: "Funktion", xor: "Konnektor XOR",
                    und: "Konnektor UND", oder: "Konnektor ODER" };
    var KSYM = { xor: "XOR", und: "∧", oder: "∨" };
    var info = el("div", "epk-info");
    info.setAttribute("aria-live", "polite");
    var alle = [];
    function knoten(e) {
      var konn = KSYM[e.art];
      var b = el("button", "epk-k epk-" + e.art);
      b.type = "button";
      if (konn) {
        b.appendChild(el("span", "epk-sym", KSYM[e.art]));
        b.setAttribute("aria-label", ARTNAME[e.art]);
      } else {
        b.appendChild(mkEl("span", "epk-text", e.text));
      }
      var zeile = el("div", "epk-zeile");
      zeile.appendChild(b);
      if (e.stelle) {
        zeile.appendChild(el("span", "epk-stelle", e.stelle));
      }
      b.addEventListener("click", function () {
        alle.forEach(function (x) { x.classList.remove("an"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("an"); b.setAttribute("aria-pressed", "true");
        info.innerHTML = "";
        info.appendChild(el("span", "epk-info-art", ARTNAME[e.art]));
        info.appendChild(mkEl("p", null, e.erklaerung || e.text || ""));
      });
      b.setAttribute("aria-pressed", "false");
      alle.push(b);
      return zeile;
    }
    function spalte(liste, kl) {
      var s = el("div", "epk-spalte" + (kl ? " " + kl : ""));
      liste.forEach(function (e) { s.appendChild(knoten(e)); });
      return s;
    }
    var bild = el("div", "epk");
    bild.appendChild(spalte(d.folge));
    if (d.zweige && d.zweige.length) {
      var z = el("div", "epk-zweige");
      z.style.setProperty("--epk-n", d.zweige.length);
      d.zweige.forEach(function (w, i) {
        var sp = spalte(w, "epk-weg");
        sp.setAttribute("role", "group");
        sp.setAttribute("aria-label", (d.wegnamen && d.wegnamen[i]) || "Weg " + (i + 1));
        z.appendChild(sp);
      });
      bild.appendChild(z);
    }
    buehne.appendChild(bild);
    var leg = el("div", "epk-legende");
    [["ereignis", "Ereignis: Zustand"], ["funktion", "Funktion: Tätigkeit"],
     ["xor", "Konnektor"], ["stelle", "Organisationseinheit"]].forEach(function (p) {
      var l = el("span", "epk-leg");
      l.appendChild(el("span", "epk-mini epk-mini-" + p[0]));
      l.appendChild(el("span", null, p[1]));
      leg.appendChild(l);
    });
    buehne.appendChild(leg);
    info.appendChild(mkEl("p", "epk-hinweis", d.hinweis || "Element anklicken, um es zu erklären."));
    buehne.appendChild(info);
    if (d.konvention) buehne.appendChild(mkEl("p", "epk-konvention", d.konvention));
  }

  /* ---------- 18 · Verpflegungspauschale mit Mahlzeitenkürzung ----------
     Tagesart wählen, gestellte Mahlzeiten anhaken. Gekürzt wird immer
     mit festen Anteilen des vollen Tagessatzes; die Pauschale wird nie
     negativ. Beträge kommen aus den Daten (Stand im Text belegt).          */

  /* ---------- Optimale Bestellmenge ----------
     Drei Kurven über der Bestellmenge: Bestellkosten fallen, Lagerkosten
     steigen, die Summe hat ein flaches Minimum. Achsen mit Einheiten, die
     Modellannahmen stehen sichtbar daneben — das Ergebnis ist ein Richtwert. */

  function gBestellmenge(buehne, d) {
    var NSB3 = "http://www.w3.org/2000/svg";
    var regler = el("div", "staffel-regler");
    var felder = {};
    ["bedarf", "bestellkosten", "lagerkosten"].forEach(function (schl) {
      if (!d.eingaben[schl]) return;
      var f = el("div", "feld");
      var lab = f.appendChild(el("label", null, d.eingaben[schl].label));
      var i = document.createElement("input");
      AP.kommafeld(i);
      i.min = d.eingaben[schl].min; i.max = d.eingaben[schl].max;
      i.step = d.eingaben[schl].schritt || 1;
      i.value = d.eingaben[schl].start;
      f.appendChild(i);
      verbinde(lab, i);
      regler.appendChild(f);
      felder[schl] = i;
    });
    buehne.appendChild(regler);

    var huelle = el("div", "be-buehne weit");
    buehne.appendChild(huelle);
    var ergebnis = el("div", "be-ergebnis");
    ergebnis.setAttribute("aria-live", "polite");
    buehne.appendChild(ergebnis);
    if (d.annahmen && d.annahmen.length) {
      var box = el("div", "bm-annahmen");
      box.appendChild(el("p", "bm-annahmen-kopf", "Modellannahmen"));
      var ul = document.createElement("ul");
      d.annahmen.forEach(function (a) { ul.appendChild(mkEl("li", null, a)); });
      box.appendChild(ul);
      buehne.appendChild(box);
    }

    var B = 620, H = 280, LI = 70, RE = 16, OB = 18, UN = 46;
    function zahlText(n) { return Math.round(n).toLocaleString("de-DE"); }

    function zeichne() {
      var J = Math.max(0, AP.zahl(felder.bedarf, 0));
      var K = Math.max(0, AP.zahl(felder.bestellkosten, 0));
      var L = Math.max(0, AP.zahl(felder.lagerkosten, 0));
      huelle.innerHTML = ""; ergebnis.innerHTML = "";
      if (!(J > 0 && K > 0 && L > 0)) {
        ergebnis.appendChild(mkEl("p", "be-warnung",
          "Alle drei Werte müssen größer als null sein — sonst gibt es keinen Ausgleich zwischen Bestell- und Lagerkosten."));
        return;
      }
      var qs = Math.sqrt(2 * J * K / L);
      var maxQ = Math.max(qs * 2.6, 10);
      function bestell(q) { return J / q * K; }
      function lager(q) { return q / 2 * L; }
      var maxWert = Math.max(lager(maxQ) + bestell(maxQ), bestell(qs) * 2) * 1.6;
      // Kurven erst dort beginnen lassen, wo sie ins Bild passen — kein Abschneiden am oberen Rand
      var minQ = Math.max(maxQ / 40, J * K / (maxWert * 0.98));
      function x(q) { return LI + (q / maxQ) * (B - LI - RE); }
      function y(w) { return OB + (1 - Math.min(w, maxWert) / maxWert) * (H - OB - UN); }

      var svg = document.createElementNS(NSB3, "svg");
      svg.setAttribute("viewBox", "0 0 " + B + " " + H);
      svg.setAttribute("class", "be-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Kostenkurven über der Bestellmenge. Die Gesamtkosten sind bei etwa " +
        zahlText(qs) + " Stück am niedrigsten; dort sind Bestell- und Lagerkosten gleich hoch.");

      function pfad(fn, klasse) {
        var d2 = "", n = 120;
        for (var k = 0; k <= n; k++) {
          var q = minQ + (maxQ - minQ) * k / n;
          if (fn(q) > maxWert) continue;
          d2 += (d2 ? "L" : "M") + x(q).toFixed(1) + " " + y(fn(q)).toFixed(1);
        }
        var p2 = document.createElementNS(NSB3, "path");
        p2.setAttribute("d", d2); p2.setAttribute("class", klasse);
        svg.appendChild(p2);
      }
      function schrift(px, py, text, klasse, anker) {
        var t = document.createElementNS(NSB3, "text");
        t.setAttribute("x", px); t.setAttribute("y", py);
        if (anker) t.setAttribute("text-anchor", anker);
        t.setAttribute("class", klasse);
        t.textContent = text;
        svg.appendChild(t);
      }
      var achse = document.createElementNS(NSB3, "path");
      achse.setAttribute("d", "M" + LI + " " + OB + "V" + y(0) + "H" + (B - RE));
      achse.setAttribute("class", "be-achse");
      svg.appendChild(achse);
      schrift(LI - 8, OB + 4, "€/Jahr", "be-fixschrift", "end");
      schrift(B - RE, H - 8, "Bestellmenge in Stück", "be-fixschrift", "end");
      schrift(LI, y(0) + 16, "0", "be-fixschrift", "middle");

      var lagerStart = minQ; minQ = maxQ / 200;
      pfad(lager, "bm-lager");
      minQ = lagerStart;
      pfad(bestell, "bm-bestell");
      pfad(function (q) { return bestell(q) + lager(q); }, "be-kosten");
      schrift(x(maxQ) - 4, y(lager(maxQ)) + 18, "Lagerkosten", "bm-lagerschrift", "end");
      schrift(x(maxQ) - 4, y(bestell(maxQ)) - 8, "Bestellkosten", "bm-bestellschrift", "end");
      schrift(x(maxQ) - 4, y(lager(maxQ) + bestell(maxQ)) - 8, "Gesamtkosten", "be-kostenschrift", "end");

      var lot = document.createElementNS(NSB3, "line");
      lot.setAttribute("x1", x(qs)); lot.setAttribute("x2", x(qs));
      lot.setAttribute("y1", y(bestell(qs) + lager(qs))); lot.setAttribute("y2", y(0));
      lot.setAttribute("class", "be-lot");
      svg.appendChild(lot);
      var punkt = document.createElementNS(NSB3, "circle");
      punkt.setAttribute("cx", x(qs)); punkt.setAttribute("cy", y(bestell(qs) + lager(qs)));
      punkt.setAttribute("r", 5); punkt.setAttribute("class", "be-punkt");
      svg.appendChild(punkt);
      schrift(x(qs), y(0) + 16, zahlText(qs), "be-punktschrift", "middle");
      huelle.appendChild(svg);

      var gesamt = bestell(qs) + lager(qs);
      var zeile = el("div", "be-rechnung");
      zeile.innerHTML = "q* = √(2 × " + zahlText(J) + " × " + geld(K) + " ÷ " + geld(L) + ") ≈ <b>" +
        zahlText(qs) + " Stück</b> · Gesamtkosten dort ≈ " + geld(gesamt) + " pro Jahr";
      ergebnis.appendChild(zeile);
      var q2 = qs * 1.4;
      ergebnis.appendChild(mkEl("p", "be-hinweis",
        "Im Optimum sind Bestell- und Lagerkosten gleich hoch (je " + geld(gesamt / 2) + "). " +
        "Wer 40 % mehr bestellt (" + zahlText(q2) + " Stück), zahlt nur " +
        geld(bestell(q2) + lager(q2) - gesamt) + " mehr — das Minimum ist flach."));
    }

    Object.keys(felder).forEach(function (k) { felder[k].addEventListener("input", zeichne); });
    zeichne();
  }

  function gPauschale(buehne, d) {
    function eur(x) { return x.toFixed(2).replace(".", ",") + " €"; }
    var voll = d.voller_satz;
    var tagIdx = 0;
    wahlLeiste(buehne, d.tagesarten.map(function (t) { return t.name + " · " + eur(t.satz); }), function (i) {
      tagIdx = i; zeichne();
    }).querySelector("button").classList.add("an");
    var feld = el("div", "pa-mahlzeiten");
    var boxen = d.mahlzeiten.map(function (m) {
      var lab = el("label", "pa-mahl");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.addEventListener("change", zeichne);
      lab.appendChild(cb);
      lab.appendChild(el("span", null, m.name + " gestellt (− " + m.anteil + " % von " + eur(voll) + ")"));
      feld.appendChild(lab);
      return cb;
    });
    buehne.appendChild(feld);
    var aus = el("div", "pa-ergebnis");
    aus.setAttribute("aria-live", "polite");
    buehne.appendChild(aus);
    function zeichne() {
      var satz = d.tagesarten[tagIdx].satz;
      var abzug = 0, teile = [];
      d.mahlzeiten.forEach(function (m, i) {
        if (boxen[i].checked) {
          var b = Math.round(voll * m.anteil) / 100;
          abzug += b; teile.push(m.name + " " + eur(b));
        }
      });
      var rest = Math.max(0, satz - abzug);
      aus.innerHTML = "";
      var z = el("div", "dl-rechnung");
      z.innerHTML = eur(satz) + (teile.length ? " − " + teile.join(" − ") : "") +
        " = <b>" + eur(rest) + "</b>";
      aus.appendChild(z);
      if (satz - abzug < 0)
        aus.appendChild(mkEl("p", "dl-hinweis", "Die Kürzungen übersteigen den Tagessatz. Die Pauschale sinkt auf **0 €**, nicht darunter."));
    }
    zeichne();
  }

  /* ---------- 16 · Balkenplan ----------
     Vorgänge auf einer Zeitachse, mit Abhängigkeiten. Wer einen Vorgang
     verschiebt, sieht sofort, ob das Ende mitwandert — daran versteht man
     den kritischen Pfad besser als an jeder Definition.                     */

  function gBalkenplan(buehne, d) {
    var gewaehlt = null;
    var verzug = {};

    var kopf = el("div", "bp-kopf");
    kopf.appendChild(el("span", null, "Vorgang anklicken und verzögern"));
    var ende = el("span", "bp-ende");
    kopf.appendChild(ende);
    buehne.appendChild(kopf);

    var gitter = el("div", "bp-gitter");
    buehne.appendChild(gitter);

    var steuer = el("div", "bp-steuer");
    buehne.appendChild(steuer);
    var notiz = el("p", "bp-notiz");
    buehne.appendChild(notiz);

    /* Früheste Lage: ein Vorgang startet, wenn alle Vorgänger fertig sind. */
    function rechne() {
      var lage = {};
      var offen = d.vorgaenge.slice();
      var schutz = 0;
      while (offen.length && schutz++ < 200) {
        offen = offen.filter(function (v) {
          var bereit = (v.nach || []).every(function (id) { return lage[id]; });
          if (!bereit) return true;
          var start = (v.nach || []).reduce(function (s, id) {
            return Math.max(s, lage[id].ende);
          }, 0);
          var dauer = v.dauer + (verzug[v.id] || 0);
          lage[v.id] = { start: start, ende: start + dauer, dauer: dauer };
          return false;
        });
      }
      return lage;
    }

    function zeichne() {
      var lage = rechne();
      var gesamt = Math.max.apply(null, d.vorgaenge.map(function (v) {
        return lage[v.id] ? lage[v.id].ende : 0;
      })) || 1;

      // Kritisch ist, was ohne Puffer am Ende hängt — rückwärts markiert
      var kritisch = {};
      (function markiere(bis) {
        d.vorgaenge.forEach(function (v) {
          var l = lage[v.id];
          if (l && Math.abs(l.ende - bis) < 0.001 && !kritisch[v.id]) {
            kritisch[v.id] = true;
            markiere(l.start);
          }
        });
      })(gesamt);

      gitter.innerHTML = "";
      d.vorgaenge.forEach(function (v) {
        var l = lage[v.id];
        if (!l) return;
        var reihe = el("div", "bp-reihe" + (gewaehlt === v.id ? " an" : ""));

        var name = el("button", "bp-name", v.name);
        name.setAttribute("type", "button");
        name.addEventListener("click", function () {
          gewaehlt = (gewaehlt === v.id ? null : v.id);
          zeichne();
        });
        reihe.appendChild(name);

        var spur = el("div", "bp-spur");
        var anteil = l.dauer / gesamt * 100;
        var balken = el("div", "bp-balken" + (kritisch[v.id] ? " kritisch" : "") +
          ((verzug[v.id] || 0) ? " verzoegert" : ""));
        balken.style.marginLeft = (l.start / gesamt * 100) + "%";
        balken.style.width = anteil + "%";
        var text = l.dauer + " " + (l.dauer === 1 && d.einheit_eins ? d.einheit_eins : d.einheit);
        balken.title = v.name + ": " + text;
        // Schmale Balken schneiden ihre Beschriftung ab — dann steht sie daneben
        if (anteil >= 14) balken.appendChild(el("span", null, text));
        spur.appendChild(balken);
        if (anteil < 14) spur.appendChild(el("span", "bp-aussen", text));
        reihe.appendChild(spur);

        gitter.appendChild(reihe);
      });

      ende.textContent = "Projektende: " + gesamt + " " + d.einheit;
      ende.className = "bp-ende" + (gesamt > d.plan ? " spaet" : "");

      steuer.innerHTML = "";
      if (gewaehlt) {
        var v = d.vorgaenge.filter(function (x) { return x.id === gewaehlt; })[0];
        var f = el("div", "feld");
        var lab = f.appendChild(el("label", null, v.name + " verzögert sich um (" + d.einheit + ")"));
        var inp = document.createElement("input");
        inp.type = "number"; inp.min = "0"; inp.max = "30"; inp.step = "1";
        inp.value = verzug[gewaehlt] || 0;
        inp.setAttribute("aria-label", v.name + " verzögert sich um (" + d.einheit + ")");
        inp.addEventListener("input", function () {
          verzug[gewaehlt] = Math.max(0, parseInt(inp.value, 10) || 0);
          zeichne();
          inp.focus();
        });
        f.appendChild(inp);
        verbinde(lab, inp);
        steuer.appendChild(f);

        notiz.innerHTML = "";
        notiz.appendChild(mkEl("span", null, kritisch[gewaehlt]
          ? "**" + v.name + " liegt auf dem kritischen Pfad.** Jeder Tag Verzug " +
            "verschiebt das Projektende um denselben Tag."
          : "**" + v.name + " hat Puffer.** Eine Verzögerung wirkt sich erst aus, " +
            "wenn der Puffer aufgebraucht ist — probier es mit größeren Werten."));
      } else {
        notiz.textContent = "Goldene Balken liegen auf dem kritischen Pfad, blasse haben Puffer.";
      }

      gitter.setAttribute("aria-label", "Balkenplan mit " + d.vorgaenge.length +
        " Vorgängen, Projektende nach " + gesamt + " " + d.einheit + ".");
    }

    gitter.setAttribute("role", "group");   /* enthält bedienbare Vorgänge */
    zeichne();
  }

  /* ---------- 9 · Staffel ---------- */

  var MONATSNAMEN = ["Januar","Februar","März","April","Mai","Juni",
                     "Juli","August","September","Oktober","November","Dezember"];

  function alsDatum(d) { return d.getDate() + ". " + MONATSNAMEN[d.getMonth()] + " " + d.getFullYear(); }
  function monatsEnde(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }

  /* Errechnet den Beendigungstermin aus Zugang und anzuwendender Stufe */
  function terminAus(zugang, stufe) {
    var d = new Date(zugang.getTime());
    if (stufe.monate) {
      d.setMonth(d.getMonth() + stufe.monate);
      return monatsEnde(d);                       // Frist läuft nur zum Monatsende
    }
    d.setDate(d.getDate() + (stufe.wochen || 4) * 7);
    var fuenfzehnter = new Date(d.getFullYear(), d.getMonth(), 15);
    if (d <= fuenfzehnter) return fuenfzehnter;   // 15. oder Monatsende, je nachdem was zuerst passt
    return monatsEnde(d);
  }

  function gStaffel(buehne, d) {
    var regler = el("div", "staffel-regler");

    var fJahre = el("div", "feld");
    var labJahre = fJahre.appendChild(el("label", null, d.eingaben.jahre.label));
    var iJahre = document.createElement("input");
    iJahre.type = "number"; iJahre.min = "0"; iJahre.max = "50"; iJahre.step = "1";
    iJahre.value = d.eingaben.jahre.start;
    iJahre.setAttribute("aria-label", d.eingaben.jahre.label);
    fJahre.appendChild(iJahre);
    verbinde(labJahre, iJahre);
    regler.appendChild(fJahre);

    var iDatum = null;
    if (d.eingaben.datum) {
      var fDatum = el("div", "feld");
      var labDatum = fDatum.appendChild(el("label", null, d.eingaben.datum.label));
      iDatum = document.createElement("input");
      iDatum.type = "date"; iDatum.value = d.eingaben.datum.start;
      iDatum.setAttribute("aria-label", d.eingaben.datum.label);
      fDatum.appendChild(iDatum);
      verbinde(labDatum, iDatum);
      regler.appendChild(fDatum);
    }
    buehne.appendChild(regler);

    var leiste = el("div", "staffel");
    var reihen = d.stufen.map(function (s) {
      var r = el("div", "staffel-stufe");
      r.appendChild(el("span", "st-ab", s.ab === 0 ? "unter " + d.stufen[1].ab + " Jahren"
                                                    : "ab " + s.ab + " Jahren"));
      var balken = el("div", "st-balken");
      balken.style.width = (18 + (s.monate || 0) * 11.5) + "%";
      r.appendChild(balken);
      r.appendChild(el("span", "st-frist", s.frist));
      r.appendChild(el("span", "st-termin", s.termin));
      leiste.appendChild(r);
      return r;
    });
    buehne.appendChild(leiste);

    var ergebnis = el("div", "staffel-ergebnis");
    buehne.appendChild(ergebnis);

    function rechne() {
      var jahre = parseInt(iJahre.value, 10);
      if (isNaN(jahre) || jahre < 0) jahre = 0;
      var treffer = 0;
      d.stufen.forEach(function (s, i) { if (jahre >= s.ab) treffer = i; });
      reihen.forEach(function (r, i) { r.classList.toggle("an", i === treffer); });

      var s = d.stufen[treffer];
      var text = "<b>" + s.frist + "</b> " + s.termin;
      if (iDatum && iDatum.value) {
        var zugang = new Date(iDatum.value + "T12:00:00");
        if (!isNaN(zugang.getTime())) {
          text += " — Zugang am " + alsDatum(zugang)
            + ", das Arbeitsverhältnis endet am <b>" + alsDatum(terminAus(zugang, s)) + "</b>.";
        }
      }
      ergebnis.innerHTML = text;
    }
    iJahre.addEventListener("input", rechne);
    if (iDatum) iDatum.addEventListener("input", rechne);
    rechne();
  }

  /* ---------- 6 · Vergleich ---------- */

  function gVergleich(buehne, d) {
    var gitter = el("div", "vgl");
    d.seiten.forEach(function (s) {
      var sp = el("div", "vgl-seite " + (s.ton || "gold"));
      sp.appendChild(el("div", "vgl-kopf", s.name));
      s.punkte.forEach(function (p) {
        var box = el("div", "vgl-punkt");
        // Gesamtaudit A06: echter Knopf statt klickbarer Fläche.
        var k = el("button", "vgl-knopf");
        k.type = "button";
        k.appendChild(mkEl("span", "vgl-text", p.text));
        var detail = mkEl("div", "vgl-detail", p.detail || "");
        detail.id = "ap-auf-" + (++aufNr);
        detail.setAttribute("aria-hidden", "true");
        k.setAttribute("aria-controls", detail.id);
        k.setAttribute("aria-expanded", "false");
        box.appendChild(k);
        box.appendChild(detail);
        box.addEventListener("click", function () {
          var auf = box.classList.toggle("auf");
          k.setAttribute("aria-expanded", auf ? "true" : "false");
          detail.setAttribute("aria-hidden", auf ? "false" : "true");
        });
        sp.appendChild(box);
      });
      gitter.appendChild(sp);
    });
    buehne.appendChild(gitter);
  }

  /* ---------- 7 · Organigramm ---------- */

  var ORG = { bw: 132, bh: 44, luecke: 16, ebene: 112, rand: 10, radius: 7 };

  function gOrganigramm(buehne, d) {
    var ebenen = [], stabDaten = null;
    d.ebenen.forEach(function (eb, i) {
      if (eb.stab && eb.stab.length) stabDaten = { s: eb.stab[0], ebene: i };
      ebenen.push((eb.stellen || []).map(function (s) {
        var k = {}; Object.keys(s).forEach(function (x) { k[x] = s[x]; });
        k.ebene = i; k.kinder = []; return k;
      }));
    });
    var alle = [];
    ebenen.forEach(function (r) { alle = alle.concat(r); });
    var nach = {};
    alle.forEach(function (k) { nach[k.id] = k; });

    /* Eltern ableiten, wenn nicht angegeben */
    alle.forEach(function (k) {
      if (k.ebene === 0) { k.eltern = null; return; }
      if (!k.eltern) {
        var oben = ebenen[k.ebene - 1];
        k.eltern = oben.length === 1 ? oben[0].id : null;
      }
    });
    alle.forEach(function (k) {
      if (k.eltern && nach[k.eltern]) nach[k.eltern].kinder.push(k);
    });

    /* Baum legen: Blätter nebeneinander, Eltern über die Mitte ihrer Kinder */
    var blatt = 0;
    function legen(k) {
      if (!k.kinder.length) { k.x = blatt * (ORG.bw + ORG.luecke); blatt++; }
      else {
        k.kinder.forEach(legen);
        k.x = (k.kinder[0].x + k.kinder[k.kinder.length - 1].x) / 2;
      }
      k.y = k.ebene * ORG.ebene;
    }
    var wurzel = ebenen[0][0];
    legen(wurzel);

    var breite = blatt * (ORG.bw + ORG.luecke) - ORG.luecke;
    var hoehe = (ebenen.length - 1) * ORG.ebene + ORG.bh;

    /* Stabsstelle rechts an der Linie unter der Wurzel */
    var stab = null;
    if (stabDaten) {
      stab = stabDaten.s;
      stab.x = Math.max(wurzel.x + ORG.bw * 1.55, breite - ORG.bw);
      stab.y = wurzel.y + ORG.bh + (ORG.ebene - ORG.bh) / 4 - ORG.bh / 2;
      breite = Math.max(breite, stab.x + ORG.bw);
    }

    var NS2 = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS2, "svg");
    svg.setAttribute("viewBox",
      (-ORG.rand) + " " + (-ORG.rand) + " " + (breite + ORG.rand * 2) + " " + (hoehe + ORG.rand * 2));
    svg.setAttribute("class", "orgsvg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Organigramm " + (d.titel || ""));

    /* --- Verbinder: ein Pfad je Kind, mit gerundeten Knicken --- */
    function elbogen(kind) {
      var el = nach[kind.eltern];
      var x1 = kind.x + ORG.bw / 2, y1 = kind.y;
      var x2 = el.x + ORG.bw / 2, y2 = el.y + ORG.bh;
      var bus = el.y + ORG.bh + (ORG.ebene - ORG.bh) / 2;
      if (Math.abs(x1 - x2) < 1) return "M" + x1 + " " + y1 + "V" + y2;
      var r = Math.min(ORG.radius, Math.abs(x1 - x2) / 2);
      var ri = x1 < x2 ? 1 : -1;
      return "M" + x1 + " " + y1
        + "V" + (bus + r)
        + "Q" + x1 + " " + bus + " " + (x1 + ri * r) + " " + bus
        + "H" + (x2 - ri * r)
        + "Q" + x2 + " " + bus + " " + x2 + " " + (bus - r)
        + "V" + y2;
    }

    var pfade = {};
    alle.forEach(function (k) {
      if (!k.eltern || !nach[k.eltern]) return;
      var p = document.createElementNS(NS2, "path");
      p.setAttribute("d", elbogen(k));
      p.setAttribute("class", "orgline");
      svg.appendChild(p);
      pfade[k.id] = p;
    });

    /* Stabslinie: zweigt seitlich vom Stamm ab */
    if (stab) {
      var stammX = wurzel.x + ORG.bw / 2;
      var stabY = stab.y + ORG.bh / 2;
      var sp = document.createElementNS(NS2, "path");
      sp.setAttribute("d", "M" + stammX + " " + stabY + "H" + stab.x);
      sp.setAttribute("class", "orgline stab");
      svg.appendChild(sp);
      var punkt = document.createElementNS(NS2, "circle");
      punkt.setAttribute("cx", stammX); punkt.setAttribute("cy", stabY);
      punkt.setAttribute("r", 2.8); punkt.setAttribute("class", "orgpunkt");
      svg.appendChild(punkt);
    }

    /* --- Kästen --- */
    var knoten = {};
    function kasten(k, art) {
      var g = document.createElementNS(NS2, "g");
      g.setAttribute("class", "orgn " + (art || ""));
      g.setAttribute("tabindex", "0");
      g.setAttribute("transform", "translate(" + k.x + "," + k.y + ")");
      var r = document.createElementNS(NS2, "rect");
      r.setAttribute("width", ORG.bw); r.setAttribute("height", ORG.bh);
      r.setAttribute("rx", 2);
      g.appendChild(r);
      var worte = k.name.split(" ");
      var zeilen = k.name.length > 17 && worte.length > 1
        ? [worte.slice(0, Math.ceil(worte.length / 2)).join(" "),
           worte.slice(Math.ceil(worte.length / 2)).join(" ")]
        : [k.name];
      zeilen.forEach(function (z, i) {
        var t = document.createElementNS(NS2, "text");
        t.setAttribute("x", ORG.bw / 2);
        t.setAttribute("y", ORG.bh / 2 + 4 + (i - (zeilen.length - 1) / 2) * 13);
        t.setAttribute("text-anchor", "middle");
        t.textContent = z;
        g.appendChild(t);
      });
      svg.appendChild(g);
      knoten[k.id] = g;
      return g;
    }

    alle.forEach(function (k) { kasten(k, k.art); });
    if (stab) kasten(stab, "stab");

    var notiz = el("div", "org-notiz");
    notiz.innerHTML = mk("Klick auf eine Stelle — der Dienstweg nach oben leuchtet mit.");

    function waehlen(k) {
      Object.keys(knoten).forEach(function (id) { knoten[id].classList.remove("an", "weg"); });
      Object.keys(pfade).forEach(function (id) { pfade[id].classList.remove("an"); });
      var kette = [], lauf = k;
      while (lauf) { kette.push(lauf.id); lauf = lauf.eltern ? nach[lauf.eltern] : null; }
      kette.forEach(function (id, i) {
        knoten[id].classList.add("an");
        if (i < kette.length - 1 && pfade[id]) pfade[id].classList.add("an");
      });
      notiz.innerHTML = mk(k.notiz || "");
    }

    alle.forEach(function (k) {
      knoten[k.id].addEventListener("click", function () { waehlen(k); });
      knoten[k.id].addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); waehlen(k); }
      });
    });
    if (stab) {
      knoten[stab.id].addEventListener("click", function () {
        Object.keys(knoten).forEach(function (id) { knoten[id].classList.remove("an"); });
        Object.keys(pfade).forEach(function (id) { pfade[id].classList.remove("an"); });
        knoten[stab.id].classList.add("an");
        notiz.innerHTML = mk(stab.notiz || "");
      });
    }

    buehne.appendChild(svg);
    buehne.appendChild(notiz);

    /* Auftritt: erst die Linien zeichnen, dann die Ebenen setzen */
    if (ruhigAn()) return;
    Object.keys(pfade).forEach(function (id) {
      var p = pfade[id], l = p.getTotalLength();
      p.style.strokeDasharray = l; p.style.strokeDashoffset = l;
      p.style.transition = "stroke-dashoffset .7s ease " + (nach[id].ebene * 0.22 + 0.15) + "s";
      requestAnimationFrame(function () { p.style.strokeDashoffset = 0; });
    });
    alle.concat(stab ? [stab] : []).forEach(function (k) {
      var g = knoten[k.id];
      g.style.opacity = 0; g.style.transform =
        "translate(" + k.x + "px," + (k.y + 8) + "px)";
      g.style.transition = "opacity .5s ease " + ((k.ebene || 0) * 0.22) + "s, transform .5s ease " + ((k.ebene || 0) * 0.22) + "s";
      requestAnimationFrame(function () {
        g.style.opacity = 1;
        g.style.transform = "translate(" + k.x + "px," + k.y + "px)";
      });
    });
  }

  function ruhigAn() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /* ---------- 8 · Wirtschaftskreislauf ---------- */

  var KREIS_POS = {
    links:   { x: 150, y: 250 },
    rechts:  { x: 550, y: 250 },
    oben:    { x: 350, y: 66 },
    unten:   { x: 350, y: 434 },
    aussen:  { x: 800, y: 250 }
  };
  var KREIS_H = 42, KREIS_LUFT = 7, NSK = "http://www.w3.org/2000/svg";

  /* Austrittspunkt am Kastenrand in Richtung eines Zielpunkts */
  function amRand(p, halbB, zx, zy) {
    var dx = zx - p.x, dy = zy - p.y;
    var sx = Math.abs(dx) < 1e-6 ? Infinity : halbB / Math.abs(dx);
    var sy = Math.abs(dy) < 1e-6 ? Infinity : (KREIS_H / 2) / Math.abs(dy);
    var s = Math.min(sx, sy);
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: p.x + dx * s + dx / len * KREIS_LUFT,
             y: p.y + dy * s + dy / len * KREIS_LUFT };
  }

  function gKreislauf(buehne, d) {
    var text = el("p", "szene-text");
    var huelle = el("div");
    var legende = el("div", "kreis-legende");
    legende.innerHTML = '<span><i class="g"></i>Güterstrom</span><span><i class="m"></i>Geldstrom</span>';

    wahlLeiste(buehne, d.stufen.map(function (s) { return s.name; }), zeichne);
    buehne.appendChild(text);
    buehne.appendChild(huelle);
    buehne.appendChild(legende);

    var pos = {}, halb = {};
    d.pole.forEach(function (p) {
      pos[p.id] = KREIS_POS[p.pos] || KREIS_POS.aussen;
      halb[p.id] = Math.max(58, p.name.length * 3.9);
    });

    function zeichne(i) {
      var s = d.stufen[i];
      text.innerHTML = mk(s.text);

      var svg = document.createElementNS(NSK, "svg");
      svg.setAttribute("class", "kreis-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", "Wirtschaftskreislauf: " + s.name);
      var defs = document.createElementNS(NSK, "defs");
      defs.innerHTML =
        '<marker id="kp-guter" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#C9A227"/></marker>'
        + '<marker id="kp-geld" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#7FC4A0"/></marker>';
      svg.appendChild(defs);

      var lagen = document.createElementNS(NSK, "g");   // Pfeile
      var schrift = document.createElementNS(NSK, "g"); // Beschriftungen
      var kaesten = document.createElementNS(NSK, "g"); // Pole
      svg.appendChild(lagen); svg.appendChild(kaesten); svg.appendChild(schrift);
      huelle.innerHTML = ""; huelle.appendChild(svg);

      /* Ströme nach Paaren gruppieren, damit parallele Wege sich fächern */
      var gruppen = {};
      s.stroeme.forEach(function (st) {
        var k = [st.von, st.nach].sort().join("~");
        (gruppen[k] = gruppen[k] || []).push(st);
      });

      var teile = [];
      Object.keys(gruppen).forEach(function (k) {
        gruppen[k].forEach(function (st, idx, arr) {
          var a = pos[st.von], b = pos[st.nach];
          if (!a || !b) return;
          var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
          var dx = b.x - a.x, dy = b.y - a.y;
          var len = Math.sqrt(dx * dx + dy * dy) || 1;
          var nx = -dy / len, ny = dx / len;
          var weit = (idx - (arr.length - 1) / 2) * (arr.length > 2 ? 54 : 46);
          var cx = mx + nx * weit, cy = my + ny * weit;

          var p1 = amRand(a, halb[st.von], cx, cy);
          var p2 = amRand(b, halb[st.nach], cx, cy);

          var pfad = document.createElementNS(NSK, "path");
          pfad.setAttribute("d", "M" + p1.x + " " + p1.y + " Q" + cx + " " + cy + " " + p2.x + " " + p2.y);
          pfad.setAttribute("class", "kreis-pfeil " + st.art);
          pfad.setAttribute("marker-end", "url(#kp-" + st.art + ")");
          lagen.appendChild(pfad);

          /* Beschriftung entlang der Kurve versetzen, nicht alle in die Mitte */
          var t = 0.5 + (idx - (arr.length - 1) / 2) * 0.15;
          var lx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * cx + t * t * p2.x;
          var ly = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * cy + t * t * p2.y;

          var g = document.createElementNS(NSK, "g");
          g.setAttribute("class", "kreis-schild " + st.art);
          var grund = document.createElementNS(NSK, "rect");
          var txt = document.createElementNS(NSK, "text");
          txt.setAttribute("x", lx); txt.setAttribute("y", ly + 3.5);
          txt.setAttribute("text-anchor", "middle");
          txt.textContent = st.label;
          g.appendChild(grund); g.appendChild(txt);
          schrift.appendChild(g);
          teile.push({ pfad: pfad, schild: g, grund: grund, txt: txt, art: st.art });
        });
      });

      /* Pole zeichnen */
      d.pole.forEach(function (pol) {
        if (s.pole.indexOf(pol.id) < 0) return;
        var p = pos[pol.id], hb = halb[pol.id];
        var g = document.createElementNS(NSK, "g");
        g.setAttribute("class", "kreis-pol");
        var r = document.createElementNS(NSK, "rect");
        r.setAttribute("x", p.x - hb); r.setAttribute("y", p.y - KREIS_H / 2);
        r.setAttribute("width", hb * 2); r.setAttribute("height", KREIS_H);
        r.setAttribute("rx", 2);
        g.appendChild(r);
        var t2 = document.createElementNS(NSK, "text");
        t2.setAttribute("x", p.x); t2.setAttribute("y", p.y + 4.5);
        t2.setAttribute("text-anchor", "middle");
        t2.textContent = pol.name;
        g.appendChild(t2);
        kaesten.appendChild(g);
      });

      /* Schilder hinterlegen, damit kein Text auf einer Linie liegt */
      teile.forEach(function (x) {
        var bb = x.txt.getBBox();
        x.kasten = { x: bb.x - 5, y: bb.y - 2.5, w: bb.width + 10, h: bb.height + 5 };
        x.vx = 0; x.vy = 0;
        x.grund.setAttribute("x", x.kasten.x);
        x.grund.setAttribute("y", x.kasten.y);
        x.grund.setAttribute("width", x.kasten.w);
        x.grund.setAttribute("height", x.kasten.h);
        x.grund.setAttribute("rx", 2);
      });

      /* Schilder auseinanderschieben, bis sich keine mehr überlagern */
      var polkaesten = d.pole.filter(function (pl) { return s.pole.indexOf(pl.id) >= 0; })
        .map(function (pl) {
          return { x: pos[pl.id].x - halb[pl.id], y: pos[pl.id].y - KREIS_H / 2,
                   w: halb[pl.id] * 2, h: KREIS_H };
        });
      function jetzt(x) {
        return { x: x.kasten.x + x.vx, y: x.kasten.y + x.vy, w: x.kasten.w, h: x.kasten.h };
      }
      function stossen(a, b, luft) {
        var ax = a.x + a.w / 2, ay = a.y + a.h / 2;
        var bx = b.x + b.w / 2, by = b.y + b.h / 2;
        var ux = (a.w + b.w) / 2 + luft - Math.abs(ax - bx);
        var uy = (a.h + b.h) / 2 + luft - Math.abs(ay - by);
        if (ux <= 0 || uy <= 0) return null;
        return uy < ux
          ? { x: 0, y: (ay < by ? -1 : 1) * (uy / 2 + 0.5) }
          : { x: (ax < bx ? -1 : 1) * (ux / 2 + 0.5), y: 0 };
      }
      for (var runde = 0; runde < 14; runde++) {
        var bewegt = false;
        for (var m = 0; m < teile.length; m++) {
          for (var n2 = m + 1; n2 < teile.length; n2++) {
            var v = stossen(jetzt(teile[m]), jetzt(teile[n2]), 5);
            if (!v) continue;
            teile[m].vx += v.x; teile[m].vy += v.y;
            teile[n2].vx -= v.x; teile[n2].vy -= v.y;
            bewegt = true;
          }
          for (var q = 0; q < polkaesten.length; q++) {
            var w2 = stossen(jetzt(teile[m]), polkaesten[q], 6);
            if (!w2) continue;
            teile[m].vx += w2.x * 2; teile[m].vy += w2.y * 2;
            bewegt = true;
          }
        }
        if (!bewegt) break;
      }
      teile.forEach(function (x) {
        if (x.vx || x.vy) {
          x.schild.setAttribute("transform",
            "translate(" + x.vx.toFixed(1) + "," + x.vy.toFixed(1) + ")");
        }
      });

      /* Zeichenfläche auf den Inhalt zuschneiden — kein toter Raum */
      var bb = svg.getBBox();
      var rand = 14;
      svg.setAttribute("viewBox",
        Math.round(bb.x - rand) + " " + Math.round(bb.y - rand) + " "
        + Math.round(bb.width + rand * 2) + " " + Math.round(bb.height + rand * 2));

      if (ruhigAn()) return;

      /* Auftritt der Reihe nach: erst die Pole, dann Güter, dann Geld */
      Array.prototype.forEach.call(kaesten.children, function (g, k) {
        g.style.opacity = 0;
        g.style.transition = "opacity .45s ease " + (k * 0.07) + "s";
        requestAnimationFrame(function () { g.style.opacity = 1; });
      });
      var vor = d.pole.length * 0.07 + 0.25;
      ["guter", "geld"].forEach(function (art) {
        teile.filter(function (x) { return x.art === art; }).forEach(function (x, k) {
          var l = x.pfad.getTotalLength();
          var vz = vor + k * 0.11;
          x.pfad.style.strokeDasharray = l;
          x.pfad.style.strokeDashoffset = l;
          x.pfad.style.transition = "stroke-dashoffset .8s ease " + vz + "s";
          x.schild.style.opacity = 0;
          x.schild.style.transition = "opacity .4s ease " + (vz + 0.55) + "s";
          requestAnimationFrame(function () {
            x.pfad.style.strokeDashoffset = 0;
            x.schild.style.opacity = 1;
          });
        });
        vor += teile.filter(function (x) { return x.art === art; }).length * 0.11 + 0.2;
      });
    }

    zeichne(0);
  }


return baueGrafik;})();

/* Leser: eigene Seite, gemeinsamer Lernstand mit der App (localStorage azubipass2-<beruf>) */
;(async()=>{
'use strict'
const job=localStorage.ap2job==='ik'?'ik':'kfb', key='azubipass2-'+job
const D={[job]:(await loadJob(job)).lernfelder}, $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)], dialog=$('#dlg')
const books={kfb:'Büromanagement',ik:'Industriekaufleute'}, all={}, sections={}, catalog=[]
const kinds=['done','memo','answer','rating','draft','last'], S={book:job,marks:{},done:{},memo:{},answer:{},rating:{},last:{},draft:{}}
let base={},shared=fresh()
let onlineStorage=true
const stored=()=>{let st=JSON.parse(localStorage.getItem(key)||'null')||fresh();st.leser??={};for(const n of kinds)st.leser[n]??={};return st}
function take(st){
 shared=st
 for(const n of kinds)S[n]={...st.leser[n]}
 S.marks={};for(const k of catalog)if(st.saved.includes(k.key))S.marks[k.id]=true
 base=structuredClone(S)
}
// Schreibt nur, was sich hier geändert hat: Andere Tabs und die App behalten ihren Stand
function save(rate){
 try{
  const st=stored(),touched=new Set()
  for(const n of kinds)for(const id of new Set([...Object.keys(S[n]),...Object.keys(base[n]||{})]))if(S[n][id]!==base[n]?.[id]){
   if(S[n][id])st.leser[n][id]=S[n][id];else delete st.leser[n][id]
   if(n==='memo')touched.add(id.split('.')[0])
  }
  for(const k of catalog){
   if(!!S.marks[k.id]!==!!base.marks?.[k.id])st.saved=S.marks[k.id]?[...new Set([...st.saved,k.key])]:st.saved.filter(x=>x!==k.key)
   if(touched.has(k.id)){const t=k.parts.map((p,i)=>st.leser.memo[k.id+'.'+i]).filter(Boolean).join('\n\n');if(t)st.notes[k.key]=t;else delete st.notes[k.key]}
  }
  if(rate)rateSelf(st,rate.question,rate.value)
  st.rev++
  localStorage.setItem(key,JSON.stringify(st));take(st);onlineStorage=true
 }catch{onlineStorage=false}
 if(!onlineStorage)$('#storage')?.removeAttribute('hidden')
}
function normalize(t){return t.toLowerCase().replaceAll('\u00ad','').replaceAll('ß','ss').normalize('NFD').replace(/\p{M}/gu,'')}
function plain(t){return t.replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ')}
for(const [b,ls] of Object.entries(D))for(const l of ls)for(const k of l.kapitel){
 k.book=b;k.field=l.nummer;k.id=b+'-'+k.field+'-'+k.nummer;k.short=shortNames[b][l.nummer-1]
 all[k.id]=k;catalog.push(k)
 k.terms=normalize([k.titel,k.short,'LF '+k.field,'LF'+k.field,l.titel].join(' '))
 sections[k.id]=k.parts.map(p=>normalize(plain(p.title+' '+p.short+' '+p.body+' '+p.blocks.filter(([t])=>['tabelle','praxistipp','achtung','vertiefung'].includes(t)).map(x=>x[1]).join(' '))))
}
try{take(stored())}catch{onlineStorage=false}
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=s=>esc(s).replace(/\{\{(?:begriff|par):[\w-]+\|(.+?)\}\}/g,'$1').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/==(.+?)==/g,'<mark>$1</mark>').replace(/\*(.+?)\*/g,'<em>$1</em>')
const num=i=>String(i).padStart(2,'0'), btn=(act,txt,cls='',label='')=>`<button type="button" class="${cls}" data-do="${esc(act)}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${txt}</button>`
const icon=(act,ic,txt,cls='')=>btn(act,I(ic),'icon '+cls,txt)
shapes.toc='M8 5h13M8 12h13M8 19h13M3 5h.3M3 12h.3M3 19h.3'
shapes.folder='M3 6V4h7l3 3h8v13H3zM3 10h18'
shapes.expand='M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5'
shapes.copy='M9 9h11v12H9zM15 6V3H4v12h2'
shapes.page='M5 3h10l4 4v14H5zM9 11h6m-6 4h6M14 3v5h5'
let look='',K,area='intro',filter='all',year=0,expanded,toastTimer,book=S.book,positions=[],pageType='read'
function message(t){let n=$('#toast');n.textContent=t;n.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('visible'),2600)}
function pop(title,s,wide=false){
 dialog.className=wide?'wide':''
 dialog.innerHTML=`<div class="dtop"><h2 id="modalHeading">${esc(title)}</h2>${icon('close','close','Schließen')}</div><div class="din">${s}</div>`
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
dialog.onclick=e=>{if(e.target===dialog&&!(e.clientX>=dialog.getBoundingClientRect().left&&e.clientX<=dialog.getBoundingClientRect().right&&e.clientY>=dialog.getBoundingClientRect().top&&e.clientY<=dialog.getBoundingClientRect().bottom))dialog.close()}
function header(){
 $('#head').innerHTML=`<div class="top">${btn('app:home',crest+'AzubiPass','logo','AzubiPass – Startseite')}<span class="division"></span>${btn('profession',books[book]+I('down',15),'job')}<div class="space"></div>${btn('app:home',I('sun')+'<span>Heute</span>','search home')}${btn('search',I('search')+'<span>Suchen</span>','search','Lernzettel suchen')}${btn('browse',I('book')+'<span>Alle Lernzettel</span><span class="small">Lernzettel</span>','shelf','Alle Lernzettel')}</div>`
}
function themeArt(k){
 let a=k.short
 let picture=''
 if(/Kommunikation|Marketing|Personal|Ausbildung|Unternehmen/.test(a)){
  picture=`<g transform="translate(128 45) rotate(9)" stroke-width="1.8"><path d="M5 8h96v73H64L44 101l3-20H5Z" fill="#204b3a"/><path d="M1 1h96v74H61L40 95l3-20H1Z" fill="#fffdf3"/><path d="M1 1h96v74H61L40 95l3-20H1Z" fill="url(#grid)" opacity=".6"/><path d="M15 25h67M15 34h54M15 43h65M15 52h34" stroke-width="2.4"/><path d="M15 25h66" stroke="#efbc45" stroke-width="6"/><path d="M14 13h20M14 17h17" stroke-width="1"/></g>`
 }else if(/Geschäftsprozesse|Projekt|Veranstaltungen|Büroorganisation|Problemlösung/.test(a)){
  picture=`<g transform="translate(137 44) rotate(10)" stroke-width="1.5"><rect x="3" y="5" width="91" height="96" rx="4" fill="#164433"/><rect width="91" height="96" rx="4" fill="#fffdf2"/><path d="M0 4h91v22H0z" fill="#eaba4d"/><path d="M17 37h58M17 53h58M17 69h58M17 85h58M17 37v48m15-48v48m14-48v48m14-48v48m15-48v48" stroke-width=".8"/><path d="M17 14V-5m18 19V-5m20 19V-5m18 19V-5" stroke-width="4"/><path d="M51 47l8 9 18-21" stroke="#266b4b" stroke-width="5"/><path d="M25 57a12 11 0 1 1-3 0" stroke="#c58e1a" stroke-width="2.2"/></g>`
 }else if(/Produktion|Logistik|Aufträge|Auftragsbearbeitung|Beschaffung/.test(a)&&k.id!=='kfb-4-3'){
  picture=`<g transform="translate(118 43)" stroke-width="1.8"><path d="M0 26 61 5l56 22-4 64-53 25-57-23z" fill="#efd082"/><path d="M0 26l60 24 57-23-56-22z" fill="#fff2ca"/><path d="M60 50v66l53-25 4-64z" fill="#b9cbb9"/><path d="M60 50v66l53-25 4-64z" fill="url(#hatch)" opacity=".6"/><path d="M26 17l57 24-1 20 12-6 1-19-58-23z" fill="#c38b29" stroke-width="1"/><path d="M12 52l30 12v24L12 76z" fill="#faf7e9" stroke-width=".9"/><path d="M17 60l21 8M17 65l15 6M17 71l18 7" stroke-width="1"/></g>`
 }
 return picture
}
function review(i=0,up=false){
 let c=K.cards[i]
 pop('Karteikarten',`<div class="mini">${num(i+1)} / ${num(K.cards.length)} · LF ${K.field}</div><h3 style="margin:22px 0">${fmt(c.frage)}</h3>
 ${up?`<div class="answer">${fmt(c.antwort)}</div>`:''}
 <div class="options" style="margin-top:24px">${i?btn('review:'+(i-1),'Zurück'):''}${up?btn(i+1<K.cards.length?'review:'+(i+1):'close',i+1<K.cards.length?'Nächste Karte':'Fertig','ok'):btn('review:'+i+':flip','Antwort zeigen','ok')}</div>`)
}


function illustration(k){
 let v=k.id==='kfb-4-3'?'922,00':'LF '+num(k.field)
 let keys=Array.from({length:15},(_,j)=>{let x=8+(j%4)*16.7,y=45+Math.floor(j/4)*14;return `<rect x="${x}" y="${y}" width="13.8" height="${j==11?26:11.5}" rx="2" fill="${j%4===3?'#eabd56':'#f9f8ed'}"/><path d="M${x+5} ${y+5.25}h3" stroke-width="1"/>`}).join('')
 let custom=themeArt(k)
 let image=`<svg viewBox="0 0 270 186" class="sketch" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
<defs>
<pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" stroke="#99ad99" stroke-width=".8"/></pattern>
<pattern id="hatch" width="3.3" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V6" stroke="#1b4332" stroke-width="1"/></pattern>
<pattern id="teeth" width="16" height="6" patternUnits="userSpaceOnUse"><path d="M1 0v5 M5 0v3 M9 0v3 M13 0v3" stroke="#16392f" stroke-width=".7"/></pattern>
</defs>
<ellipse cx="145" cy="106" rx="105" ry="62" fill="url(#grid)" opacity=".8"/>
<path d="M46 117c-32 19 43 48 129 44s85-29 33-37" fill="url(#hatch)" opacity=".28"/>
<g stroke="#16392f" stroke-linejoin="round" stroke-linecap="round">
<g transform="rotate(-13 101 92) skewX(-5)">
<path d="M61 35h110v124H61z" fill="#b9cbb9" stroke-width="1.6"/>
<path d="M65 30h110v125H65z" fill="#fffdf3"/>
<path d="M59 25h110v124H59z" fill="#fffef9" stroke-width="1.6"/>
<path d="M70 41h57m-57 4h58" stroke-width="2.2"/><path d="M70 53h85M70 60h46m-46 6h66m-66 6h54" stroke-width=".9"/>
<path d="M70 81h82v40H70zM70 91h82M70 101h82M70 111h82M85 81v40M125 81v40" stroke-width=".8"/>
<path d="M71 82h80v8H71z" fill="#e7bd56" stroke="none"/>
<path d="M70 133q7-11 5-2t7-2q3-4 3 2t7-2l3 2h10" stroke-width="1.6"/>
<path d="M81 36v-14a6 6 0 0 1 12 0v12a4 4 0 0 1-8 0V21" stroke-width="1.6"/>
</g>
<g transform="translate(143 37) rotate(13)">
<rect x="1" y="5" width="80" height="109" rx="7" fill="#153d31" stroke-width="2"/>
<rect width="80" height="108" rx="7" fill="#48705b" stroke-width="1.8"/>
<path d="M2 101q1 6 7 6h64q5-1 6-7v6q0 7-6 7H8q-6 0-6-6z" fill="url(#hatch)"/>
<rect x="7" y="9" width="66" height="23" rx="2" fill="#183c31"/><rect x="10" y="12" width="61" height="18" rx="1" fill="#e4ebd0"/>
<text x="66" y="26" text-anchor="end" font-family="monospace" font-size="12" fill="#133b2d" stroke="none">VALUE</text>
<path d="M8 38h21m4 0h8" stroke="#e4ebd0" stroke-width="1.2"/>
<g fill="#f3f1df">KEYS</g>
</g>
<g transform="translate(47 144) rotate(-52)"><path d="M0 0l17-5h119q6 5 0 10H17Z" fill="#eeb944" stroke-width="1.6"/>
<path d="M18 1h103v3H18z" stroke="none" fill="#c88a22"/><path d="M16-4l4 4-4 4L0 0z" fill="#f5dbad"/><path d="M1 0l6-1.6v3.2z" fill="#143a30"/><path d="M22-1h99m-87-2h76" stroke-width=".6"/><path d="M121-5v10h6V-5z" fill="#f4efda"/>
<path d="M127-5h9q6 5 0 10h-9z" fill="#b76d4b"/>
</g>
<path d="M223 31l7-12m-1 17 13-7m-12 14 12-1M30 64l-12-7m11 14H16" stroke="#b88d33" stroke-width="2"/>
</g></svg>`.replace('VALUE',v).replace('KEYS',keys)
 if(custom)image=image.slice(0,image.indexOf('<g transform="translate(143'))+custom+image.slice(image.indexOf('<g transform="translate(47'))
 return image
}
function anchors(){return [...K.parts.map((p,i)=>['p'+i,p.title]),['summary','Kurzfassung'],['test','Selbsttest']]}
function toc(){
 return `<nav aria-label="In diesem Kapitel" class="toc">${anchors().map(([a,t],i)=>btn('jump:'+a,`<span>${a[0]=='p'?(S.done[K.id+a]?I('check',16):num(i+1)):I(a==='summary'?'page':'exam',17)}</span><span>${esc(t)}</span>`,area===a?'active':'')).join('')}</nav>`
}
function aside(){
 return `${btn('lf',I('folder',18)+'LF '+K.field+' · '+esc(K.short)+I('down',15),'field')}<div class="mini">In diesem Kapitel</div><div id="contents">${toc()}</div><div class="tools">${btn('notes',I('pen',18)+'Meine Notizen<span class="count">'+Object.keys(S.memo).filter(x=>x.startsWith(K.id+'.')&&S.memo[x]).length+'</span>') }${chapterTools()}${btn('print',I('print',18)+'Drucken / PDF')}</div>`
}
function chapterTools(){
 return `${K.quiz.length?btn('app:check',I('target',18)+'Wissenscheck<span class="count">'+K.quiz.length+'</span>'):''}${btn('ask',I('chat',18)+'Gruppe fragen')}${btn('app:einplanen',I('cal',18)+'Einplanen')}${btn('app:karte',I('plus',18)+'Karte erstellen')}`
}
// Wege in die App; das Kapitel geht als Adresse mit
function toApp(to,withChapter=true){location.href='index.html#'+to+(withChapter?'/'+encodeURIComponent(K.key):'')}
function toggleMark(){return btn('bookmark',I('save',19)+`<span>${S.marks[K.id]?'Gemerkt':'Merken'}</span>`,'bookmarker '+(S.marks[K.id]?'on':''),S.marks[K.id]?'Lesezeichen entfernen':'Kapitel merken')}
function caseBox(){return `<div class="case"><div class="casehead"><div><div class="mini">Praxisfall · Einkauf</div><h3>Wo bestellt MAKEL?</h3></div><div role="group" aria-label="Zahlungstag" class="twoway"><button data-do="day:10" aria-pressed="true">Tag 10</button><button data-do="day:11" aria-pressed="false">Tag 11</button></div></div>
<p>100 gleiche Rohlinge, alle Preise netto. A gibt 10 % Rabatt und bis Tag 10 zusätzlich 2 % Skonto. Bei B ist die Fracht schon inklusive.</p>
<div class="ledger"><div><b>Rechnung</b><b>Angebot A</b><b>Angebot B</b></div>
<div><span>Listenpreis</span><span>1.000,00 €</span><span>930,00 €</span></div>
<div><span>− Rabatt</span><span>100,00 €</span><span>–</span></div>
<div class="subtotal"><span>Zieleinkaufspreis</span><span>900,00 €</span><span>930,00 €</span></div>
<div class="yellow"><span>− Skonto</span><span id="deduct">18,00 €</span><span>–</span></div>
<div><span>Bareinkaufspreis</span><span id="cash">882,00 €</span><span>930,00 €</span></div>
<div><span>+ Fracht</span><span>40,00 €</span><span>–</span></div>
<div class="bottom"><b>Einstandspreis</b><b class="best" id="ca">922,00 €</b><b id="cb">930,00 €</b></div></div>
<div id="verdict" aria-live="polite">${verdict(true)}</div>
</div>`}
function verdict(on){return `<b>${on?'A ist 8 € günstiger.':'B ist 10 € günstiger.'}</b> ${on?'2 % von 900 € sind 18 €. Die Fracht zählt hier nicht zur Skontobasis.':'Einen Tag später entfällt das Skonto. A kostet dadurch 18 € mehr als am Vortag.'}`}
function day(d){
 const on=d==='10'
 $$('[data-do^="day:"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.do.endsWith(d))))
 $('#cash').textContent=on?'882,00 €':'900,00 €';$('#deduct').textContent=on?'18,00 €':'0,00 €';$('#ca').textContent=on?'922,00 €':'940,00 €'
 $('.sketch text').textContent=on?'922,00':'940,00';$('#ca').classList.toggle('best',on);$('#cb').classList.toggle('best',!on);$('#verdict').innerHTML=verdict(on)
}


function graph(g){
 return `<div class="sig" data-grafik="${g.variante}"><script type="application/json">${JSON.stringify(g).replaceAll('<','\\u003c')}<\/script><div class="sig-kopf">${fmt(g.kopf)}</div><h4>${fmt(g.titel)}</h4><p class="sig-lead">${fmt(g.lead)}</p><div class="buehne"></div>${g.regel?'<p class="sig-regel">'+fmt(g.regel)+'</p>':''}${g.standhinweis?'<p>'+fmt(g.standhinweis)+'</p>':''}</div>`
}
function tableTools(v){
 return v.replace(/<div class="scroll"><table>[\s\S]*?<\/table><\/div>/g,t=>{
 let cols=t.split('</thead>')[0].split('<th>').length-1
 let body=t.replace(/<tr><td colspan="[2-6]">((?:(?!<\/td>)[\s\S])*?)<\/td><\/tr>/g,(m,c)=>cols>1?`<tr class="extra"><td colspan="${cols}"><details><summary>Hinweis zur Zeile</summary><div>${c}</div></details></td></tr>`:m)
 return '<div class="tablebox">'+btn('table',I('expand',15)+'Vergrößern','enlarge')+body.replace('<div class="scroll">','<div class="scroll" tabindex="0" role="region" aria-label="Tabelle">')+'</div>'
 })
}
function showTable(sc){
 let temp=document.createElement('div')
 temp.innerHTML=sc;let copy=$('.scroll',temp)
 pop('Tabelle',copy.outerHTML,true)
}

function card(i){
 let x=K.cards[i]
 return `<details class="flash"><summary><span class="mini">${I('layers',16)} Karteikarte</span><strong>${fmt(x.frage)}</strong></summary><div class="answer">${fmt(x.antwort)}</div></details>`
}
function question(i){
 let q=K.quiz[i]
 let options=q.art==='check'?`<div class="choices">${q.optionen.map((x,j)=>btn('mc:'+i+':'+j,'<span>'+String.fromCharCode(65+j)+'</span>'+fmt(x.text))).join('')}</div><div class="feedback" aria-live="polite"></div>`:q.aufgaben.map((x,j)=>`<div class="match"><p>${fmt(x.text)}</p><div class="options">${q.kategorien.map((y,n)=>btn('match:'+i+':'+j+':'+n,fmt(y))).join('')}</div><div class="feedback" aria-live="polite"></div></div>`).join('')
 return `<div class="question"><div class="mini">${q.art==='check'?'Kurz geprüft':'Zuordnen'}</div><h3>${fmt(q.frage)}</h3>${options}</div>`
}
function block([t,v],i){
 if(t==='grafik'){
  if(K.id==='kfb-4-3'&&!i)return caseBox()+`<details id="freecalc" class="more"><summary>${I('calc',19)} Mit eigenen Zahlen rechnen</summary>${graph(v)}</details>`
  return graph(v)
 }
 if(t==='merke')return card(v)
 if(t==='check'||t==='zuordnen')return question(v)
 if(t==='achtung'||t==='praxistipp')return `<aside class="callout ${t}"><strong>${t==='achtung'?'Typische Falle':'Aus der Praxis'}</strong>${v}</aside>`
 return tableTools(v)
}
function doneBtn(i){return btn('done:'+i,I('check',17)+(S.done[K.id+'p'+i]?'Verstanden':'Als verstanden markieren'),'finish '+(S.done[K.id+'p'+i]?'ok':''))}
function part(p,i){
 let key=K.id+'.'+i
 let lead=(p.short||p.body.match(/<p>.*?<\/p>/)?.[0]||'')
 let body=p.short?p.body:p.body.slice(lead.length)
 let special=K.id==='kfb-4-3'&&i===0
 if(special)body=body.replace('Die Leiter startet',btn('calc',I('calc',16)+'Rechenleiter öffnen','smallLink')+' Die Leiter startet')
 let groups=p.blocks.filter(b=>!['merke','check','zuordnen'].includes(b[0])).map(b=>block(b,i)).join('')
 let tasks=p.blocks.filter(b=>['merke','check','zuordnen'].includes(b[0])).map(b=>block(b,i)).join('')
 let copy=special?`<p>Der <button class="term" data-info="Der gesamte Preis der Ware nach Nachlässen und mit Bezugskosten. Man nennt ihn auch Bezugspreis.">Einstandspreis</button> zeigt, was die Ware im Betrieb tatsächlich kostet. Zieh zuerst den Rabatt ab, dann das nutzbare Skonto. <mark>Die Fracht kommt zum Schluss dazu.</mark></p>`:lead
 return `<section class="part" id="p${i}" tabindex="-1">
 <div class="section-title"><span>${num(i+1)}</span><h2>${esc(p.title)}</h2>${icon('note:'+i,'edit','Notiz zum Abschnitt','noteIcon')}</div>
 <div class="leadText">${copy}</div><div class="ink" id="ink${i}">${S.memo[key]?btn('note:'+i,I('pen',17)+esc(S.memo[key])):''}</div>
 ${groups}
 <details class="more deep"><summary>${I('book',19)} Ausführlich verstehen</summary><div class="bodyText">${special?lead:''}${tableTools(body)}</div></details>
 ${tasks}
 <div class="part-actions">${doneBtn(i)}${btn('ask:'+i,I('chat',17)+'Gruppe fragen','ask')}</div></section>`
}
function selfStatus(t){
 if(isDue(shared,t))return 'Jetzt im Training unter „Wiederholen“'
 return S.rating[t.readerKey]==='ok'?'Als gewusst markiert':''
}
function self(i){
 let t=K.tests[i],x=t.readerKey,rate=isDue(shared,t)?'again':S.rating[x]
 return `<div class="self"><div class="mini">${num(i+1)} / ${num(K.tests.length)} · ${esc(t.typ)}</div><h3 id="q${i}">${fmt(t.frage)}</h3>
 <textarea rows="3" maxlength="4000" aria-labelledby="q${i}" placeholder="Wie würdest du es erklären?" data-answer="${x}">${esc(S.answer[x])}</textarea>
 <details class="solution"><summary>Musterlösung vergleichen</summary><p>${fmt(t.antwort)}</p>
 <div class="options">${btn('rate:'+i+':ok',I('check',17)+'Gewusst',rate==='ok'?'ok':'')}${btn('rate:'+i+':again',I('repeat',17)+'Wiederholen',rate==='again'?'again':'')}</div></details>
 <div class="status" role="status">${selfStatus(t)}</div></div>`
}
function adaptPlan(g){ 
 if(g.dataset.grafik!=='balkenplan')return
 function labels(){
  for(let row of $$('.bp-reihe',g)){
   let name=$('.bp-name',row),bar=$('.bp-balken',row)
   if(name&&bar&&!$('small',name)){
    const info=document.createElement('small');info.textContent=bar.title.slice(name.textContent.length+2);name.appendChild(info)
   }
  }
 }
 labels()
 new MutationObserver(labels).observe(g,{childList:true,subtree:true})
}
function checkInfo(k){
 const open=k.quiz.filter(q=>!shared.stats[q.id]?.ok)
 if(!open.length)return 'Check bestanden. Du kannst alle Aufgaben noch einmal üben.'
 const extra=open.some(q=>q.transfer)
 return (k.quiz.length-open.length)+' von '+k.quiz.length+' richtig. '+(extra?'Im Check wartet ein zusätzlicher Praxisfall auf dich. ':'')+'Zum Bestehen löst du die offenen Aufgaben richtig.'
}
function chapter(k){
 K=k;book=k.book
 const next=catalog[catalog.indexOf(k)+1]
 const summary=k.summary.replace(/(<li>Schema: )([^<]*?)(<\/li>)/g,(m,a,v,z)=>v.includes(' = ')?'<li>Schema<div class="formula">'+v.split(' = ').map((l,i)=>'<div>'+(i?'= ':'')+l+'</div>').join('')+'</div></li>':m)
 return `<div class="layout"><aside class="rail">${aside()}</aside>
 <div class="mobilebar">${btn('toc',I('toc',18)+`<span id="where">Kapitelinhalt</span>`)}${icon('notes','pen','Meine Notizen') }${icon('print','print','Drucken / PDF')}</div>
 <article><div id="intro" class="intro"><div class="titles"><div class="meta">LF ${num(k.field)}<i></i>Kapitel ${num(k.nummer)}<i></i>${I('clock',15)} ${k.minuten} Min.</div>
 <h1>${esc(k.titel)}</h1><p>${k.id==='kfb-4-3'?'Welches Angebot lohnt sich, wenn du erst einen Tag später zahlst?':esc(k.intro)}</p></div>${illustration(k)}</div>
 <div class="toolbar">${btn('full',I('book',18)+'Alle Erklärungen öffnen','desktop')}${k.cards.length?btn('review:0',I('layers',18)+'Karteikarten ('+k.cards.length+')','desktop'):''}${btn('jump:summary',I('page',17)+'Kurzfassung') }${btn('jump:test',I('exam',17)+'Selbsttest')}<div class="space"></div>${toggleMark()}</div>
 <p id="storage" ${onlineStorage?'hidden':''}>Dein Browser erlaubt hier nur vorübergehende Notizen und Lernstände.</p>
 ${k.parts.map(part).join('')}
 <section id="summary" class="part" tabindex="-1"><div class="mini">Vor der Prüfung</div><h2>Auf einen Blick</h2>${summary}<aside class="callout"><strong>Prüfungstipp</strong><p>${esc(k.tip)}</p></aside></section>
 <section id="test" class="part" tabindex="-1"><h2>Selbsttest</h2><p>Vergleiche deine Antwort mit der Musterlösung. „Wiederholen“ merkt die Frage sofort im Training vor.</p>${k.tests.map((x,i)=>self(i)).join('')}${k.quiz.length?`<div class="case next"><div class="mini">Kapitel abschließen</div><h3>Sitzt es?</h3><p>${checkInfo(k)}</p>${btn('app:check',I('target',18)+'Wissenscheck starten','primary')}</div>`:''}</section>
 <footer>${next&&next.book===book?btn('go:'+next.id,'<span class="mini">Nächstes Kapitel</span>'+esc(next.titel)):btn('browse','Alle Lernzettel') }<div>AzubiPass · Edition II</div></footer></article></div>`
}
function show(k,id='intro'){
 if(dialog.open)dialog.close()
 area=id==='intro'?'p0':id
 pageType='read'
 $('#main').innerHTML=chapter(k);header()

 document.title=k.titel+' · AzubiPass'
 $$('.sig').forEach(x=>{drawGraph(x);adaptPlan(x)})
 S.last[book]=k.id;S.book=book;save()
 jump(id,false)
 if(look && id.startsWith('p')){
  const section=$('#'+id),words=normalize(look).split(/\s+/).filter(t=>t&&!k.terms.includes(t))
  let els=$$('h2,h4,p,td,th,li,.ink button',section).filter(el=>!el.closest('.sig,.question,.self,.flash'))
  let best=els.find(el=>words.length&&words.every(t=>normalize(el.textContent).includes(t)))||els.find(el=>words.some(t=>normalize(el.textContent).includes(t)))
  if(best){
   for(let p=best.parentElement;p&&p!==section;p=p.parentElement)if(p.matches('details'))p.open=true
   if(best.closest('.extra'))best.closest('.extra').querySelector('details').open=true;best.classList.add('found'); best.scrollIntoView({block:'center',inline:'nearest'})
  }
 }
 look=''
}
function jump(id,focus=true){
 if(dialog.open)dialog.close()
 if(id==='intro'){window.scrollTo(0,0);setActive('p0');return}
 let t=document.getElementById(id);if(!t)return
 t.scrollIntoView({block:'start'});if(focus)t.focus({preventScroll:true});setActive(id)
}
function setActive(id){
 area=id
 let a=anchors()
 $$('#contents button').forEach((b,i)=>b.classList.toggle('active',a[i][0]===id))
 let w=$('#where');if(w)w.textContent=window.scrollY<130?'In diesem Kapitel':a.find(x=>x[0]===area)?.[1]||'Inhalt'
}
let scrolling=false
window.addEventListener('scroll',()=>{if(!scrolling){scrolling=true;requestAnimationFrame(()=>{
 scrolling=false
 if(pageType!=='read')return
 let a='p0';for(let el of $$('.part'))if(el.getBoundingClientRect().top<155)a=el.id
 setActive(a)
})}},{passive:true})



function switchJob(to,hash){
 if(to===job){visit(hash);return}
 try{
  const now=stored(),k='azubipass2-'+to
  if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({...fresh(),name:now.name,year:now.year,goal:now.goal}))
  localStorage.ap2job=to
 }catch{message('Der Browserspeicher ist voll oder gesperrt.');return}
 history.replaceState(null,'','#'+hash);location.reload()
}
function visit(id){
 if(location.hash.slice(1)===id){route();return}
 location.hash=id
}
function route(){
 let [id,p]=location.hash.slice(1).split('~')
 const other=(id==='library'?p:id.split('-')[0])
 if(other!==job&&Object.hasOwn(books,other)){switchJob(other,location.hash.slice(1));return}
 if(id==='library'){library();return}
 let k=all[id]||all[S.last[book]]||all['kfb-4-3']
 show(k,(/^(p[0-5]|test|summary)$/.test(p)&&(!p.startsWith('p')||k.parts[+p[1]]))?p:'intro')
}
function bookButtons(){return `<div class="bookbuttons">${Object.entries(books).map(([v,n])=>btn('book:'+v,I('bag',18)+n,v===book?'current':'')).join('')}</div>`}
function listRow(k,id='',info=''){
 const notes=Object.keys(S.memo).some(x=>S.memo[x]&&x.startsWith(k.id+'.'))
 let done=k.parts.filter((_,i)=>S.done[k.id+'p'+i]).length
 return btn('go:'+k.id+(id?'~'+id:''),`<span class="kno">${num(k.nummer)}</span><span class="titleRow"><b>${esc(k.titel)}</b><small>${info?esc(info):'LF '+num(k.field)+' · '+k.minuten+' Min.'}${done?' · '+done+'/'+k.parts.length+' verstanden':''}</small></span><span class="statusicons">${notes?I('pen',16):''}${S.marks[k.id]?I('save',16):''}</span>`,'row')
}
function list(q=''){
 let terms=normalize(q).trim().split(/\s+/), fields=D[book],n=0
 let s=fields.map(l=>{
  if(year&&l.lehrjahr!=year)return ''
  let rows=l.kapitel.map(k=>{
   if(filter==='marks'&&!S.marks[k.id])return ''
   let note=Object.keys(S.memo).find(x=>x.startsWith(k.id+'.')&&S.memo[x])
   if(filter==='notes'&&!note)return ''
   if(filter==='repeat'&&!k.tests.some(t=>isDue(shared,t)))return ''
   let pos=-1,txt=''
   if(q.trim()&&!terms.every(x=>k.terms.includes(x))){
    pos=k.parts.findIndex(p=>terms.every(x=>normalize(p.title).includes(x)||k.terms.includes(x)))
    if(pos<0)pos=sections[k.id].findIndex((p,i)=>terms.every(x=>p.includes(x)||k.terms.includes(x)||normalize(S.memo[k.id+'.'+i]||'').includes(x)))
    if(pos<0)return ''
   }else if(filter==='notes')pos=Number(note.split('.').pop())
   let dest=pos>=0?'p'+pos:''
   if(pos>=0)txt=filter==='notes'?S.memo[k.id+'.'+pos].slice(0,120):k.parts[pos].title
   if(filter==='repeat'){
    const count=k.tests.filter(t=>isDue(shared,t)).length
    dest='test';txt=count+(count===1?' Selbsttestfrage fällig':' Selbsttestfragen fällig')
   }
   n++
   return listRow(k,dest,txt)
  }).join('')
  if(!rows)return ''
  return `<details class="lf" ${q||filter!=='all'||year||expanded===l.nummer?'open':''}><summary><span class="lfnr">LF ${num(l.nummer)}</span><span><b>${esc(shortNames[book][l.nummer-1])}</b><small>${esc(l.titel)}</small></span>${I('down',18)}</summary>${rows}</details>`
 }).join('')
 $('#result').innerHTML=`<div class="mini">${n} Kapitel</div>`+(s||`<p>${q?'Kein Treffer. Probiere einen kürzeren Suchbegriff.':filter==='marks'?'Über „Merken“ sammelst du hier deine Kapitel.':filter==='repeat'?'Aktuell sind keine Selbsttestfragen fällig.':'Deine Abschnittsnotizen erscheinen hier.'}</p>`)
}
function library(search=false){
 dialog.close();pageType='library';document.title='Lernzettel · AzubiPass';header()
 let k=all[S.last[book]]
 expanded=k?.field||1
 $('#main').innerHTML=`<div class="library"><div class="mini">AzubiPass · Edition II</div><h1>Deine Lernzettel</h1>${bookButtons()}
 <label class="find">${I('search',21)}<input type="search" id="query" placeholder="Kapitel, Begriffe oder Notizen suchen" aria-label="Alle Lernzettel dieses Berufs durchsuchen" autocomplete="off"></label>
 <div class="filters">${[['all','Alle'],['marks','Gemerkt'],['notes','Notizen'],['repeat','Wiederholen']].map(([a,t])=>btn('filter:'+a,t,a===filter?'current':'')).join('')}
 <label class="year"><select id="year" aria-label="Lehrjahr">${[0,1,2,3].map(y=>`<option value="${y}" ${year===y?'selected':''}>${y?y+'. Lehrjahr':'Alle Lehrjahre'}</option>`).join('')}</select>${I('down',16)}</label></div>
 ${k?`<div id="recent"><span class="mini">Zuletzt geöffnet</span>${listRow(k)}</div>`:''}<div id="result"></div><footer>Dein Fortschritt bleibt in diesem Browser.</footer></div>`
 window.scrollTo(0,0)
 $('#query').oninput=e=>updateList()
 $('#year').onchange=e=>{year=Number(e.target.value);updateList()}
 updateList()
 if(search)$('#query').focus()
}
function updateList(){if($('#recent'))$('#recent').hidden=!!$('#query').value||filter!=='all'||year!==0;list($('#query').value)}
function notes(i){
 pop('Meine Notizen',`<p class="context">${esc(K.titel)}</p>${K.parts.map((p,j)=>`<label class="entry">${num(j+1)} · ${esc(p.title)}<textarea data-memo="${j}" maxlength="3000" rows="3" placeholder="Was möchtest du dir merken?">${esc(S.memo[K.id+'.'+j])}</textarea></label>`).join('')}<small id="saveStatus">${onlineStorage?'Automatisch in diesem Browser gespeichert.':'Nur für diese Sitzung verfügbar.'}</small>`)
 if(i!==undefined) $('textarea[data-memo="'+i+'"]',dialog).focus()
}
function ask(i){
 let x=K.id+'.'+i
 pop('Gruppe fragen',`<p class="context">LF ${K.field} · ${esc(K.titel)}<br>${esc(K.parts[i].title)}</p><label class="entry">Deine Frage<textarea data-draft="${x}" rows="5" maxlength="1600" placeholder="Was ist dir noch unklar?">${esc(S.draft[x])}</textarea></label><p class="hint">Deine Frage geht mit dem Kapitel in deine Lerngruppe. Du kannst sie dort vor dem Senden noch ändern.</p><div class="options">${btn('app:fragen',I('chat',17)+'Weiter zur Gruppe','ok')}${btn('copy:'+i,I('copy',17)+'Frage kopieren')}</div><div role="status" id="copyhint"></div>`)
 $('textarea',dialog).focus()
}
document.addEventListener('input',e=>{
 let d=e.target.dataset,v=e.target.value
 if(d.answer){S.answer[d.answer]=v}
 else if(d.draft)S.draft[d.draft]=v
 else if(d.memo!==undefined){
  let j=d.memo; S.memo[K.id+'.'+j]=v
  $('#ink'+j).innerHTML=v?btn('note:'+j,I('pen',17)+esc(v)):''
  $('.rail').innerHTML=aside()
 }else return
 save();if($('#saveStatus'))$('#saveStatus').textContent=onlineStorage?'In diesem Browser gespeichert.':'Nur für diese Sitzung verfügbar.'
})
document.addEventListener('toggle',e=>{
 if(e.target.matches?.('details.deep')&&$('.toolbar .desktop'))$('.toolbar .desktop').innerHTML=I('book',18)+($('.deep:not([open])')?'Alle Erklärungen öffnen':'Erklärungen schließen')
},true)
if('scrollRestoration' in history)history.scrollRestoration='manual'
window.addEventListener('hashchange',route)
document.addEventListener('click',async e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.matches('.term')){if(dialog.open&&dialog.classList.contains('wide')){
 let hint=$('.termhint',dialog);if(!hint){hint=document.createElement('p');hint.className='termhint';$('.din',dialog).prepend(hint)}
 hint.textContent=b.textContent+' · '+b.dataset.info;hint.scrollIntoView({block:'nearest'});return}
 pop(b.textContent,`<p class="definition">${esc(b.dataset.info)}</p>`);return}
 if(!b.dataset.do)return
 let [a,j,z,y]=b.dataset.do.split(':'),i=+j
 switch(a){
 case 'go':look=$('#query')?.value.trim()||'';visit(j);break
 case 'browse':filter='all';year=0;visit('library~'+book);break
 case 'search':
  filter='all';year=0
  if(pageType==='library')library(true)
  else {window.addEventListener('hashchange',()=>$('#query')?.focus(),{once:true});visit('library~'+book)}
  break
 case 'profession':pop('Ausbildungsberuf',bookButtons());break
 case 'book':switchJob(j,'library~'+j);break
 case 'app':
  if(j==='home')return toApp('home',false)
  if(j==='fragen'){try{sessionStorage.setItem('ap2-frage',$('textarea',dialog).value.trim())}catch{}}
  return toApp(j)
 case 'filter':filter=j;$$('.filters button').forEach(x=>x.classList.toggle('current',x===b));updateList();break
 case 'jump':jump(j);break
 case 'review':review(i,z==='flip');break
 case 'full':{let expand=!!$('.deep:not([open])');$$('.deep').forEach(x=>x.open=expand);b.innerHTML=I('book',18)+(expand?'Erklärungen schließen':'Alle Erklärungen öffnen');break}
 case 'toc':pop('In diesem Kapitel',toc()+(K.cards.length?btn('review:0',I('layers',18)+'Karteikarten üben','primary'):'')+'<div class="tools">'+chapterTools()+'</div>'+btn('lf',I('book',17)+'Andere Kapitel','primary'));break
 case 'lf':pop('LF '+num(K.field)+' · '+K.short,D[book][K.field-1].kapitel.map(x=>listRow(x)).join(''));break
 case 'close':dialog.close();break
 case 'table':showTable(b.nextElementSibling.outerHTML);break
 case 'same':showTable(tableTools(K.parts[i].blocks[+z][1]));break
 case 'day':day(j);break
 case 'print':window.print();break
 case 'bookmark':S.marks[K.id]=!S.marks[K.id];save();b.outerHTML=toggleMark();message(S.marks[K.id]?'In „Gemerkt“ abgelegt':'Lesezeichen entfernt');break
 case 'done':{let x=K.id+'p'+j;S.done[x]=!S.done[x];save();b.outerHTML=doneBtn(i);$('#contents').innerHTML=toc();break}
 case 'notes':notes();break
 case 'note':notes(j);break
 case 'ask':ask(j??(area.startsWith('p')?+area[1]:0));break
 case 'copy':{
 let v=$('textarea',dialog).value.trim(),r=$('#copyhint')
 if(!v){r.textContent='Schreib zuerst deine Frage.';break}
 let t=books[book]+' · LF '+K.field+' · '+K.titel+' · '+K.parts[i].title+'\n'+v
 try{await navigator.clipboard.writeText(t);r.textContent='Frage mit Abschnitt kopiert.'}catch{r.innerHTML='<textarea rows="4" readonly aria-label="Text zum Kopieren">'+esc(t)+'</textarea>'; $('textarea',r).select()}
 break}
 case 'rate':{
  const question=K.tests[i]
  save({question,value:z})
  if(!onlineStorage){$('.status',b.closest('.self')).textContent='Bewertung nicht gespeichert.';break}
  $$('button',b.parentNode).forEach(el=>el.className=el===b?z:'')
  $('.status',b.closest('.self')).textContent=selfStatus(question)
  break
 }
 case 'mc':case 'match':{
 const q=K.quiz[i],option=q.optionen?.[+z]
 let ok=a==='mc'?option.richtig:q.kategorien[+y]===q.aufgaben[+z].loesung
 $$('button',b.parentNode).forEach(el=>el.className=el===b?(ok?'ok':'wrong'):'')
 let f=b.parentNode.nextElementSibling
 f.className='feedback '+(ok?'good':'error')
 f.innerHTML=(ok?'<b>Richtig. </b>':'<b>Versuch es noch einmal. </b>')+fmt(option?.echo||'')
 break}
 case 'calc':$('#freecalc').open=true;$('#freecalc').scrollIntoView();break
 }
})
route()
// Zurück aus der App: Lernstand kann neuer sein
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.addEventListener('storage',e=>{if(e.key===key)try{take(stored())}catch{}})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
window.Leser={all,catalog,show,visit,get kapitel(){return K}}
})().catch(err=>{console.error(err);document.getElementById('main').innerHTML='<div class="library"><h1>Lernzettel konnten nicht geladen werden</h1><p>Prüfe deine Verbindung und lade die Seite neu.</p></div>'})
