// Aus dem gebauten Stand. Keine echte Anmeldung oder Verbindung ins Netz.
const { readFileSync }=require('node:fs')
const { join }=require('node:path')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const test=require('node:test')
const read=file=>readFileSync(join(__dirname,'../../docs/edition-2',file),'utf8')
const ctx=vm.createContext({})
const K=vm.runInContext(read('klausur.js')+';Klausur',ctx)
const data=job=>JSON.parse(read(job+'.json'))
const paper=(qs,seed='test')=>K.start({ids:qs.map(q=>q.id),seed,total:qs.reduce((s,q)=>s+q.punkte,0),minutes:45},'Übung')
function answer(q,g){
 const out={}
 q.eingabe.forEach((e,i)=>{
  if(e.block==='textfeld'){out[i]='Antwort';return}
  const sol=g.fields[i].correct
  switch(e.block){
   case 'zahl':out[i]=sol.toLocaleString('de-DE',{maximumFractionDigits:8});break
   case 'auswahl':out[i]=e.mehrfach?sol:sol[0];break
   case 'buchungssatz':out[i]=sol.map(o=>({...o,betrag:o.betrag.toLocaleString('de-DE',{maximumFractionDigits:6})})).reverse();break
   default:out[i]=sol
  }
 })
 return out
}
for(const [job,count] of [['kfb',247],['ik',285]]){
 const d=data(job),pool=d.pruefung,qs=pool.aufgaben
 test(job+' · alle Klausuraufgaben mit vier Zahlensätzen, leer und vollständig',()=>{
  const keys=d.lernfelder.flatMap(l=>l.kapitel.map(k=>k.key))
  assert.equal(qs.length,count)
  assert.deepEqual(new Set(qs.map(q=>q.zu)),new Set(keys))
  const quiz=new Set(d.lernfelder.flatMap(l=>l.kapitel.flatMap(k=>k.quiz.map(q=>q.id))))
  for(const q of qs)for(const seed of ['a','b','31','Stresstest']){
   assert.ok(!quiz.has(q.id))
   const r=paper([q],seed),g=K.grade(pool,r,0)
   assert.equal(g.points,0,q.id)
   assert.ok(!K.complete(q,{}),q.id)
   r.answers[0]=answer(q,g)
   assert.ok(K.complete(q,r.answers[0]),q.id)
   assert.ok(K.valid(pool,r,true),q.id)
   if(K.isText(q)){
    assert.equal(K.summary(pool,r).pending,1)
    r.rubric[0]=[]
    assert.equal(K.summary(pool,r).pending,0)
    assert.equal(K.summary(pool,r).earned,0)
    r.rubric[0]=q.bewertung.raster.map((_,i)=>i)
   }
   const copy=JSON.parse(JSON.stringify(r))
   assert.ok(K.valid(pool,copy,false),q.id)
   const result=K.summary(pool,copy)
   assert.equal(result.earned,q.punkte,q.id+' '+JSON.stringify(r.answers[0]))
   assert.equal(result.pending,0)
  }
 })
 test(job+' · Vorschau entspricht Klausur für sämtliche Lernfelder, Kapitel, Vorgänge und Dauern',()=>{
  const scopes=new Set(['',...qs.flatMap(q=>[q.zu,q.lernfeld,...q.passt_zu])])
  for(const key of scopes)for(const minutes of [15,30,45,60,90]){
   const p=K.plan(pool,key,minutes,'preis')
   assert.deepEqual(p,K.plan(pool,key,minutes,'preis'))
   assert.ok(p.ids.length>0&&p.work<=minutes,key)
   assert.ok(K.valid(pool,K.start(p,'Probe'),true))
   assert.equal(new Set(p.ids).size,p.ids.length)
   const tasks=p.ids.map(id=>K.index(pool).get(id))
   assert.ok(tasks.every(q=>!key||key===q.zu||key===q.lernfeld||q.passt_zu.includes(key)),key)
   assert.equal(tasks.reduce((n,q)=>n+q.dauer_min,0),p.work)
  }
 })
}
const pool=data('kfb').pruefung
const find=kind=>pool.aufgaben.find(q=>q.eingabe[0].block===kind)
test('Zwischenwert falsch, korrekte Folgerechnung erhält Punkte',()=>{
 const q=pool.aufgaben.find(q=>q.eingabe[0].loesung==='nach_wvr')
 const r=paper([q])
 r.answers[0]={0:'100',1:'95',2:'19.000,00'}
 const g=K.grade(pool,r,0)
 assert.equal(g.fields[0].points,0)
 assert.equal(g.fields[1].carry,true)
 assert.equal(g.fields[2].carry,true)
 assert.equal(g.points,2)
})
test('Teilpunkte für richtige Konten, Zuordnungen und Auswahl, keine doppelten Kreuze',()=>{
 for(const q of [find('buchungssatz'),find('zuordnung'),pool.aufgaben.find(q=>q.eingabe[0].mehrfach)]){
  const r=paper([q]),g=K.grade(pool,r,0),a=answer(q,g)
  if(q.eingabe[0].block==='buchungssatz')a[0][0].betrag=''
  else a[0]=[a[0][0]]
  r.answers[0]=a
  const p=K.grade(pool,r,0).points
  assert.ok(p>0&&p<q.punkte,q.id)
  if(q.eingabe[0].mehrfach){
   a[0].push(a[0][0])
   assert.ok(!K.valid(pool,r,true))
  }
 }
})
test('Veränderte Sicherungen werden abgelehnt',()=>{
 const r=paper([find('textfeld')])
 r.answers[0]={0:'Text'}
 for(const change of [{seed:''},{ids:['unbekannt']},{i:2},{marks:[2]},{total:-1},{rubric:{0:[9]}},{answers:{0:{0:7}}}]){
  assert.ok(!K.valid(pool,{...r,...change},false))
 }
 assert.ok(!K.valid(pool,{...r,rubric:{0:[0]}},true))
})
test('Deutsche Beträge, Dezimalpunkt und unvollständige Eingaben',()=>{
 for(const s of ['1.234,56 €','1234,56','1234.56'])assert.equal(K.amount(s),1234.56)
 for(const s of ['1.2.3','1,,0','42-','-','','1.23,00'])assert.equal(K.amount(s),null)
 assert.equal(K.amount('1.500'),1500)
 assert.equal(K.amount('0'),0)
})
