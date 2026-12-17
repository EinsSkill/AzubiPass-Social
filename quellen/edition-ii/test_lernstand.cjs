// Nach build_edition.py mit Node ab Version 18 ausführen. Kein Netz, kein Benutzerkonto.
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const test = require('node:test')
const read = file => readFileSync(join(__dirname, '../../docs/edition-2', file), 'utf8')
const fixture = file => ({ok:true, json:async()=>JSON.parse(read(file))})

function engine() {
 const context = vm.createContext({fetch:fixture})
 vm.runInContext(read('engine.js'),context)
 context.add=vm.runInContext('add',context)
 return context
}
for(const [job, count, additions, selfCount] of [['kfb',76,12,231], ['ik',85,44,255]]){
 test(job+' · alle Kapitel, Zusatzfragen und frühere Ergebnisse',async()=>{
  const E=engine(),d=await E.loadJob(job),s=E.fresh(),m=E.prepare(d,job,s)
  assert.equal(m.chapters.length,count)
  assert.equal(d.quiz.filter(q=>q.transfer).length,additions)
  assert.equal(new Set(d.quiz.map(q=>q.id)).size,d.quiz.length)
  for(const k of m.chapters){
   assert.ok(k.quiz.length>=2,k.key)
   const extra=k.quiz.find(q=>q.transfer)
   for(const q of k.quiz){
    assert.equal(q.zu,k.key)
    assert.equal(q.lernfeld,k.field)
    if(q.optionen){
     assert.equal(q.optionen.filter(o=>o.richtig).length,1)
     q.optionen.forEach((o,i)=>assert.equal(E.score(m.byId[q.id],i),o.richtig))
    }
    if(!q.transfer) E.record(s,m.byId[q.id],true)
   }
   assert.equal(E.ready(s,m,k.key),!extra,k.key)
   if(extra){
    assert.ok(!k.parts.some(p=>p.blocks.some(([kind,i])=>kind==='check'&&k.quiz[i]===extra)))
    E.record(s,m.byId[extra.id],false)
    assert.ok(!E.ready(s,m,k.key))
    E.record(s,m.byId[extra.id],true)
    assert.ok(E.ready(s,m,k.key))
   }
  }
  assert.ok(E.valid(JSON.parse(JSON.stringify(s)),d,job))
 })
 test(job+' · jede einzelne alte Vormerkung, Rückweg und Intervalle',async()=>{
  const E=engine(),d=await E.loadJob(job),m=E.prepare(d,job,E.fresh())
  assert.equal(d.tests.length,selfCount)
  assert.equal(new Set(d.tests.map(q=>q.readerKey)).size,selfCount)
  for(const k of m.chapters)for(const [i,t] of k.tests.entries()){
   const key=job+'-'+k.lf+'-'+k.nummer+'.'+i
   const s=E.fresh()
   s.leser={rating:{[key]:'again'},answer:{[key]:'Mein Entwurf'}}
   const q=m.byId[t.id]
   assert.equal(q.readerKey,key)
   assert.equal(E.dueTasks(s,m).length,1)
   assert.equal(E.schedule(s,m).qs[0].id,q.id)
   assert.equal(Object.keys(s.stats).length,0)
   E.record(s,q,false)
   assert.equal(E.dueTasks(s,m).length,1)
   E.record(s,q,true)
   assert.equal(E.dueTasks(s,m).length,0)
   assert.equal(s.leser.rating[key],'ok')
   assert.equal(s.leser.answer[key],'Mein Entwurf')
   const tomorrow=E.add(1)
   assert.ok(E.isDue(s,q,tomorrow))
   E.rateSelf(s,t,'again')
   assert.equal(E.dueTasks(s,m).length,1)
   E.rateSelf(s,t,'ok')
   E.rateSelf(s,t,'ok')
   assert.equal(s.stats[q.id].total,2)
   assert.equal(E.dueTasks(s,m).length,0)
   E.rateSelf(s,t,'ok',tomorrow)
   assert.equal(s.stats[q.id].due,E.add(3,tomorrow))
   assert.ok(E.valid(s,d,job))
  }
 })
}

