/* AzubiPass · Zwischenspeicher
   Erzeugt von quellen/gemeinsames.py — nicht von Hand bearbeiten.

   Eine Fassung = ein Speicher mit genau den Dateien dieses Baus. Jede Datei
   hat einen Prüfwert (SHA-256). Installiert wird nur, wenn ALLE Dateien
   ankommen und ALLE Prüfwerte stimmen – sonst bleibt die bisherige Fassung
   unverändert in Betrieb, und beim nächsten Besuch wird es neu versucht.
   Später wird nichts aus dem Netz in den Speicher einer Fassung nachgefüllt:
   So kann es kein Gemisch aus zwei Fassungen geben (Gesamtaudit A04).

   Bewusst ohne skipWaiting: Eine neue Fassung übernimmt nicht mitten im Lesen,
   sondern meldet sich in der App und wartet, bis jemand sie anfordert. */

var SPEICHER = "azubipass-df73b25a96d6775a";
var VORRAT = {
  "./": "4a6fb745b3dc7cdaa6104f6669d576cb6b92146262b0b8743424c7bf27b0dbd9",
  "app.html": "4a6fb745b3dc7cdaa6104f6669d576cb6b92146262b0b8743424c7bf27b0dbd9",
  "buchfuehrung.html": "8e2029a34d10619403424bafc9712cead73c260d2f8791f4a34e3aab9c4b3194",
  "datenschutz.html": "a8d08f21769436967fe55ac5a594f338c8b060bac3555778c3f7b34dac5354a5",
  "ik2024-lf01.html": "7d62e0ffaf649f631257fea82e48612e09c60686dab910142a45fb733053349c",
  "ik2024-lf02.html": "bb96a87950221081cd58a6ff11938bf60b2e4929e960efcfbee13eab522a14b6",
  "ik2024-lf03.html": "c8cd7d2973ad2da52b5460f5ade72105260c10d9d202b2ab4062d05c5bc5e2ba",
  "ik2024-lf04.html": "4e0f855d4636e1df14fee5d7d382fe4fc6f66bc5752960bd658e8a1f57d5ed87",
  "ik2024-lf05.html": "bd8cb586c66b46e1530145ed300066904dfa9a0f475dbc9bffb50d36aa6689ee",
  "ik2024-lf06.html": "de6d7c63e028abb389fcabd2634ebf6575ca64bc8bcf8d5bd7e5c629d76939c9",
  "ik2024-lf07.html": "413864ce2eee5bf031baddcb0715c81606339ec5c0d49c024daaa5f7d15502ed",
  "ik2024-lf08.html": "e672b2c7ff6ce371f6ce5f1a66297d7db62bee3036423c80d76bb06384358913",
  "ik2024-lf09.html": "006870d2a38da52a2e17f7b3e7baf83bb7fcefbbbea5d6f5a4afce5ae45734a3",
  "ik2024-lf10.html": "c89a687523ad883626a34d584504397f8d5eefa57fc6368c91ce607b4a96d1f4",
  "ik2024-lf11.html": "9f3999c00479a14faf8124ed905e72dad67084ca442a0f073c30a73020eddf3d",
  "ik2024-lf12.html": "ef9830fcb0e7124ccc62470eeb7e697881ed0978adc4dd3bbee524ad45e774d3",
  "ik2024-lf13.html": "62ea2cd7ab6398c0b6595cc2e9b28f1dd284499b1a36c6070ced52a367bf3c23",
  "impressum.html": "5c7dddb5aae1ce5ee624d064dd310364d8c59549bb94bf84e0cc551cb8cc0548",
  "index.html": "4a6fb745b3dc7cdaa6104f6669d576cb6b92146262b0b8743424c7bf27b0dbd9",
  "landing.html": "fec212394ccff539cbc75ea0c7e0a66b1cef04f1418859c3c3ba6afab7672d48",
  "lf1.html": "e63a47045667c6c2923d452a8bc65e39cc7dae795f402cd1fd9f0edca77e8761",
  "lf10.html": "09283e2281121145c60fe125176e41ab647c113d1137ef4b345d97c1a798f926",
  "lf11.html": "313693d045cec946ebe0a6565573c265efece4fd8904a71c79081d4f8b116710",
  "lf12.html": "c82620285e81406b4b3da8c95d9bce1367935358b6afefab32c529a5721bb6db",
  "lf13.html": "ee64f54fbd01fca44eb7478810572456b864c917668f406feb6dd97e352d6914",
  "lf2.html": "cdd8976fcff922c4030c77c9cf2912d2acd560be78c05b8609d2be37d6a3563a",
  "lf3.html": "37460840deb42fb77d692f8f2905da8b263ac57c6eb3aaf671e7ddfb8c1d0fc0",
  "lf4.html": "3b77ccc3e5f3556a0f83dddd8a11dd29890c48bd2132692e4e67074869062b71",
  "lf5.html": "c0d421df7a1f1febfea0d99360b973e22a787b0cc25db4b9e2dee18154ae7190",
  "lf7.html": "40a741be79a4021fd6c39ded7e2e0ec48e2809676e73417faa670bf7e5a8a515",
  "lf8.html": "f7745e3f025f7d5c064298f350aed9c2ee3af1f534d387c4076417049f0c3fa0",
  "lf9.html": "3537e4ce9af76fc534abc86e65d0fb39f3c5bcc460d8a9ec06d2448e10933b11",
  "manifest.webmanifest": "2494f22d045fc9647f6b1ae68a6b9cf0c029572ab26dc09f90778f9e42d7ca0a",
  "mittel/app.js": "46011fa8dbff17e252955525edc26b927a7a3effc93ea6df595e20a1897d3c84",
  "mittel/aufgaben.js": "5f899d4739673a7c7e70d9ec8705aafbb0b0fdf63092b3fe2916722c1712fcaf",
  "mittel/aufgaben.json": "eb9c3a026252ca0e0a836b944ab11f840c22a308ad88a49d54bb3d47ba301d6a",
  "mittel/azubipass-logo.png": "6fbfaa65da67de20b628b6d5415a8a46c95ceeaa5c6638492e2860e7d6e98973",
  "mittel/azubipass-symbol.png": "82cddbb695cbba0a09d3b933eb4b178e221463e015b962d8013cdff580d4a692",
  "mittel/azubipass.css": "4ba19916f67d6a2a8690310e2b33f0b0807fa576794336d108b22c2e7f7a911c",
  "mittel/azubipass.js": "936eab2c0d74444f0212d11b14b1807c7f3a2a65066870a0821562628b741685",
  "mittel/community-ansicht.js": "00e3cbae412cc79188537f71b3edbc4ff78741ea60c17e2358157f65ea98a781",
  "mittel/community-beitraege.js": "3b5e08ef5991386cc473798cb3d53c86d37a9e19375d87ec948924e7b06f15ab",
  "mittel/community-gruppen.js": "a519bc6fbcc8b66019c4cdecbb14f8472d77f9bccf3e65493c24f4d7389cbe7a",
  "mittel/community-moderation.js": "a4857c4397ac6b43598aedb399d74edb761c2c388b5e7428e98a905a28617c3a",
  "mittel/community.js": "ac8211fb2d0d87fb41f18a4a66c6ac1389162fc2f6c99398965a261bf8dbedf7",
  "mittel/ibm-plex-mono-400-latin-ext.woff2": "6bc0f226a5b7884a8170e3f62c63d7675609d4631bdc5931b5cdab81821f00eb",
  "mittel/ibm-plex-mono-400-latin.woff2": "08949f728dc52d528e69b1667d15c89a5686a4ee9a296ff90983985f99c380f7",
  "mittel/ibm-plex-mono-500-latin-ext.woff2": "6bb06407c97584b0867a959e05e8874693bfeb8c317de190811c51598f2d99ea",
  "mittel/ibm-plex-mono-500-latin.woff2": "01d285447409c8a588692162439a038b8cbd7871309ee20267b0d2d91c6e8e22",
  "mittel/ibm-plex-sans-400-latin-ext.woff2": "d160e20920ae4d6556518d352d3af27a74e9b0de3d8fe17b1c1044fc75aa2f81",
  "mittel/ibm-plex-sans-400-latin.woff2": "e2291e842cf5af167122a22881a740c7f2dda7716f1e8cd76680264f4a859470",
  "mittel/ibm-plex-sans-500-latin-ext.woff2": "d160e20920ae4d6556518d352d3af27a74e9b0de3d8fe17b1c1044fc75aa2f81",
  "mittel/ibm-plex-sans-500-latin.woff2": "e2291e842cf5af167122a22881a740c7f2dda7716f1e8cd76680264f4a859470",
  "mittel/ibm-plex-sans-600-latin-ext.woff2": "d160e20920ae4d6556518d352d3af27a74e9b0de3d8fe17b1c1044fc75aa2f81",
  "mittel/ibm-plex-sans-600-latin.woff2": "e2291e842cf5af167122a22881a740c7f2dda7716f1e8cd76680264f4a859470",
  "mittel/inhalt.json": "56ba72a5f11749997a6eab7b4af3c1ea3aecb0c586cc6951a760590e5895d63f",
  "mittel/kern.js": "1c8be54334db2225ef62dc88d2bc1f149df1906a68f6434b5ec2d91849404ba8",
  "mittel/landing.css": "0b218989082f9941e5f807495966220cdc95af123fff9cf95f2206acaff37e68",
  "mittel/landing.js": "45f3e408fe449b93d167187b302d8198af2c7f9192fa87f1632224718c88f194",
  "mittel/lernstand-sync.js": "dd5ccafff9424a58f6a9d211b6f6950db3b1f1a1d87b485c5810accebf126fa9",
  "mittel/schriften.css": "751fec1c351de1ff2d2d9274f9d5fa1ef3578751b4ad664489fbed92144a69b1",
  "mittel/source-serif-4-400-latin-ext.woff2": "155f6e701097cc269cf8d5d7ac86795f263f1afbeb47c14d1d747108c9335389",
  "mittel/source-serif-4-400-latin.woff2": "f2ea9c12d2fe9bd3a9589b02ad2c0909da88f30938c91adc838c4f4098f9f9e0",
  "mittel/source-serif-4-600-kursiv-latin-ext.woff2": "ce3fd3b624f3c6749b967c4cbf14aefb887f169d8fddc1053c745d91a6de439a",
  "mittel/source-serif-4-600-kursiv-latin.woff2": "a73991f26aea1fd32b8d172d29f5c8c86d458ad8671401caacb3fc3fd558b375",
  "mittel/source-serif-4-600-latin-ext.woff2": "155f6e701097cc269cf8d5d7ac86795f263f1afbeb47c14d1d747108c9335389",
  "mittel/source-serif-4-600-latin.woff2": "f2ea9c12d2fe9bd3a9589b02ad2c0909da88f30938c91adc838c4f4098f9f9e0",
  "mittel/source-serif-4-700-latin-ext.woff2": "155f6e701097cc269cf8d5d7ac86795f263f1afbeb47c14d1d747108c9335389",
  "mittel/source-serif-4-700-latin.woff2": "f2ea9c12d2fe9bd3a9589b02ad2c0909da88f30938c91adc838c4f4098f9f9e0",
  "mittel/suche.json": "a318080698c1d09b494be20d8624ad0c0603c2b0237d73181f37e9891c6790d9",
  "mittel/supabase.js": "50db96e85947966782e7a3f4252a59dd8285f1ca00c1718a4079ed621e10bae1",
  "mittel/symbol-v1-180.png": "718223b0c01694f646fc25b5d0c384fcbc825381b2d7fdc484ae8d1bee5e2711",
  "mittel/symbol-v1-192.png": "e0b355299d9fce7756c6e251095869599ad87706b7d8f4bbb6abdde89493f63e",
  "mittel/symbol-v1-32.png": "3d3c534fed31bcc2a086ec56f744bb0a5a2defd0246c8f6bd81ba6f9b82e6998",
  "mittel/symbol-v1-512.png": "689d35e853287622462aa23a4a4153ac9a1c7a2e0a72ab179956dbe56959896c"
};

