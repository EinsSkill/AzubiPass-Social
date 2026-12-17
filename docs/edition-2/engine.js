const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const add=(n,s=day())=>{let d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return day(d)}
const delta=(s,t=day())=>Math.round((Date.parse(s)-Date.parse(t))/86400000)
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const money=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'
const num=x=>Number(String(x).trim().replace(/\s|€/g,'').replace(/\.(?=\d{3}(?:,|$))/g,'').replace(',','.'))
function fresh(){return {version:2,rev:0,goal:4,name:'Azubi',year:1,events:[],days:{},stats:{},notes:{},saved:[],history:[],cards:[],last:null,run:null,exam:null}}
// Inhalte eines Berufs; Quiz, Karten und Freitext kommen aus den Kapiteln
async function loadJob(b){
 const r=await fetch(b+'.json')
 if(!r.ok)throw Error('Inhalte nicht geladen')
 const d=await r.json(),ks=d.lernfelder.flatMap(l=>l.kapitel)
 // Bestehende Sicherungen verwenden die Position im Selbsttest, das Training die Aufgaben-ID.
 for(const l of d.lernfelder)for(const k of l.kapitel)
  k.tests.forEach((q,i)=>{q.readerKey=b+'-'+l.nummer+'-'+k.nummer+'.'+i})
 d.quiz=ks.flatMap(k=>k.quiz);d.karten=ks.flatMap(k=>k.cards);d.tests=ks.flatMap(k=>k.tests)
 return d
}
function cases(b,seed=0){
 const k=b=='kfb'?'lf4.html#k3':'ik2024-lf04.html#k04'
 const price=1200+100*seed,base=price*.9,cash=base*.98,total=cash+36,other=total+(seed%2?-12:16)
 let intro='Du bestellst 30 Bürostühle für einen Schulungsraum. Alle Beträge sind netto. Nord bietet die Lieferung für '+money(price)+' Listenpreis mit 10 % Rabatt und 2 % Skonto an. Dazu kommen 36 € Fracht. Ihr zahlt innerhalb der Skontofrist. West verlangt insgesamt '+money(other)+' frei Haus.'
 return [
 ['Wie hoch ist der Zieleinkaufspreis bei Nord?',base,money(price)+' × 0,90'],
 ['Wie viel Skonto könnt ihr bei Nord abziehen?',base*.02,money(base)+' × 0,02'],
 ['Wie hoch ist der Bareinkaufspreis bei Nord?',cash,money(base)+' × 0,98'],
 ['Was kostet die gesamte Lieferung von Nord inklusive Fracht?',total,money(cash)+' + 36 €'],
 ['Wie viel spart ihr insgesamt mit dem günstigeren Anbieter?',Math.abs(other-total),(other<total?'West':'Nord')+' ist günstiger. Die Differenz zwischen '+money(other)+' und '+money(total)+' zählt.']
 ].map(([frage,value,method],i)=>({id:'deal-'+i,kind:'number',zu:k,intro,frage,value,method}))
}
function prepare(data,b,state){
 let fields=data.lernfelder,chapters=fields.flatMap(l=>l.kapitel.map(k=>({...k,lf:l.nummer,field:l.id,year:l.lehrjahr})))
 let items=[...data.quiz.map(q=>({...q,kind:q.optionen?'mc':'map'})),...data.karten.map(q=>({...q,kind:'card'})),...data.tests.map(q=>({...q,kind:'free'})),...caseNames.flatMap((_,i)=>office(b,i))]
 for(let block of data.vokabeln)for(let v of block.vokabeln)items.push({id:'v-'+v.id,kind:'vocab',block:block.id,frage:v.de,antwort:v.en,example:v.beispiel,auchDe:v.alternativen_de||[],auchEn:v.alternativen||[]})
 items.push(...state.cards)
 return {fields,chapters,items,byId:Object.fromEntries(items.map(q=>[q.id,q])),byKey:Object.fromEntries(chapters.map(k=>[k.key,k]))}
}
function score(q,a){
 if(a==null)return false
 if(q.kind=='mc')return !!q.optionen[a]?.richtig
 if(q.kind=='map')return q.aufgaben.every((t,i)=>a[i]===t.loesung)
 if(q.kind=='number')return /\d/.test(String(a))&&Math.abs(num(a)-q.value)<.005
 return a.ok===true
}
function answered(q,a){
 if(q.kind=='map')return q.aufgaben.every((t,i)=>!!a?.[i])
 if(q.kind=='number')return /\d/.test(String(a))&&Number.isFinite(num(a))
 if(q.kind=='mc')return Number.isInteger(a)
 return typeof a?.ok=='boolean'
}
function isDue(s,q,t=day()){
 return (q.readerKey && s.leser?.rating?.[q.readerKey]==='again') || s.stats[q.id]?.due<=t
}
function dueTasks(s,m,t=day()){
 return m.items.filter(q=>isDue(s,q,t)).sort((a,b)=>priority(s,a)-priority(s,b))
}
// Eine Vormerkung ist kein Fehler. Mehrere Klicks am selben Tag verlängern das Intervall nicht.
function rateSelf(s,q,rating,t=day()){
 s.leser??={};s.leser.rating??={}
 const old=s.stats[q.id]
 if(rating==='ok'&&(!old||old.due<=t))record(s,q,true,t)
 s.leser.rating[q.readerKey]=rating
}
function record(s,q,ok,t=day()){
 if(q.readerKey){
  s.leser??={};s.leser.rating??={}
  s.leser.rating[q.readerKey]=ok?'ok':'again'
 }
 let st=s.stats[q.id]||{hits:0,total:0,level:0}
 st.total++;st.hits+=Number(ok);st.ok=ok;st.level=ok?Math.min(st.level+1,6):0
 st.due=add([0,1,3,7,14,30,60][st.level],t);st.date=t;s.stats[q.id]=st
 let d=s.days[t]||{hits:0,total:0};d.total++;d.hits+=Number(ok);s.days[t]=d
 if(q.zu)s.last=q.zu
}
function ready(s,m,k){
 const questions=m.byKey[k]?.quiz
 return !!questions?.length&&questions.every(q=>s.stats[q.id]?.ok)
}
function priority(s,q){if(q.readerKey&&s.leser?.rating?.[q.readerKey]==='again')return -10001;let t=s.stats[q.id];return !t?1:!t.ok?-10000:Math.min(0,delta(t.due))+(t.due<=day()?0:2+t.level)}
function schedule(s,m){
 const due=dueTasks(s,m)
 let event=s.events.filter(e=>!e.done&&e.date>=day()&&e.date<=add(7)&&e.key&&!ready(s,m,e.key)).sort((a,b)=>a.date.localeCompare(b.date))[0]
 let first=m.byKey['lf4.html#k3']||m.byKey['ik2024-lf04.html#k04']
 let next=s.last&&!ready(s,m,s.last)?m.byKey[s.last]:!s.last&&!ready(s,m,first.key)?first:m.chapters.find(k=>k.year==s.year&&!ready(s,m,k.key))||m.chapters.find(k=>!ready(s,m,k.key))||first
 let focus=m.byKey[event?.key]||next
 if(due.length&&(!event||event.date>day()))return {title:'Gezielt wiederholen',hint:'Deine fälligen Aufgaben',qs:due.slice(0,5)}
 let qs=m.items.filter(q=>q.zu==focus.key&&q.kind!='free').sort((a,b)=>priority(s,a)-priority(s,b))
 if(focus==first&&!s.last&&!event)qs=cases(first.field=='lf4'?'kfb':'ik')
 return {title:focus.titel,hint:'Lernfeld '+focus.lf+' · '+(event?'Lernplan':focus==first?'Beschaffung':'Kapitel '+focus.nummer),qs:qs.slice(0,5),focus}
}
function round(title,qs,minutes=0){
 return {title,ids:qs.map(q=>q.id),i:0,answers:{},marks:[],checked:[],order:qs.map(q=>q.optionen?mix(q.optionen.map((_,i)=>i)):q.kategorien?mix(q.kategorien):[]),end:minutes?Date.now()+minutes*60000:0}
}
function valid(s,data,b){
 try{
  if(s.version!==2||typeof s.name!='string'||![1,2,3].includes(s.year)||!Number.isInteger(s.goal)||s.goal<1||s.goal>7||!Number.isInteger(s.rev))return false
  for(let k of ['cards','events','history','saved'])if(!Array.isArray(s[k]))return false
  for(let k of ['stats','notes','days'])if(!s[k]||typeof s[k]!='object'||Array.isArray(s[k]))return false
  if(s.leser!==undefined&&(!s.leser||typeof s.leser!='object'||!Object.values(s.leser).every(v=>v&&typeof v=='object'&&Object.entries(v).every(([k,t])=>/^(kfb|ik)\b/.test(k)&&['string','boolean'].includes(typeof t)))))return false
  if(!Object.values(s.notes).every(t=>typeof t=='string'))return false
  if(!s.cards.every(c=>/^own-[\w-]+$/.test(c.id)&&c.kind=='card'&&typeof c.frage=='string'&&typeof c.antwort=='string'))return false
  let m=prepare(data,b,s)
  const date=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&add(0,x)==x
  if(!s.saved.every(x=>m.byKey[x])||s.last&&!m.byKey[s.last]||!s.events.every(e=>date(e.date)&&typeof e.title=='string'&&(!e.key||m.byKey[e.key])&&/^[\w-]+$/.test(e.id)))return false
  if(!Object.values(s.stats).every(t=>date(t.due)&&Number.isFinite(t.total)&&Number.isFinite(t.hits)&&Number.isInteger(t.level)&&t.level>=0&&t.level<=6))return false
  if(!Object.entries(s.days).every(([d,t])=>date(d)&&t.total>=0&&t.hits>=0))return false
  const runs=[s.run,s.exam,...s.history].filter(Boolean)
  if(s.run?.format||runs.some(r=>r.format&&!Klausur.valid(data.pruefung,r,r===s.exam)))return false
  for(let r of runs.filter(r=>!r.format))if((!r.ids.length||!r.ids.every((id,i)=>(Object.hasOwn(m.byId,id)||r.own?.[id]?.kind=='card'&&/^own-[\w-]+$/.test(id))&&Array.isArray(r.order[i])&&r.order[i].every(o=>typeof o=='string'||Number.isInteger(o)))||!r.answers||!Array.isArray(r.checked)||!Array.isArray(r.marks)||!Number.isInteger(r.i)||r.i<0||r.i>=r.ids.length||!Number.isFinite(r.end)))return false
  for(let r of runs.filter(r=>!r.format)){
   if(r.own&&!Object.values(r.own).every(c=>c.kind=='card'&&typeof c.frage=='string'&&typeof c.antwort=='string'))return false
   if(r.numbers&&!Object.entries(r.numbers).every(([id,q])=>q.kind=='number'&&q.id===id&&m.byId[id]?.kind=='number'&&typeof q.value=='number'))return false
   if(!r.ids.every((id,i)=>{
    const q=m.byId[id]||r.own?.[id]
    return q.kind!='mc'||r.order[i].length==q.optionen.length&&r.order[i].every(o=>Number.isInteger(o)&&q.optionen[o])
   }))return false
  }
  return s.history.every(r=>r&&(r.format||Number.isInteger(r.points)))
 }catch{return false}
}
const caseNames=['Angebote vergleichen','Rechnung prüfen','Nachschub planen','Gewinnschwelle ermitteln','Liquidität sichern']
function office(b,index,seed=0){
 if(index===0)return cases(b,seed)
 const input=(key,intro,rows)=>rows.map(([frage,value,method,unit='€'],i)=>({id:'office-'+index+'-'+i,kind:'number',zu:key,intro,frage,value,method,unit}))
 const k=b=='kfb'
 if(index==1){
  let n=20+seed*2,p=45,v=n*p*.9,f=25
  return input(k?'lf3.html#k5':'ik2024-lf05.html#k04',`Eine Rechnung für ${n} Monitorarme liegt auf deinem Tisch. Der Einzelpreis beträgt 45 € netto. Auf die Ware gibt es 10 % Rabatt. Dazu kommen 25 € Versand netto. Rechne für Ware und Versand mit 19 % Umsatzsteuer.`,[
  ['Wie hoch ist der Warenwert vor Rabatt?',n*p,n+' × 45 €'],['Welchen Rabatt zieht der Lieferant ab?',n*p*.1,money(n*p)+' × 0,10'],['Wie hoch ist der gesamte Nettobetrag?',v+f,money(v)+' + 25 €'],['Wie hoch ist die Umsatzsteuer?',(v+f)*.19,money(v+f)+' × 0,19'],['Was steht als Bruttosumme auf der Rechnung?',(v+f)*1.19,money(v+f)+' × 1,19']])
 }
 if(index==2){
  let n=12+seed,s=2*n
  return input(k?'lf4.html#k1':'ik2024-lf04.html#k02',`Das Lager verbraucht pro Arbeitstag ${n} Versandkartons. Die Wiederbeschaffung dauert fünf Arbeitstage. Du planst zwei weitere Tagesverbräuche als Reserve ein. Aktuell liegen ${10*n} Kartons im Regal. Es gibt keine offenen Bestellungen.`,[
  ['Wie viele Kartons bilden den Sicherheitsbestand?',s,'2 × '+n,'Stück'],['Wie viele Kartons werden während der Lieferzeit verbraucht?',5*n,'5 × '+n,'Stück'],['Bei wie vielen Kartons musst du nachbestellen?',7*n,'Lieferzeitbedarf + Reserve = '+5*n+' + '+s,'Stück'],['Nach wie vielen Arbeitstagen erreicht ihr den Meldebestand?',3,'('+10*n+' − '+7*n+') ÷ '+n,'Tage'],['Wie viele Kartons liegen bei planmäßiger Lieferung unmittelbar vor dem Wareneingang noch im Lager?',s,'Meldebestand − Verbrauch während der Lieferzeit = '+7*n+' − '+5*n,'Stück']])
 }
 if(index==3){
  let n=100+seed*5,f=n*20,q=n+30
  return input(k?'lf10.html#k5':'ik2024-lf08.html#k06',`Ihr verkauft Schulrucksäcke für 65 € netto pro Stück. Die variablen Stückkosten sind 45 €. Monatlich fallen ${money(f)} Fixkosten an. Für Mai rechnet ihr mit ${q} verkauften Rucksäcken.`,[
  ['Wie hoch ist der Deckungsbeitrag je Stück?',20,'65 € − 45 €'],['Wie viele Stück müsst ihr für die Gewinnschwelle verkaufen?',n,money(f)+' ÷ 20 €','Stück'],['Wie hoch ist der geplante Umsatz im Mai?',q*65,q+' × 65 €'],['Wie hoch ist der gesamte Deckungsbeitrag im Mai?',q*20,q+' × 20 €'],['Welchen Gewinn erwartet ihr im Mai?',600,money(q*20)+' − '+money(f)]])
 }
 let n=2000+seed*100
 return input(k?'lf9.html#k1':'ik2024-lf10.html#k06',`Du planst die Zahlungen dieser Woche. Montag startet ihr mit ${money(n)}. Dienstag gehen 1.800 € ein. Mittwoch werden 2.600 € Miete fällig. Donnerstag gehen ${money(n)} für Waren ab. Freitag zahlt ein Kunde 1.500 €. Weitere Zahlungen gibt es nicht. Rechne ohne Zinsen.`,[
 ['Wie hoch ist der Kontostand am Dienstagabend?',n+1800,money(n)+' + 1.800 €'],['Was bleibt am Mittwochabend?',n-800,money(n+1800)+' − 2.600 €'],['Wie hoch ist der Fehlbetrag am Donnerstag? Gib ihn positiv an.',800,money(n)+' − '+money(n-800)],['Wie hoch muss die Kreditlinie mindestens sein, um die Woche zu überbrücken?',800,'Größte Unterdeckung = 800 €'],['Wie hoch ist der Kontostand am Freitagabend nach Ausgleich der Überziehung?',700,'1.500 € − 800 €']])
}
