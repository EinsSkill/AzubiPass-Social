/* Edition II · Rechenkern und Belegformat aus AzubiPass (aufgaben.js, 75f047e).
   Ohne die globale Sitzung der alten App. Jeder Durchlauf hat einen stabilen Seed. */
const Klausur=(()=>{
 'use strict'
  function zahlText(n) {
    return Number(n).toLocaleString("de-DE",
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  // Deutsche Gruppierung und Dezimalkomma oder Dezimalpunkt ohne Gruppierung.
  function zahlLesen(raw){
    const text=String(raw??'').trim().replace(/\s/g,'').replace(/€$/,'')
    if(/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(text))return Number(text.replaceAll('.','').replace(',','.'))
    if(!/^-?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(text))return null
    return Number(text.replace(',','.'))
  }
  var FUNKTIONEN = {
    runde: function (x, n) {
      var f = Math.pow(10, n === undefined ? 0 : n);
      return Math.round((x + Number.EPSILON) * f) / f;
    },
    abrunden: Math.floor,
    aufrunden: Math.ceil,
    min: Math.min,
    max: Math.max,
    abs: Math.abs
  };

  var MARKEN = /\s*(\d+\.?\d*|[A-Za-z_][A-Za-z0-9_]*|>=|<=|==|!=|&&|\|\||[-+*/(),<>])/g;

  function zerlegen(quelle) {
    var marken = [], pos = 0, m;
    MARKEN.lastIndex = 0;
    while ((m = MARKEN.exec(quelle)) !== null) {
      if (m.index !== pos) break;
      marken.push(m[1]);
      pos = MARKEN.lastIndex;
    }
    if (pos !== quelle.length) {
      throw new Error("Unverständlicher Ausdruck ab Zeichen " + (pos + 1) + ": " + quelle);
    }
    return marken;
  }

  function rechne(ausdruck, werte) {
    var marken = zerlegen(String(ausdruck)), i = 0;

    function schau() { return marken[i]; }
    function nimm(erwartet) {
      var t = marken[i++];
      if (erwartet && t !== erwartet) {
        throw new Error("„" + erwartet + "“ erwartet, „" + t + "“ gefunden");
      }
      return t;
    }

    function oder() {
      var l = und();
      while (schau() === "||") { nimm(); l = (und() || l); }
      return l;
    }
    function und() {
      var l = vergleich();
      while (schau() === "&&") { nimm(); var r = vergleich(); l = (l && r); }
      return l;
    }
    function vergleich() {
      var l = summe();
      var op = schau();
      if (op === ">" || op === "<" || op === ">=" || op === "<=" ||
          op === "==" || op === "!=") {
        nimm();
        var r = summe();
        if (op === ">") return l > r;
        if (op === "<") return l < r;
        if (op === ">=") return l >= r;
        if (op === "<=") return l <= r;
        if (op === "==") return Math.abs(l - r) < 1e-9;
        return Math.abs(l - r) >= 1e-9;
      }
      return l;
    }
    function summe() {
      var l = produkt();
      while (schau() === "+" || schau() === "-") {
        var op = nimm();
        var r = produkt();
        l = op === "+" ? l + r : l - r;
      }
      return l;
    }
    function produkt() {
      var l = vorzeichen();
      while (schau() === "*" || schau() === "/") {
        var op = nimm();
        var r = vorzeichen();
        if (op === "/" && r === 0) throw new Error("Teilung durch null: " + ausdruck);
        l = op === "*" ? l * r : l / r;
      }
      return l;
    }
    function vorzeichen() {
      if (schau() === "-") { nimm(); return -vorzeichen(); }
      if (schau() === "+") { nimm(); return vorzeichen(); }
      return wert();
    }
    function wert() {
      var t = schau();
      if (t === undefined) throw new Error("Ausdruck bricht ab: " + ausdruck);
      if (t === "(") { nimm(); var w = oder(); nimm(")"); return w; }
      if (/^\d/.test(t)) { nimm(); return parseFloat(t); }
      if (/^[A-Za-z_]/.test(t)) {
        nimm();
        if (schau() === "(") {
          if (!Object.prototype.hasOwnProperty.call(FUNKTIONEN, t)) {
            throw new Error("Unbekannte Funktion: " + t);
          }
          nimm("(");
          var args = [];
          if (schau() !== ")") {
            args.push(oder());
            while (schau() === ",") { nimm(); args.push(oder()); }
          }
          nimm(")");
          return FUNKTIONEN[t].apply(null, args);
        }
        if (!werte || !Object.prototype.hasOwnProperty.call(werte, t)) {
          throw new Error("Unbekannte Größe: " + t);
        }
        return werte[t];
      }
      throw new Error("Unerwartetes Zeichen „" + t + "“ in: " + ausdruck);
    }

    var ergebnis = oder();
    if (i !== marken.length) throw new Error("Rest nach dem Ausdruck: " + ausdruck);
    return ergebnis;
  }

  /* ================================================== Zufall mit Gedächtnis

     Ein Seed, eine Klausur. Ohne das wäre „dieselbe Klausur noch einmal" nicht
     möglich und ein Neuladen mitten in der Bearbeitung würde alle Zahlen
     austauschen.                                                              */

  function saat(text) {
    var h = 2166136261;
    text = String(text);
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function wuerfel(seed) {
    var a = saat(seed) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function neuerSeed() {
    return Date.now().toString(36) + "-" +
      Math.floor(Math.random() * 1679616).toString(36);
  }

  /* ================================================== Werte ziehen */

  var VERSUCHE = 240;

  function werteZiehen(b, seed) {
    if (!b.variablen) return {};
    for (var runde = 0; runde < VERSUCHE; runde++) {
      var w = {}, r = wuerfel(seed + "#" + b.id + "#" + runde), name;
      for (name in b.variablen) {
        if (!Object.prototype.hasOwnProperty.call(b.variablen, name)) continue;
        var v = b.variablen[name];
        if (typeof v === "number") { w[name] = v; continue; }
        if (v.fest !== undefined) { w[name] = v.fest; continue; }
        var schritt = v.schritt || 1;
        var stufen = Math.floor((v.bis - v.von) / schritt) + 1;
        w[name] = v.von + Math.floor(r() * stufen) * schritt;
        // Gleitkommareste bei Schrittweiten wie 0,5 wegputzen
        w[name] = Math.round(w[name] * 1e6) / 1e6;
      }
      for (name in (b.abgeleitet || {})) {
        if (!Object.prototype.hasOwnProperty.call(b.abgeleitet, name)) continue;
        w[name] = rechne(b.abgeleitet[name], w);
      }
      if (!b.pruefung_variablen || rechne(b.pruefung_variablen, w) === true) {
        return w;
      }
    }
    throw new Error("Baustein " + b.id + ": pruefung_variablen ist in " +
                    VERSUCHE + " Ziehungen nie erfüllt worden.");
  }
  function entschaerfen(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Ein Wert kann selbst noch einen Platzhalter enthalten — „{netto}" aus den
     Vorgaben wird erst hier zur gewürfelten Zahl. */
  function fuellen(text, w) {
    return String(text == null ? "" : text).replace(/\{([A-Za-z_][A-Za-z0-9_]*)\}/g,
      function (ganz, name) {
        if (w && Object.prototype.hasOwnProperty.call(w, name)) {
          return typeof w[name] === "number" ? zahlText(w[name]) : String(w[name]);
        }
        return ganz;
      });
  }

 function belegHtml(anlage,w,vorrat){
    var vorlage = vorrat.belege[anlage.beleg];
    var gefuellt = anlage.beleg_gefuellt || { werte: {}, zeilen: [] };
    if (!vorlage) return null;
    var werte = {}, k;
    for (k in gefuellt.werte) werte[k] = fuellen(gefuellt.werte[k], w);
    var zeilen = (gefuellt.zeilen || []).map(function (z) {
      var neu = {};
      for (var f in z) neu[f] = fuellen(z[f], w);
      return neu;
    });

    if (vorlage.saldo_fortschreiben) {
      var alt = zahlLesen(werte.saldo_alt) || 0;
      zeilen.forEach(function (z) {
        alt += (zahlLesen(z.haben) || 0) - (zahlLesen(z.soll) || 0);
      });
      werte.saldo_neu = zahlText(alt);
      werte.saldo_alt = zahlText(zahlLesen(werte.saldo_alt) || 0);
    }

    var marke = vorlage.marke;
    var html = vorlage.html;
    if (marke) {
      var muster = new RegExp("<!--\\s*" + marke + ":start\\s*-->([\\s\\S]*?)<!--\\s*" +
                              marke + ":ende\\s*-->");
      var treffer = html.match(muster);
      if (treffer) {
        var block = treffer[1];
        html = html.replace(muster, zeilen.map(function (z) {
          return block.replace(/\{([a-z0-9_]+)\.([a-z0-9_]+)\}/gi, function (ganz, m, feld) {
            return m === marke ? entschaerfen(z[feld] == null ? "" : z[feld]) : ganz;
          });
        }).join(""));
      }
    }
    return html.replace(/\{([a-z0-9_]+)\}/gi, function (ganz, name) {
      return Object.prototype.hasOwnProperty.call(werte, name)
        ? entschaerfen(werte[name]) : "";
    });
  }

 const format='praxis-1'
 const isText=q=>q.bewertung.art==='selbstbewertung'
 const pos=(n,len)=>Number.isInteger(n)&&n>=0&&n<len
 const finite=n=>Number.isFinite(n)?n:null
 const value=(key,w)=>typeof key==='number'?key:Object.hasOwn(w,key)?w[key]:rechne(key,w)
 const byPool=new WeakMap()
 function index(pool){
  if(!byPool.has(pool))byPool.set(pool,new Map(pool.aufgaben.map(q=>[q.id,q])))
  return byPool.get(pool)
 }
 function shuffle(items,seed){
  const rand=wuerfel(seed),a=[...items]
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  return a
 }
 // Bevorzuge unterschiedliche Arbeitsaufträge, Kapitel und Niveaus.
 function plan(pool,scope,minutes,seed,previous=[]){
  let choices=pool.aufgaben.filter(q=>!scope||q.lernfeld===scope||q.zu===scope||q.passt_zu.includes(scope))
  const ids=[],seen=new Map(),rand=wuerfel(seed),recent=new Set(previous)
  let rest=minutes,total=0
  const keys=q=>['art'+q.eingabe[0].block,'niveau'+q.anforderungsbereich,'kap'+q.zu]
  while(choices.length){
   let best=-Infinity,winner
   for(const q of choices){
    if(q.dauer_min>rest)continue
    const [type,level,chapter]=keys(q).map(k=>seen.get(k)||0)
    const score=rand()*2.2-2*type-level-1.6*chapter-(recent.has(q.id)?3:0)+(q.anzeige.length>1?0.35:0)
    if(score>best){best=score;winner=q}
   }
   if(!winner)break
   ids.push(winner.id)
   keys(winner).forEach(k=>seen.set(k,(seen.get(k)||0)+1))
   rest-=winner.dauer_min
   total+=winner.punkte
   choices=choices.filter(q=>q!==winner)
  }
  const picked=new Set(ids)
  return {ids:pool.aufgaben.filter(q=>picked.has(q.id)).map(q=>q.id),seed,minutes,total,work:minutes-rest}
 }
 function start(plan,title,now=Date.now()){
  if(!plan.ids.length)throw Error('Keine Aufgaben für diese Auswahl.')
  return {...plan,format,title,i:0,answers:{},marks:[],checked:[],rubric:{},end:now+plan.minutes*60000}
 }
 function amount(x){return finite(zahlLesen(x))}
 function complete(q,a={}){
  return q.eingabe.every((e,i)=>{
   const v=a[i]
   switch(e.block){
    case 'zahl':return amount(v)!=null
    case 'textfeld':return !!v?.trim()
    case 'auswahl':return e.mehrfach?!!v?.length:pos(v,e.optionen.length)
    case 'buchungssatz':return e.loesung.every((_,j)=>v?.[j]?.seite&&v[j].konto&&amount(v[j].betrag)!=null)
    case 'zuordnung':case 'reihenfolge':return e.elemente.every((_,j)=>!!v?.[j])&&(e.block!=='reihenfolge'||new Set(v).size===v.length)
    default:return false
   }
  })
 }
 function account(pool,id){
  const key=s=>String(s).toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'')
  const k=pool.kontenplan.find(k=>k.nr===id||[k.name,...(k.alias||[])].some(n=>key(n)===key(id)))
  if(!k)throw Error('Fehlendes Konto '+id)
  return k
 }
 function ledger(pool,e,w){
  return e.loesung.map(x=>({seite:x.soll?'Soll':'Haben',konto:account(pool,x.soll||x.haben).nr,betrag:value(x.betrag,w)}))
 }
 // Kleine Buchungssätze vollständig zuordnen. Eine Zeile darf nur einmal zählen.
 function ledgerScore(expected,rows){
  function best(i,free){
   if(i===expected.length)return 0
   const x=expected[i]
   return Math.max(...free.map((j,n)=>{
    const y=rows[j],paid=amount(y?.betrag)
    const points=Number(x.konto===y?.konto&&x.seite===y?.seite)+Number(paid!=null&&Math.abs(paid-x.betrag)<=0.01000001)
    return points+best(i+1,free.filter((_,k)=>n!==k))
   }))
  }
  return best(0,expected.map((_,j)=>j))/(2*expected.length)
 }
 function scoreField(pool,q,w,a,e,i){
  const v=a[i],max=e.punkte??(e.elemente&&q.bewertung.punkte_je_treffer?e.elemente.length*q.bewertung.punkte_je_treffer:q.punkte)
  const scored=(share,correct,carry=false)=>({points:share*max,max,correct,carry})
  if(e.block==='zahl'){
   const correct=value(e.loesung,w),actual=amount(v),fits=n=>actual!=null&&Math.abs(n-actual)<=(e.toleranz??0.01)+1e-8
   if(fits(correct))return scored(1,correct)
   if(e.folgefehler_aus?.length&&actual!=null){
    const own={...w}
    for(const key of e.folgefehler_aus){
     const idx=q.eingabe.findIndex(f=>f.loesung===key)
     const n=amount(a[idx])
     if(idx<0||idx>=i||n==null)return scored(0,correct)
     own[key]=n
    }
    try{
     for(const [k,expr] of Object.entries(q.abgeleitet||{}))if(!e.folgefehler_aus.includes(k))own[k]=rechne(expr,own)
     if(fits(value(e.loesung,own)))return scored(1,correct,true)
    }catch{ /* Ein eigener Zwischenwert kann zu einer Division durch null führen. */ }
   }
   return scored(0,correct)
  }
  if(e.block==='auswahl'){
   const right=e.optionen.flatMap((o,n)=>o.richtig?[n]:[])
   const picked=e.mehrfach?v||[]:v==null?[]:[v]
   const hits=picked.reduce((n,j)=>n+(right.includes(j)?1:-1),0)
   return scored(Math.max(0,hits/right.length),right)
  }
  if(e.block==='buchungssatz'){
   const sol=ledger(pool,e,w)
   return scored(ledgerScore(sol,v||[]),sol)
  }
  const sol=e.elemente.map(x=>e.block==='zuordnung'?x.loesung:String(x.position))
  return scored(sol.filter((x,n)=>x===v?.[n]).length/sol.length,sol)
 }
 function grade(pool,r,i){
  const q=index(pool).get(r.ids[i]),a=r.answers[i]||{},w=werteZiehen(q,r.seed)
  if(isText(q)){
   const active=complete(q,a),marked=r.rubric[i]
   const points=active?q.bewertung.raster.reduce((p,k,n)=>p+(marked?.includes(n)?k.punkte:0),0):0
   return {q,a,w,points,pending:active&&!marked}
  }
  const fields=q.eingabe.map((e,n)=>scoreField(pool,q,w,a,e,n))
  const points=Math.min(q.punkte,fields.reduce((s,f)=>s+f.points,0))
  return {q,a,w,fields,points,pending:false}
 }
 function summary(pool,r){
  const rows=r.ids.map((_,i)=>grade(pool,r,i))
  return {rows,earned:rows.reduce((s,t)=>s+t.points,0),pending:rows.filter(t=>t.pending).length,total:rows.reduce((s,t)=>s+t.q.punkte,0)}
 }
 const unique=(values,n)=>Array.isArray(values)&&new Set(values).size===values.length&&values.every(x=>pos(x,n))
 const mapOnly=(a,len)=>a&&typeof a==='object'&&!Array.isArray(a)&&Object.keys(a).every(k=>String(+k)===k&&pos(+k,len))
 function validInput(pool,e,v){
  if(v==null)return true
  if(e.block==='zahl'||e.block==='textfeld')return typeof v==='string'&&v.length<=(e.block==='zahl'?36:6000)
  if(e.block==='auswahl')return e.mehrfach?unique(v,e.optionen.length):pos(v,e.optionen.length)
  if(e.block==='buchungssatz')return Array.isArray(v)&&v.length<=e.loesung.length&&v.every(o=>o==null||
   (typeof o==='object'&&['','Soll','Haben'].includes(o.seite??'')&&(!o.konto||pool.kontenplan.some(k=>k.nr===o.konto))&&typeof (o.betrag??'')==='string'&&(o.betrag||'').length<=36))
  return Array.isArray(v)&&v.length<=e.elemente.length&&v.every(x=>x==null||x===''||(e.block==='zuordnung'?e.ziele.includes(x):e.elemente.some(el=>String(el.position)===x)))
 }
 function valid(pool,r,active){
  if(r.format!==format||typeof r.title!=='string'||typeof r.seed!=='string'||!r.seed||r.seed.length>96||!Number.isFinite(r.end)||r.end<=0)return false
  if(!Array.isArray(r.ids)||!pos(r.i,r.ids.length)||r.ids.length>90||new Set(r.ids).size!==r.ids.length||!unique(r.marks,r.ids.length))return false
  if(!mapOnly(r.answers,r.ids.length)||!mapOnly(r.rubric,r.ids.length)||active&&Object.keys(r.rubric).length)return false
  if(![15,30,45,60,90].includes(r.minutes)||!Array.isArray(r.checked)||r.checked.length)return false
  let sum=0
  for(const [i,id] of r.ids.entries()){
   const q=index(pool).get(id),a=r.answers[i]??{}
   if(!q||!mapOnly(a,q.eingabe.length)||!q.eingabe.every((e,n)=>validInput(pool,e,a[n])))return false
   if(Object.hasOwn(r.rubric,i)&&(!isText(q)||!complete(q,a)||!unique(r.rubric[i],q.bewertung.raster.length)))return false
   sum+=q.punkte
  }
  return sum===r.total
 }
 return {format,plan,start,summary,grade,valid,complete,index,isText,shuffle,draw:werteZiehen,seed:neuerSeed,fill:fuellen,document:belegHtml,amount}

})()