// Kleiner Ersatz für DOM und Speicher. Führt den gebauten Leser und die App getrennt aus.
// Prüft Ereignisbehandlung und erzeugtes Markup, keine Browserdarstellung.
async function screen(storage,hash,reader=false){
 const listeners={},nodes={}
 const node=id=>nodes[id]??={innerHTML:'',value:'',classList:{toggle(){}},focus(){},scrollIntoView(){},close(){},querySelector:node,querySelectorAll:()=>[]}
 const ctx=vm.createContext({
  console,fetch:fixture,structuredClone,history:{},navigator:{},location:{hash},
  document:{querySelector:node,querySelectorAll:()=>[],getElementById:node,addEventListener:(type,f)=>{listeners[type]=f}},
  localStorage:storage,sessionStorage:{getItem:()=>true},setInterval(){},clearTimeout(){},setTimeout(){},
  scrollTo(){},addEventListener(){},scrollY:0
 })
 ctx.window=ctx
 const run=source=>vm.runInContext(source,ctx)
 for(const file of ['icons.js','engine.js',...(reader?['lernzettel.js']:['social.js','app.js'])])run(read(file))
 await new Promise(resolve=>setImmediate(resolve))
 const click=async code=>{
  const button={dataset:{do:code},matches:()=>false,closest:()=>node('wrapper'),parentNode:node('options')}
  await listeners.click({target:{closest:()=>button}})
 }
 return {ctx,run,click,node,html:()=>node('#main').innerHTML}
}
function memory(job){
 const store={}
 return {ap2job:job,getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},state:()=>JSON.parse(store['azubipass2-'+job])}
}
test('Leser → Training → Leser, mit Entwurf und offenem Skontofehler',async()=>{
 const store=memory('kfb')
 const reader=await screen(store,'#kfb-4-5',true)
 assert.match(reader.html(),/Die vier Schritte klären/)
 assert.doesNotMatch(reader.html(),/überhaupt Rechte|erst ab da laufen die Rechte/)
 await reader.click('rate:0:again')
 assert.equal(store.state().leser.rating['kfb-4-5.0'],'again')
 const app=await screen(store,'#practice')
 assert.match(app.html(),/1 Aufgabe ist fällig/)
 assert.match(app.html(),/0 offene Fehler/)
 app.run("record(S,M.byId['deal-1'],false);save()")
 assert.equal(app.run('dueItems().length'),2)
 assert.match(app.run("solution(M.byId['deal-1'],'24',{})"),/Listenpreis/)
 app.run("record(S,M.byId['deal-1'],true);save();configure('due');render()")
 assert.match(app.html(),/Voraussetzungen des Lieferungsverzugs/)
 assert.match(app.html(),/Aufgabe 1 von 1/)
 app.run("action('flip'); action('rate:1'); action('next')")
 assert.equal(app.run('dueItems().length'),0)
 assert.equal(app.run("valid(S,D,b)"),true)
 const back=await screen(store,'#kfb-4-5',true)
 assert.match(back.html(),/Als gewusst markiert/)
 assert.doesNotMatch(back.html(),/Jetzt im Training/)
})
test('Bestandsschutz · fehlender Praxisfall und alte laufende Runde',async()=>{
 const store=memory('kfb')
 const app=await screen(store,'#field/1')
 app.run('const k=M.chapters[0], q=M.byId[k.quiz[0].id]; S.run=round("Alt",[q]);save()')
 assert.ok(app.run('valid(S,D,b)'))
 app.run('S.run=null; record(S,q,true); save(); render()')
 assert.match(app.html(),/1\/2 richtig · Zusatzfrage offen/)
 app.run("action('check:'+k.key);render()")
 assert.equal(app.run('S.run.ids.length'),1)
 assert.equal(app.run('question(S.run,0).transfer'),true)
 app.run("action('choose:'+question(S.run,0).optionen.findIndex(o=>o.richtig));action('verify');action('next')")
 assert.equal(app.run('ready(S,M,k.key)'),true)
 assert.equal(app.run('valid(S,D,b)'),true)
})
test('Leser · HTML aller 161 Kapitel mit den neuen Daten erzeugen',async()=>{
 for(const job of ['ik','kfb']){
  const page=await screen(memory(job),'#'+job+'-1-1',true)
  for(const k of page.ctx.Leser.catalog){
   page.ctx.Leser.show(k)
   assert.ok(page.html().includes('0 von '+k.quiz.length+' richtig'),k.id)
   assert.ok(page.html().includes('Wissenscheck starten'))
  }
 }
})