function hex(puffer) {
  return Array.prototype.map.call(new Uint8Array(puffer), function (b) {
    return ("0" + b.toString(16)).slice(-2);
  }).join("");
}

function holen(pfad, pruefwert) {
  return fetch(new Request(pfad, { cache: "reload" })).then(function (antwort) {
    if (!antwort.ok) throw new Error(pfad + ": " + antwort.status);
    return antwort.arrayBuffer().then(function (puffer) {
      return crypto.subtle.digest("SHA-256", puffer).then(function (wert) {
        if (hex(wert) !== pruefwert) throw new Error(pfad + ": andere Fassung");
        return [pfad, new Response(puffer, { status: 200, headers: antwort.headers })];
      });
    });
  });
}

self.addEventListener("install", function (e) {
  var namen = Object.keys(VORRAT);
  e.waitUntil(
    Promise.all(namen.map(function (n) { return holen(n, VORRAT[n]); }))
      .then(function (alle) {
        return caches.open(SPEICHER).then(function (c) {
          return Promise.all(alle.map(function (x) { return c.put(x[0], x[1]); }));
        });
      })
      .catch(function (fehler) {
        // Halbe Fassung wegwerfen; die Installation scheitert sichtbar.
        return caches.delete(SPEICHER).then(function () { throw fehler; });
      })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (namen) {
    return Promise.all(namen.map(function (n) {
      return n !== SPEICHER && n.indexOf("azubipass-") === 0 ? caches.delete(n) : null;
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (e) {
  if (e.data === "uebernehmen") self.skipWaiting();
});

/* Weg einer Anfrage relativ zum Geltungsbereich, so wie er im VORRAT steht
   ("./" für die Startseite). null = gehört nicht zu dieser App. */
function vorratsName(url) {
  var basis = new URL(self.registration.scope).pathname;
  if (url.pathname.indexOf(basis) !== 0) return null;
  var rest = decodeURIComponent(url.pathname.slice(basis.length));
  return rest === "" ? "./" : rest;
}

/* Gesamtaudit G01: Eine Datei, die zu dieser Fassung gehört, aber im Speicher
   fehlt (entfernt, Speicher geleert), kommt nur aus dem Netz, wenn ihr
   Prüfwert genau passt – dann wird sie auch wieder abgelegt. Sonst gibt es
   einen klaren Hinweis statt einer Datei aus einer anderen Fassung. */
function fehltImSpeicher(c, anfrage, name) {
  return holen(name, VORRAT[name]).then(function (x) {
    return c.put(x[0], x[1].clone()).then(function () { return x[1]; }, function () { return x[1]; });
  }).catch(function () {
    if (anfrage.mode === "navigate") {
      return new Response(
        '<!doctype html><html lang="de"><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>AzubiPass</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 20px;line-height:1.5">' +
        '<h1 style="font-size:1.4rem">Diese Seite fehlt im Offline-Speicher</h1>' +
        '<p>Die gespeicherte Fassung der App ist unvollständig. Öffne die App mit Internetverbindung neu, dann wird sie wieder vollständig geladen.</p>' +
        '<p><a href="./">Zur Startseite</a></p></body></html>',
        { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    return new Response("", { status: 503, statusText: "Nicht in dieser Fassung verfuegbar" });
  });
}

self.addEventListener("fetch", function (e) {
  var anfrage = e.request;
  if (anfrage.method !== "GET") return;
  var url = new URL(anfrage.url);
  if (url.origin !== self.location.origin) return;
  var name = vorratsName(url);

  e.respondWith(caches.open(SPEICHER).then(function (c) {
    // Nur aus der eigenen Fassung – nie aus einem anderen Speicher.
    return c.match(anfrage, { ignoreSearch: true }).then(function (treffer) {
      if (treffer) return treffer;
      // Gehört zur Fassung, fehlt aber: nur mit passendem Prüfwert.
      if (name !== null && Object.prototype.hasOwnProperty.call(VORRAT, name)) {
        return fehltImSpeicher(c, anfrage, name);
      }
      // Nicht im Vorrat: durchreichen, aber nicht in diese Fassung legen.
      return fetch(anfrage).catch(function () {
        return anfrage.mode === "navigate" ? c.match("app.html") : Response.error();
      });
    });
  }));
});
