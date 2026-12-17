/* Zwischenspeicher der Edition II. Fassung und Dateiliste setzt build_edition.py.
   Netz zuerst, ohne Verbindung aus dem Speicher. Eigener Namensraum, damit sich
   die bisherige App (azubipass-…) und diese Variante nicht gegenseitig leeren. */
const cache='ap-edition2-cf820cb78604'
const files=["./", "app.js", "engine.js", "fonts.css", "ibm-plex-sans.woff2", "icon192.png", "icon512.png", "icons.js", "ik.json", "index.html", "kfb.json", "klausur.js", "lernzettel.css", "lernzettel.html", "lernzettel.js", "logo.svg", "manifest.webmanifest", "pruefung.css", "pruefung.js", "route.webp", "social.js", "source-serif-4.woff2", "style.css", "../mittel/community.js", "../mittel/supabase.js"]
const own=new Set(files.map(f=>new URL(f,self.registration.scope).href))
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('ap-edition2-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 const url=e.request.url.split(/[?#]/)[0]
 if(e.request.method!=='GET'||!own.has(url))return
 e.respondWith(fetch(e.request).catch(()=>caches.open(cache).then(c=>c.match(url))))
})
