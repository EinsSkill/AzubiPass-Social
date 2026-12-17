'use strict'
const Pruefung=(()=>{
 const K=Klausur, pool=()=>D.pruefung, get=id=>K.index(pool()).get(id)
 const points=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2})
 const clean=t=>String(t??'').replace(/\{\{[^|{}]+\|([^{}]+)\}\}/g,'$1').replace(/\*\*|==/g,'')
 const html=(text,w)=>esc(clean(K.fill(text,w)))
 const groupNames={
  'kundenauftrag-hoodies':'Hoodies für den Handel','stoffbeschaffung-winterkollektion':'Stoff für die Winterkollektion',
  'jahresabschluss':'Jahresabschluss','kundenauftrag':'Kundenauftrag','stoffeinkauf':'Stoffeinkauf','tagesabschluss':'Tagesabschluss',
  'entgeltabrechnung':'Entgeltabrechnung','personaleinstellung-store':'Personal für den Store',
  'winterkollektion-finanzierung':'Winterkollektion finanzieren','kalkulation-overshirt':'Overshirt kalkulieren',
  'retourenprozess-onlineshop':'Retouren im Onlineshop','showroom-event-koeln':'Showroom in Köln','pop-up-store-duesseldorf':'Pop-up-Store in Düsseldorf'
 }
 const names={zahl:'Rechnen',buchungssatz:'Buchen',textfeld:'Freitext',zuordnung:'Zuordnen',auswahl:'Auswahl',reihenfolge:'Reihenfolge'}
 let seed
 function start(){
  if(S.exam)return ''
  seed=K.seed()
  const cases=[...new Set(pool().aufgaben.flatMap(q=>q.passt_zu))]
  const topics=cases.length?`<optgroup label="Vorgänge">${cases.map(t=>opt(t,groupNames[t.slice(8)]||t,'')).join('')}</optgroup>`:''
  return `<section class="panel paperstart">
    <div class="papercover"><div class="eyebrow">${I('exam',18)} MAKEL Studio GmbH</div>
    <h2>Deine Probeklausur</h2><p>Arbeite mit Fällen aus dem Betrieb. Nach der Abgabe siehst du die Lösungswege und bewertest deine Texte.</p></div>
    <form id="paperform">
     <div class="paperpair"><label>Schwerpunkt<select name="scope">${fieldOptions()}${topics}</select></label>
     <label>Zeitlimit<select name="minutes">${[15,30,45,60,90].map(t=>opt(t,t+' Minuten',45)).join('')}</select></label></div>
     <label id="paperchapter" hidden>Kapitel<select name="chapter"></select></label>
     <div id="paperpreview" aria-live="polite"></div>
     <div class="actions"><button type="submit" class="primary">${I('clock',18)} Klausur starten</button>
     <button type="button" class="line" data-a="paper-shuffle">${I('repeat',17)} Neu mischen</button></div>
     <small>Die Zeit läuft auch beim Schließen weiter. Deine Eingaben bleiben in diesem Browser. Eigenes Übungsformat, keine offizielle IHK-Prüfung.</small>
    </form></section>`
 }
 function selection(){
  const form=$('#paperform').elements,field=form.scope,chapter=form.chapter
  const scope=chapter.value||field.value
  const title=scope?(chapter.value?chapter:field).selectedOptions[0].textContent:'Gemischte Probeklausur'
  const previous=S.history.find(h=>h.format)?.ids||[]
  return {plan:K.plan(pool(),scope,+form.minutes.value,seed,previous),title}
 }
 function preview(change){
  const form=$('#paperform')
  if(!form)return
  if(change==='scope'||!change){
   const f=M.fields.find(l=>l.id===form.elements.scope.value)
   $('#paperchapter').hidden=!f
   form.elements.chapter.innerHTML=f?opt('','Ganzes Lernfeld','')+f.kapitel.map(k=>opt(k.key,k.titel,'')).join(''):''
  }
  const {plan:p}=selection(),tasks=p.ids.map(get)
  const types=[...new Set(tasks.flatMap(q=>q.eingabe.map(e=>names[e.block])))]
  const info=p.work<p.minutes-4?`<small>Der gewählte Stoff umfasst etwa ${p.work} Minuten. Dein Zeitlimit bleibt bei ${p.minutes} Minuten.</small>`:''
  const docs=tasks.filter(q=>q.anzeige.length>1).length
  $('#paperpreview').innerHTML=`<div class="paperfacts"><strong>${tasks.length} ${tasks.length===1?'Aufgabe':'Aufgaben'}</strong> · ${p.total} Punkte · ${docs} ${docs===1?'Anlage':'Anlagen'}</div>
   <div>${types.join(' · ')}</div>${info}`
  form.querySelector('[type=submit]').disabled=!tasks.length
 }
 function begin(plan,title){
  if(S.exam)return show('Klausur läuft bereits',resume(S.exam))
  S.exam=K.start(plan,title)
  if(save())go('timed')
 }
 function startRun(){
  if(S.exam)return show('Klausur läuft bereits',resume(S.exam))
  const {plan,title}=selection()
  if(plan.ids.length)begin(plan,title)
 }
 function material(q,w){
  return q.anzeige.map(a=>{
   if(a.block==='text')return `<p class="papertext">${html(a.inhalt,w)}</p>`
   const t=a.inhalt
   const body=a.beleg?K.document(a,w,pool()):`<table><thead><tr>${t.spalten.map(x=>`<th scope="col">${html(x,w)}</th>`).join('')}</tr></thead><tbody>${t.zeilen.map(row=>`<tr>${row.map(x=>`<td>${html(x,w)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
   return `<details class="paperdoc" ${a.zugeklappt?'':'open'}><summary>${html(a.titel,w)}</summary><div tabindex="0" role="region" aria-label="Anlage">${body}</div></details>`
  }).join('')
 }
 const numField=(id,v)=>`<input data-paper="${id}" maxlength="36" inputmode="decimal" autocomplete="off" placeholder="Zahl eingeben" value="${esc(v)}">`
 const select=(id,v,options)=>`<select data-paper="${id}">${opt('','Bitte wählen',v??'')+options.map(([x,t])=>opt(x,t,v)).join('')}</select>`
 const entryName=(e,w)=>html(e.label||e.frage||e.lead||'Buchungssatz',w)
 function field(e,i,q,r,a,w){
  const v=a[i],title=entryName(e,w),tag=`${r.seed}:${q.id}:${i}`
  const unit=e.einheit?' · '+esc(e.einheit):''
  if(e.block==='zahl')return `<label>${title}${unit}${e.punkte!=null?' · '+e.punkte+' P.':''}${numField(i,v)}</label>`
  if(e.block==='textfeld')return `<label>${title}<textarea rows="${e.zeilen||6}" maxlength="6000" data-paper="${i}" placeholder="Deine Antwort">${esc(v)}</textarea></label>`
  let body
  if(e.block==='auswahl'){
   body=(e.mehrfach?'<small>Mehrere Antworten möglich. Falsche Kreuze kosten anteilig Punkte, mindestens bleiben null Punkte.</small>':'')+K.shuffle(e.optionen.map((_,j)=>j),tag).map(j=>
    `<label class="paperoption"><input type="${e.mehrfach?'checkbox':'radio'}" data-paper="${i}" name="paper${i}" value="${j}" ${(e.mehrfach?v?.includes(j):v===j)?'checked':''}><span>${html(e.optionen[j].text,w)}</span></label>`).join('')
  }else if(e.block==='buchungssatz'){
   const accounts=pool().kontenplan.map(k=>[k.nr,k.nr+' · '+k.name])
   body=e.loesung.map((_,j)=>{
    const row=v?.[j]||{},id=i+':'+j+':'
    return `<div class="paperbook"><label>Seite ${j+1}${select(id+'seite',row.seite,[['Soll','Soll'],['Haben','Haben']])}</label><label>Konto ${j+1}${select(id+'konto',row.konto,accounts)}</label><label>Euro ${j+1}${numField(id+'betrag',row.betrag)}</label></div>`
   }).join('')
  }else{
   const order=e.block==='reihenfolge'
   const targets=order?e.elemente.map((_,j)=>[String(j+1),'Platz '+(j+1)]):K.shuffle(e.ziele,tag).map((x,j)=>[x,String.fromCharCode(65+j)])
   const legend=order?'<small>Vergib jeden Platz einmal.</small>':`<ol type="A">${targets.map(([x])=>`<li>${html(x,w)}</li>`).join('')}</ol>`
   const rows=e.elemente.map((_,j)=>j)
   body=legend+(order?K.shuffle(rows,tag):rows).map(j=>`<label class="papermatch">${html(e.elemente[j].text,w)}${select(i+':'+j,v?.[j],targets)}</label>`).join('')
  }
  return `<fieldset><legend>${title}</legend>${body}</fieldset>`
 }

 const done=(r,j)=>K.complete(get(r.ids[j]),r.answers[j])
 function task(r){
  const i=r.i,q=get(r.ids[i]),a=r.answers[i]||{},w=K.draw(q,r.seed),count=r.ids.length
  const nav=r.ids.map((id,j)=>btn('jump:'+j,(j+1)+(r.marks.includes(j)?' ⚑':''),(done(r,j)?'tint ':'line ')+(i===j?'chosen':''),'Aufgabe '+(j+1)+(r.marks.includes(j)?', markiert':''))).join('')
  return `<div class="papergrid"><section class="panel sheetbody">
   <div class="row spread"><small>Aufgabe ${i+1} von ${count} · ${q.punkte} ${q.punkte===1?'Punkt':'Punkte'}</small><b id="timer" role="timer"></b></div>
   ${bar(i+1,count)}
   <div class="eyebrow">LF ${M.byKey[q.zu].lf} · ${q.dauer_min} Min. · AFB ${['','I','II','III'][q.anforderungsbereich]}</div>
   <h2>${esc(q.operator)}</h2>${material(q,w)}
   ${q.eingabe.map((e,j)=>field(e,j,q,r,a,w)).join('')}
   <small id="papersave" role="status">Eingaben werden lokal gespeichert.</small>
   <div class="actions">${i?btn('prev','Zurück','line'):''}${btn('markq',I('flag',17)+(r.marks.includes(i)?'Markiert':'Markieren'),r.marks.includes(i)?'tint':'link')}${i<count-1?btn('next','Weiter','primary'):btn('submit','Abgabe prüfen','primary')}</div>
  </section><div class="panel papernav"><div class="eyebrow">Aufgabenbogen</div><h2>${esc(r.title)}</h2>
  <div class="gridnums">${nav}</div><small id="papercount">${counter(r)}</small><small>Grün steht für ausgefüllt. ⚑ zeigt deine Markierungen.</small>
  <div class="actions">${btn('submit','Klausur abgeben','line full')}${btn('home','Verlassen · Zeit läuft','link')}</div></div></div>`
 }
 const counter=r=>r.ids.filter((_,j)=>done(r,j)).length+' von '+r.ids.length+' ausgefüllt'
 function input(r,el){
  if(el.dataset.paper==null)return
  const [i,j,prop]=el.dataset.paper.split(':'),a=r.answers[r.i]??={},q=get(r.ids[r.i]),e=q.eingabe[i]
  if(e.block==='auswahl'){
   if(e.mehrfach){
    const choices=new Set(a[i]||[])
    if(el.checked)choices.add(+el.value);else choices.delete(+el.value)
    a[i]=[...choices]
   }else if(el.checked)a[i]=+el.value
  }else if(j===undefined)a[i]=el.value
  else{
   const parts=a[i]??=[]
   if(prop)(parts[j]??={})[prop]=el.value
   else parts[j]=el.value
  }
  if(!save())return
  const b=all('.gridnums button')[r.i]
  b.classList.toggle('tint',done(r,r.i));b.classList.toggle('line',!done(r,r.i))
  $('#papercount').textContent=counter(r)
  const dup=e.block==='reihenfolge'&&new Set(a[i].filter(Boolean)).size!==a[i].filter(Boolean).length
  const invalid=(e.block==='zahl'||prop==='betrag')&&el.value.trim()&&K.amount(el.value)==null
  $('#papersave').textContent=dup?'Platz doppelt vergeben. Prüfe die Reihenfolge.':invalid?'Eingabe gespeichert. Bitte prüfe das Zahlenformat.':'Im Browser gespeichert.'
 }
 function submit(r){
  const left=r.ids.filter((_,j)=>!done(r,j)).length
  ask('Klausur abgeben?',`${counter(r)}. Offen oder unvollständig · ${left}. Markiert · ${r.marks.length}. Nach der Abgabe kannst du nur noch deine Freitexte bewerten.`,'Jetzt abgeben',()=>{if(S.exam===r)finish(r)})
 }
 function finish(r){
  if(S.exam!==r)return
  r.date=day();r.expired=Date.now()>=r.end
  S.exam=null;S.history.unshift(r);S.history.length=Math.min(40,S.history.length)
  if(!save())return
  if(page==='timed')go('result','0')
  else{toast('Zeit abgelaufen. Deine Klausur findest du unter Fortschritt.');render()}
 }
 function reviewField(f,e,v,w){
  function format(x){
   if(x==null||x==='')return '–'
   if(e.block==='zahl')return esc(typeof x==='number'?x.toLocaleString('de-DE',{maximumFractionDigits:6}):x)+' '+esc(e.einheit||'')
   if(e.block==='auswahl')return [].concat(x).map(n=>html(e.optionen[n].text,w)).join(' · ')||'–'
   if(e.block==='buchungssatz')return x.map(o=>o?esc([o.seite,o.konto,typeof o.betrag==='number'?money(o.betrag):o.betrag].filter(Boolean).join(' · ')):'–').join('<br>')
   return e.elemente.map((el,n)=>html(el.text,w)+' → '+html(x[n]||'–',w)).join('<br>')
  }
  const echo=e.block==='auswahl'&&v!=null?[].concat(v).map(n=>html(e.optionen[n].echo,w)).join(' '):''
  return `<div class="papersolution"><b>${entryName(e,w)}</b> · ${points(f.points)} / ${points(f.max)} P.
   <p>Deine Antwort · ${format(v)}</p><p>Lösung · ${format(f.correct)}</p>
   ${f.carry?'<b>Folgefehler berücksichtigt. Dein weiterer Rechenweg stimmt mit deinem Zwischenwert.</b>':''}${echo?'<p>'+echo+'</p>':''}</div>`
 }
 function reviewText(r,t,i){
  const {q,a,w}=t
  const marked=r.rubric[i]||[]
  return `<b>${entryName(q.eingabe[0],w)}</b><p class="papertext">${esc(a[0]?.trim()||'Keine Antwort abgegeben.')}</p>
   <h4>Musterlösung</h4><p>${html(q.bewertung.musterloesung,w)}</p>`+
   (K.complete(q,a)?`<h4>Was hast du in deiner Antwort genannt?</h4><small>Vergib Teilpunkte mit den passenden Kriterien. Deine Auswahl wird gespeichert.</small>
    ${q.bewertung.raster.map((k,n)=>`<button class="paperrate" data-a="paper-rate:${i}:${n}" aria-pressed="${marked.includes(n)}"><span>${marked.includes(n)?'✓':'○'}</span>${html(k.kriterium,w)}<b>+${points(k.punkte)} P.</b></button>`).join('')}
    ${btn('paper-zero:'+i,'Kein Kriterium erfüllt · 0 Punkte','line')}`:'')
 }
 function scoreLabel(r){
  const s=K.summary(pool(),r)
  return `${points(s.earned)} / ${s.total} P.${s.pending?' · vorläufig':''}`
 }
 const label=t=>t.pending?'Bewertung offen':`${points(t.points)} / ${t.q.punkte} P.`

 function fields(s){
  const groups=new Map()
  for(const {q,points:earned,pending} of s.rows){
   const lf=M.byKey[q.zu].lf
   if(!groups.has(lf))groups.set(lf,{lf,earned:0,max:0,pending:false})
   const group=groups.get(lf)
   group.earned+=earned;group.max+=q.punkte;group.pending||=pending
  }
  const lines=[...groups.values()].sort((a,b)=>a.pending-b.pending||a.earned/a.max-b.earned/b.max)
  return `<div class="paperfields"><h4>Ergebnis nach Lernfeld</h4>${lines.map(g=>
   btn('field:'+g.lf,`<div class="grow">LF ${g.lf} · ${esc(shortNames[b][g.lf-1])}${bar(g.earned,g.max)}</div><span>${points(g.earned)} / ${g.max} P.${g.pending?'<small>vorläufig</small>':''}</span>${I('right',16)}`,'listrow')).join('')}</div>`
 }
 const missed=s=>s.rows.filter(t=>!t.pending&&t.points+1e-8<t.q.punkte)
 function retryMissed(r){
  const s=K.summary(pool(),r)
  if(s.pending)return
  const rows=missed(s)
  if(!rows.length)return
  const work=rows.reduce((n,t)=>n+t.q.dauer_min,0)
  begin({seed:r.seed,ids:rows.map(t=>t.q.id),total:rows.reduce((n,t)=>n+t.q.punkte,0),
   work,minutes:[15,30,45,60,90].find(m=>m>=work)||90},'Fehler aus der Probeklausur')
 }

 function head(r,s){
  const percent=s.earned+1e-8>=s.total?100:Math.min(99,Math.round(100*s.earned/s.total))
  return `<div class="eyebrow">${r.expired?'Zeit abgelaufen':'Abgegeben'} · ${esc(r.title)}</div>
   <h2>${points(s.earned)} von ${s.total} Punkten ${s.pending?'· vorläufig':'· '+percent+' %'}</h2>${bar(s.earned,s.total)}
   <p>${s.pending?`Noch zu bewertende Texte · ${s.pending}. Vergleiche sie unten mit der Musterlösung.`:'Alle Aufgaben ausgewertet. Das Ergebnis gilt für diese Übung.'}</p>
   ${fields(s)}
   <div class="actions">${!s.pending&&missed(s).length?btn('paper-missed','Nur Fehler wiederholen','primary'):''}${btn('paper-retry','Gleiche Klausur wiederholen','line')}${btn('exam','Neue Klausur','line')}</div>`
 }
 function results(r){
  const s=K.summary(pool(),r)
  return `<div class="paperreview"><section class="panel" id="paperscore" aria-live="polite">${head(r,s)}</section>
   ${s.rows.map((t,i)=>{
    const {q,a,w}=t
    return `<details class="panel paperanswer" ${t.pending||t.points<q.punkte?'open':''}><summary>${i+1}. ${esc(q.operator)} · <span id="score${i}">${label(t)}</span></summary>
     ${material(q,w)}
     ${t.fields?t.fields.map((f,n)=>reviewField(f,q.eingabe[n],a[n],w)).join(''):reviewText(r,t,i)}
     <p class="paperexplain">${html(q.erklaerung,w)}</p>${btn('chapter:'+q.zu,I('book',17)+esc(M.byKey[q.zu].titel),'link')}</details>`
   }).join('')}</div>`
 }
 function action(code,x,y){
  if(code==='paper-shuffle'){seed=K.seed();preview('shuffle');return}
  const r=S.history[arg]
  if(!r?.format||page!=='result')return
  if(code==='paper-missed')return retryMissed(r)
  if(code==='paper-retry'){
   const {ids,minutes,seed,total,work}=r
   return begin({ids:[...ids],minutes,seed,total,work},r.title)
  }
  const q=get(r.ids[x])
  if(!q||!K.isText(q)||!K.complete(q,r.answers[x]))return
  if(code==='paper-zero')r.rubric[x]=[]
  else toggle(r.rubric[x]??=[],+y)
  if(!save())return
  const summary=K.summary(pool(),r)
  $('#paperscore').innerHTML=head(r,summary)
  $('#score'+x).textContent=label(summary.rows[x])
  all('[data-a^="paper-rate:'+x+':"]').forEach((el,i)=>{
   const active=r.rubric[x].includes(i)
   el.setAttribute('aria-pressed',active)
   el.querySelector('span').textContent=active?'✓':'○'
  })
 }
 return {start,preview,startRun,task,input,submit,finish,results,scoreLabel,action}

})()
