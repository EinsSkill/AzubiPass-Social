'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],main=$('#main'),modal=$('#modal')
const esc=v=>String(v??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]))
const fmt=(d,opts={day:'numeric',month:'short'})=>new Date(d+'T12:00').toLocaleDateString('de-DE',opts)
const long=d=>fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replaceAll('ß','ss')
const btn=(a,t,cl='',label='')=>`<button data-a="${esc(a)}" class="${cl}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${t}</button>`
const icon=(a,n,l,c='')=>btn(a,I(n),'icon '+c,l)
const opt=(v,t,x)=>`<option value="${esc(v)}" ${v==x?'selected':''}>${esc(t)}</option>`
const bar=(n,max)=>`<div class="bar"><span style="width:${Math.min(100,n*100/(max||1))}%"></span></div>`
const heading=(t,a='')=>`<div class="heading"><h2>${t}</h2>${a}</div>`
const blank=t=>`<p class="empty">${t}</p>`
const menu=[['home','sun','Heute'],['learn','book','Lernfelder'],['practice','practice','Training'],['exam','exam','Probeklausur'],['plan','cal','Lernplan'],['collection','save','Sammlung'],['progress','chart','Fortschritt'],['settings','settings','Einstellungen'],['community','people','Community']]
const job={kfb:'Büromanagement',ik:'Industriekaufleute'}
let b=localStorage.ap2job==='ik'?'ik':'kfb',key='azubipass2-'+b,S,D,M,page,arg,filter='',timer,toastTimer,stale=false
const toast=t=>{clearTimeout(toastTimer);$('#notice').textContent=t;toastTimer=setTimeout(()=>$('#notice').textContent='',3500)}
function save(){
 try{
  if(stale||JSON.parse(localStorage.getItem(key)||'{"rev":0}').rev!==S.rev){stale=true;throw Error()}
  S.rev++
  try{localStorage.setItem(key,JSON.stringify(S))}catch(e){S.rev--;throw e}
  return true
 }catch{
  show('Speichern fehlgeschlagen',`<p>${stale?'Dein Lernstand wurde in einem anderen Tab geändert. Lade die aktuelle Version, um keine Änderungen zu überschreiben.':'Der Browserspeicher ist voll oder gesperrt. Bitte sichere deine Daten.'}</p>${btn('export','Sicherung herunterladen','line')} ${btn('reload','Neu laden','primary')}`)
  return false
 }
}
window.addEventListener('storage',e=>{if(e.key===key){stale=true;save()}})
// Aus dem Seitenspeicher zurück (Lernzettel → Zurück): Lernstand kann neuer sein
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function show(title,html){modal.innerHTML=heading(title,icon('close','close','Schließen'))+html;if(!modal.open)modal.showModal();modal.scrollTop=0;modal.querySelector('[autofocus]')?.focus()}
// Lernzettel sind eine eigene Seite mit gemeinsamem Lernstand
const readerId=k=>k.beruf+'-'+k.lf+'-'+k.nummer
function go(p,a=''){
 if(p==='chapter'&&M.byKey[a]){location.href='lernzettel.html#'+readerId({...M.byKey[a],beruf:b});return}
 modal.close()
 let h='#'+p+(a?'/'+encodeURIComponent(a):'')
 if(location.hash===h)render();else location.hash=h
}
function navitem([p,n,t]){return btn(p,I(n,21)+t,'nav '+(p===(page=='field'?'learn':page=='run'?'practice':page=='timed'?'exam':page)?'active':''))}
function shell(){
 let name=esc(S.name),date=long(day())
 let logo=`<img src="logo.svg" width="38" alt="">AzubiPass`
 let tools=`<div class="tools">${btn('search',I('search')+'<span>Durchsuchen …</span><kbd>Strg K</kbd>','search','Suche öffnen')}${icon('alerts','bell','Erinnerungen',S.events.some(e=>!e.done&&e.date<=add(2))||dueItems().length?'unread':'')}</div>`
 $('#shell').innerHTML=`<aside>${btn('home',logo,'logo')}<nav aria-label="Hauptmenü">${[...menu.slice(0,4),menu[8]].map(navitem).join('')}<hr>${menu.slice(4,7).map(navitem).join('')}</nav><div class="push"></div>${navitem(menu[7])}<hr>${btn('profile',`<span class="avatar">${esc(S.name[0].toUpperCase())}</span><span class="grow"><b>${name}</b><small>${S.year}. Lehrjahr</small></span>${I('down',16)}`,'profile')}</aside>
 <div class="mobile">${btn('home',logo,'logo')}${tools}</div><div class="dock">${[...menu.slice(0,3),menu[8],['more','menu','Mehr']].map(navitem).join('')}</div>`
 let title=menu.find(x=>x[0]==page)?.[2]||({idea:'Die Idee',field:'Lernfeld '+arg,run:'Training',timed:'Probeklausur',result:'Auswertung'})[page]
 document.title=title+' · AzubiPass'
 return `<header><div>${page=='home'?`<div class="date">${date}</div><h1>Hallo, ${name}<span class="gold">.</span></h1>`:`<div class="date">${job[b]} · ${S.year}. Lehrjahr</div><h1>${title}</h1>`}</div>${tools}</header>`
}
function dueItems(){return dueTasks(S,M)}
function weekly(){
 let start=add(-((new Date().getDay()+6)%7)),dates=Array.from({length:7},(_,i)=>add(i,start)),n=dates.filter(d=>S.days[d]).length
 return `<section class="panel weekly">${heading('Wochenziel',icon('profile','edit','Wochenziel bearbeiten'))}
 <div class="row goal"><div class="ring" style="--pct:${Math.min(n/S.goal,1)*360}deg">${I('flame',32)}</div><div><strong>${n} <span>/ ${S.goal}</span></strong><div>${n>=S.goal?'Ziel erreicht!':'Lerntage'}</div></div></div>
 <div class="week">${dates.map((d,i)=>`<div class="${d==day()?'today':''} ${S.days[d]?'reached':''}"><small>${['Mo','Di','Mi','Do','Fr','Sa','So'][i]}</small><span>${S.days[d]?I('check',16):Number(d.slice(-2))}</span></div>`).join('')}</div></section>`
}
function fieldRow(n){
 let lf=M.fields[n-1],num=lf.kapitel.filter(k=>ready(S,M,k.key)).length
 let ic=['bag','cal','exam','cart','target','calc','chat','bag','chart','calc','layers','globe','flag'][n-1]
 return btn('field:'+n,`<div class="badge c${n%4}">${I(ic,22)}</div><div class="grow"><small>LF ${n}</small><b>${shortNames[b][n-1]}</b></div><div class="meter"><small>${num} / ${lf.kapitel.length} Kapitel</small>${bar(num,lf.kapitel.length)}</div>${I('right',17)}`,'listrow')
}
function events(){return S.events.slice().sort((x,y)=>x.date.localeCompare(y.date))}
function eventRow(e){
 return btn('event:'+e.id,`<span class="sheet"><small>${fmt(e.date,{month:'short'}).replace('.','')}</small>${Number(e.date.slice(-2))}</span><span class="grow"><b>${esc(e.title)}</b><small>${e.done?'Erledigt':delta(e.date)<0?'Überfällig':delta(e.date)==0?'Heute':delta(e.date)==1?'Morgen':'In '+delta(e.date)+' Tagen'} · ${esc(e.type)}</small></span>${I('right',16)}`,'listrow '+(e.done?'done':''))
}
function agenda(){
 let next=events().filter(e=>!e.done).slice(0,3)
 let suggestions=M.chapters.filter(k=>k.year==S.year&&!ready(S,M,k.key)&&k.nummer==1).slice(0,2)
 return `<section class="panel agenda">${heading('Lernplan',icon('event','plus','Termin eintragen','tint'))}
 ${next.map(eventRow).join('')}
 ${!next.length?`<small class="label">Vorschläge für dich</small>${suggestions.map((k,i)=>btn('suggest:'+k.key,`<span class="badge c${i+1}">${I(i?'book':'practice')}</span><span class="grow"><b>${shortNames[b][k.lf-1]}</b><small>LF ${k.lf} · ${k.minuten} Min.</small></span>${I('plus',17)}`,'listrow')).join('')||blank('Plane deine nächste Lerneinheit.')}`:''}
 ${btn('plan','Zum Lernplan','line full')}</section>`
}
function home(){
 let d=schedule(S,M),r=S.exam||S.run,n=r?r.ids.length:d.qs.length
 let fs=[...new Set([M.byKey[S.last]?.lf,d.focus?.lf,6,4,7,...M.fields.map(l=>l.nummer)].filter(Boolean))].slice(0,3)
 return `<div class="homegrid"><section class="hero"><div class="eyebrow">${I('compass',19)} ${r?.end?'Zeit läuft':r?'Training fortsetzen':'Deine Tagesmission'}</div><h2>${esc(r?.title||d.title)}</h2><p>${esc(r?'Aufgabe '+(r.i+1)+' von '+n:d.hint)}</p><div class="meta">${I('clock',17)} ${r?.end?'<span id="remaining">'+Math.ceil((r.end-Date.now())/60000)+' Min. übrig</span>':'ca. '+n*2+' Min.'} <i></i> ${I('layers',17)} ${n} ${n==1?'Aufgabe':'Aufgaben'}</div>${btn(r?.end?'timed':r?'run':'mission',I('play',15)+(r?.end?'Zur Klausur':r?'Weiterlernen':'Mission starten'),'cream')}</section>
 ${weekly()}
 <div class="leftcol">${heading('Schnellstart')}
 <div class="quick">${['Karteikarten','Quiz','Probeklausur'].map((t,i)=>btn(['mode:card','mode:quiz','exam'][i],ill(i)+'<b>'+t+'</b><small>'+[D.karten.length+S.cards.length+' Karten',D.quiz.length+' Aufgaben',S.exam?'Fortsetzen':'Mit Zeitlimit'][i]+'</small>','quickcard qc'+i)).join('')}</div>
 ${heading('Deine Lernfelder',btn('learn','Alle anzeigen','link'))}<div class="panel rows">${fs.map(fieldRow).join('')}</div></div>
 <div class="rightcol">${agenda()}<section class="panel">${heading('Deine Ausbildung')}${btn('profile',I('bag')+'<span class="grow"><b>'+job[b]+'</b><small>'+S.year+'. Lehrjahr</small></span>'+I('down',16),'listrow')}</section></div></div>`
}
function learn(){
 return `<div class="tabs">${['Alle','1. Lehrjahr','2. Lehrjahr','3. Lehrjahr'].map((t,i)=>btn('filter:'+i,t,+filter===i?'on':'')).join('')}</div>
 ${[1,2,3].filter(y=>!+filter||y==filter).map(y=>heading(y+'. Lehrjahr')+'<section class="panel rows">'+M.fields.filter(f=>f.lehrjahr==y).map(f=>fieldRow(f.nummer)).join('')+'</section>').join('')}`
}
const back=(a,t)=>btn(a,I('left',16)+t,'link back')
function chapterRow(k){
 let solved=k.quiz.filter(q=>S.stats[q.id]?.ok).length
 let pending=k.quiz.some(q=>q.transfer&&!S.stats[q.id])
 let read=k.parts.filter((_,i)=>S.leser?.done?.[readerId({...k,beruf:b})+'p'+i]).length
 return btn('chapter:'+k.key,`<span class="badge ${ready(S,M,k.key)?'c0':''}">${ready(S,M,k.key)?I('check'):k.nummer}</span><span class="grow"><b>${esc(k.titel)}</b><small>LF ${k.lf} · ${k.minuten} Min. ${ready(S,M,k.key)?'· Check bestanden':solved?'· '+solved+'/'+k.quiz.length+' richtig'+(pending?' · Zusatzfrage offen':''):read?'· '+read+'/'+k.parts.length+' verstanden':''}</small></span>${S.saved.includes(k.key)?I('save',16):''}${I('right',17)}`,'listrow')
}
function field(){
 let l=M.fields[arg-1]
 return back('learn','Alle Lernfelder')+`<section class="panel"><div class="eyebrow">${l.lehrjahr}. Lehrjahr</div><h2>${esc(l.titel)}</h2><div class="actions">${btn('fieldquiz:'+l.id,'Quiz starten','primary')}${btn('mode:card:'+l.id,'Karteikarten','line')}</div></section>`+heading('Kapitel')+'<div class="panel rows">'+l.kapitel.map(k=>chapterRow(M.byKey[k.key])).join('')+'</div>'
}
const modes={quiz:'Quiz',card:'Karteikarten',free:'Freitext',vocab:'Business English',due:'Wiederholen',weak:'Fehlertraining',number:'Praxisbüro',exam:'Probeklausur'}
const fieldOptions=(v='')=>opt('','Alle Lernfelder',v)+M.fields.map(l=>opt(l.id,'LF '+l.nummer+' · '+shortNames[b][l.nummer-1],v)).join('')
const chapterOptions=v=>opt('','Ohne Kapitel',v)+M.chapters.map(k=>opt(k.key,'LF '+k.lf+' · '+k.titel,v)).join('')
const weak=()=>M.items.filter(q=>S.stats[q.id]?.ok===false)
function resume(r){
 return r?`<section class="panel resume"><b>${esc(r.title)} · Aufgabe ${r.i+1} von ${r.ids.length}</b><div class="actions">${btn(r.end?'timed':'run','Fortsetzen','primary')}${btn('discard:'+(r.end?'exam':'run'),'Verwerfen','link')}</div></section>`:''
}
function practice(){
 const due=dueItems(),errors=weak().length,self=due.filter(q=>q.readerKey).length
 let data=[['quiz','target',D.quiz.length+' Aufgaben mit direktem Feedback'],['card','layers',D.karten.length+S.cards.length+' Karten zum Selbstabfragen'],['free','pen',D.tests.length+' Fragen mit Musterlösung'],['vocab','globe',D.vokabeln.length+' Vokabelblöcke in zwei Richtungen'],['number','calc','5 Rechenfälle mit wechselnden Werten'],['due','repeat',(due.length===1?'1 Aufgabe ist fällig':due.length+' Aufgaben sind fällig')+(self?' · '+self+' aus Selbsttests':'')],['weak','flag',errors===1?'1 offener Fehler':errors+' offene Fehler'],['exam','exam','Aufgabenmix unter Zeitdruck']]
 return resume(S.run)+`<div class="tiles">${data.map(([m,i,t])=>btn('mode:'+m,I(i,26)+'<b>'+modes[m]+'</b><small>'+t+'</small>','panel tile')).join('')}</div>`+heading('Eigene Karten',btn('own',I('plus',17)+' Hinzufügen','link'))+(S.cards.length?btn('custom','Eigene Karten trainieren','line')+S.cards.map(c=>btn('editcard:'+c.id,'<span class="grow">'+esc(c.frage)+'</span>'+I('edit'),'listrow')).join(''):blank('Mach aus einer eigenen Frage eine Lernkarte.'))
}
function configure(mode,lf=''){
 if(mode=='exam')return go('exam')
 if(mode=='number')return show('Praxisbüro','<p>Bearbeite einen Auftrag in fünf Schritten. Die Beträge wechseln mit jeder Runde.</p>'+caseNames.map((title,i)=>btn('office:'+i,I(['cart','exam','layers','chart','calc'][i])+'<span class="grow">'+title+'</span>'+I('right',16),'listrow')).join(''))
 if(mode=='due'||mode=='weak'){
  let qs=mode=='due'?dueItems():weak()
  return qs.length?launch(modes[mode],(mode=='due'?qs:mix(qs)).slice(0,20)):show(modes[mode],blank(mode=='due'?'Gerade ist nichts fällig. Richtige Antworten kommen nach 1, 3, 7, 14, 30 und 60 Tagen wieder.':'Du hast keine offenen Fehler. Starte ein Quiz.'))
 }
 show(modes[mode],`<form id="config"><input type="hidden" name="mode" value="${mode}">
 ${mode=='vocab'?`<label>Vokabelblock<select name="block">${D.vokabeln.map(v=>opt(v.id,v.titel)).join('')}</select></label><label>Richtung<select name="reverse">${opt('','Deutsch → Englisch')+opt('yes','Englisch → Deutsch')}</select></label>`:M.byKey[lf]?`<p>${esc(M.byKey[lf].titel)}</p><input type="hidden" name="chapter" value="${lf}">`:`<label>Bereich<select name="field">${fieldOptions(lf)}</select></label>`}
 <label>Umfang<select name="count">${[5,10,20,9999].map(n=>opt(n,n===9999?'Alle passenden Aufgaben':'Bis zu '+n+' Aufgaben',10)).join('')}</select></label>
 <button class="primary">Training starten</button></form>`)
}
function exam(){
 return resume(S.exam)+Pruefung.start()+`<details class="panel kurztest"><summary>Alternativ · Quiz mit Zeitlimit</summary><section class="examstart"><span class="eyebrow">${I('clock',18)} Prüfungstraining</span><h2>Teste dich unter Zeitdruck</h2><p>Du kannst Aufgaben markieren und Antworten bis zur Abgabe ändern. Die Zeit läuft auch beim Schließen weiter. Unbeantwortete Aufgaben zählen als falsch.</p>
 <form id="examform"><label>Schwerpunkt<select name="field">${fieldOptions()}</select></label><label>Prüfungsumfang<select name="count">${[[5,10],[10,20],[20,40],[30,60]].map(([n,t])=>opt(n,n+' Aufgaben · '+t+' Minuten',10)).join('')}</select></label>
 <small id="estimate"></small><button class="primary" ${S.exam?'disabled':''}>Zeitquiz starten</button></form><hr><small>Eigenes Übungsformat mit Auswahl- und Zuordnungsaufgaben. Keine offizielle IHK-Prüfung. Jede vollständig richtige Aufgabe zählt einen Punkt.</small></section></details>`+historyRows(true)
}
function historyRows(only=false){
 let rows=S.history.map((r,i)=>({...r,index:i})).filter(r=>!only||r.end)
 return heading('Letzte Ergebnisse')+(rows.length?'<div class="panel rows">'+rows.slice(0,12).map(r=>btn('result:'+r.index,`<span class="grow"><b>${esc(r.title)}</b><small>${fmt(r.date,{day:'numeric',month:'short',year:'numeric'})} · ${r.end?'Probeklausur':'Training'}</small></span><b>${r.format?Pruefung.scoreLabel(r):r.points+' / '+r.ids.length}</b>${I('right',16)}`,'listrow')).join('')+'</div>':blank('Deine abgeschlossenen Runden erscheinen hier.'))
}
function launch(title,qs,minutes=0,reverse=false){
 if(!qs.length)return toast('Keine passenden Aufgaben verfügbar.')
 let slot=minutes?'exam':'run'
 if(S[slot])return show('Runde noch offen',resume(S[slot]))
 let r=round(title,qs,minutes);r.own=Object.fromEntries(qs.filter(q=>q.id.startsWith('own-')).map(q=>[q.id,{...q}]));r.reverse=reverse
 if(qs.some(q=>q.kind=='number'))r.numbers=Object.fromEntries(qs.filter(q=>q.kind=='number').map(q=>[q.id,q]))
 S[slot]=r
 if(save())go(minutes?'timed':'run')
}
const question=(r,i)=>r.numbers?.[r.ids[i]]||r.own?.[r.ids[i]]||M.byId[r.ids[i]]
const current=()=>page=='timed'?S.exam:S.run
const isCard=q=>['card','free','vocab'].includes(q.kind)
function solution(q,a,r){
 if(q.kind=='mc')return '<b>'+esc(q.optionen.find(o=>o.richtig).text)+'</b><p>'+esc(q.optionen[a]?.echo||q.optionen.find(o=>o.richtig).echo)+'</p>'
 if(q.kind=='map')return q.aufgaben.map(t=>'<p>'+esc(t.text)+' · <b>'+esc(t.loesung)+'</b></p>').join('')
 if(q.id==='deal-1'&&a!=null&&Math.abs(num(a)-q.value/0.9)<0.005)
  return 'Du hast 2 % vom Listenpreis gerechnet. Zieh zuerst den Rabatt ab. Die Basis für das Skonto ist der Zieleinkaufspreis.<br>'+esc(q.method)+' = <b>'+money(q.value)+'</b>'
 if(q.kind=='number')return esc(q.method)+(q.method.endsWith('.')?' Ergebnis · <b>':' = <b>')+(q.unit&&q.unit!='€'?q.value+' '+esc(q.unit):money(q.value))+'</b>'
 let also=q.kind=='vocab'?(r.reverse?q.auchDe:q.auchEn):[]
 return esc(q.kind=='vocab'&&r.reverse?q.frage:q.antwort)+(also?.length?'<p>Auch richtig · '+esc(also.join(', '))+'</p>':'')+(q.example?'<p>'+esc(q.example)+'</p>':'')
}
function promptText(q,r){return q.kind=='vocab'&&r.reverse?q.antwort:q.frage}
function task(){
 if(current()?.format)return Pruefung.task(S.exam)
 let r=current(),i=r.i,q=question(r,i),a=r.answers[i],checked=r.checked.includes(i),test=r.end>0,ok=score(q,a),flip=isCard(q)&&a?.flip,marked=r.marks.includes(i),k=M.byKey[q.zu]
 let disabled=checked?'disabled':'',input=''
 if(q.kind=='mc')input=r.order[i].map((j,x)=>`<button class="choice ${a===j?'chosen':''} ${checked?(q.optionen[j].richtig?'rightanswer':a===j?'wrong':''):''}" data-a="choose:${j}" aria-pressed="${a===j}" ${disabled}><span>${String.fromCharCode(65+x)}</span>${esc(q.optionen[j].text)}</button>`).join('')
 if(q.kind=='map')input=q.aufgaben.map((v,x)=>`<label>${esc(v.text)}<select data-map="${x}" ${disabled}>${opt('','Auswählen')+r.order[i].map(o=>opt(o,o,a?.[x])).join('')}</select></label>`).join('')
 if(q.kind=='number')input=`<label>${q.unit&&q.unit!="€"?"Anzahl ("+esc(q.unit)+")":"Betrag in Euro"}<input id="amount" inputmode="decimal" value="${esc(a)}" placeholder="0,00" ${disabled}></label>`
 if(['free','vocab'].includes(q.kind))input=`<textarea id="response" rows="${q.kind=='vocab'?2:5}" placeholder="Deine Antwort" aria-label="Deine Antwort" ${flip?'disabled':''}>${esc(a?.text)}</textarea>`
 let result=checked||flip?`<div class="feedback ${checked?ok?'positive':'negative':''}"><b>${checked?(ok?'Richtig':'Noch einmal üben'):'Musterlösung'}</b><div>${solution(q,a,r)}</div></div>`:''
 let foot=test?`${(i?btn('prev','Zurück','line'):'')}${btn('markq',I('flag',17)+(marked?'Markiert':'Markieren'),marked?'tint':'link')}${i<r.ids.length-1?btn('next','Weiter','primary'):btn('submit','Abgeben','primary')}`:checked?btn('next',i===r.ids.length-1?'Zur Auswertung':'Weiter','primary'):isCard(q)?flip?btn('rate:0','Nochmal','line')+btn('rate:1','Gewusst','primary'):btn('flip','Lösung zeigen','primary'):btn('verify','Antwort prüfen','primary')
 return `<div class="work"><section class="panel"><div class="row spread"><b>${esc(r.title)}</b>${btn('home',test?'Verlassen · Zeit läuft':'Pausieren','link')}</div>
 <div class="row spread"><small>Aufgabe ${i+1} von ${r.ids.length}</small>${test?'<b id="timer"></b>':'<small>'+esc(k?'LF '+k.lf:job[b])+'</small>'}</div>${bar(i+Number(checked),r.ids.length)}
 ${q.intro?'<div class="callout">'+esc(q.intro)+'</div>':''}<h2>${esc(promptText(q,r))}</h2>${input}${result}<div class="actions">${foot}</div></section>
 ${test?`<section class="panel">${heading('Aufgaben')}<div class="gridnums">${r.ids.map((id,j)=>btn('jump:'+j,(j+1)+(r.marks.includes(j)?' ⚑':''),(answered(question(r,j),r.answers[j])?'tint ':'line ')+(i==j?'chosen':''))).join('')}</div><small>Grün = beantwortet · ⚑ = markiert</small>${btn('submit','Klausur abgeben','line full')}</section>`:''}</div>`
}
function finish(slot){
 let r=S[slot]
 if(!r)return
 if(r.format)return Pruefung.finish(r)
 r.points=0;r.date=day()
 r.ids.forEach((id,i)=>{let q=question(r,i),ok=score(q,r.answers[i]);if(ok)r.points++;if(!r.checked.includes(i))record(S,q,ok)})
 S.history.unshift(r);S.history.length=Math.min(40,S.history.length);S[slot]=null
 if(save()){if(slot=='exam'&&page!='timed'){toast('Die Klausurzeit ist abgelaufen. Ergebnis unter Fortschritt.');render()}else go('result','0')}
}
function tick(){
 if(!S.exam||stale)return
 let sec=Math.ceil((S.exam.end-Date.now())/1000)
 if(sec<=0){modal.close();finish('exam');return}
 if($('#remaining'))$('#remaining').textContent=Math.ceil(sec/60)+' Min. übrig'
 if($('#timer'))$('#timer').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
function results(){
 if(S.history[arg]?.format)return Pruefung.results(S.history[arg])
 let r=S.history[arg],fail=r.ids.filter((id,i)=>M.byId[id]&&!score(question(r,i),r.answers[i]))
 let link=question(r,Math.max(0,r.ids.indexOf(fail[0])))?.zu
 let topic=M.byKey[link]
 return `<section class="panel"><div class="eyebrow">${esc(r.title)}</div><h2>${r.points} von ${r.ids.length} richtig · ${Math.round(100*r.points/r.ids.length)} %</h2>${bar(r.points,r.ids.length)}<p>${fail.length?'Du kannst die Fehler dieser Runde noch einmal üben.':'Keine offenen Aufgaben in dieser Runde.'}</p><div class="actions">${fail.length?btn('retry','Fehler wiederholen','primary'):''}${btn('home','Zur Startseite','line')}</div></section>
 ${topic?'<section class="panel"><small>Passend zur Runde · LF '+topic.lf+'</small><h2>'+esc(topic.titel)+'</h2><div class="actions">'+btn('chapter:'+topic.key,'Lernzettel öffnen','line')+btn('suggest:'+topic.key,'Einplanen','line')+'</div></section>':''}
 ${heading('Lösungswege')}${r.ids.map((id,i)=>{
  let q=question(r,i),a=r.answers[i],ok=q&&score(q,a),k=M.byKey[q?.zu]
  if(!q)return '<details class="panel review"><summary>Gelöschte Karte</summary></details>'
  let yours=q.optionen?q.optionen[a]?.text:q.aufgaben?q.aufgaben.map((t,j)=>a?.[j]||'–').join(' · '):q.kind=='number'?a:a?.text||(a?.ok?'Gewusst':'Nochmal')
  return `<details class="panel review" ${ok?'':'open'}><summary>${ok?'✓':'×'} &nbsp;${esc(promptText(q,r))}</summary>${q.intro?'<p>'+esc(q.intro)+'</p>':''}<p>Deine Antwort · ${esc(yours||'Keine Angabe')}</p><div class="feedback ${ok?'positive':'negative'}">${solution(q,a,r)}</div>${k?btn('chapter:'+k.key,I('book',17)+esc(k.titel),'link'):''}</details>`}).join('')}`
}
let month=day().slice(0,7)+'-01'
function plan(){
 let start=add(-((new Date(month+'T12:00').getDay()+6)%7),month)
 let scheduled=events().filter(e=>e.date.slice(0,7)==month.slice(0,7))
 return `<div class="actions">${btn('event',I('plus',18)+'Termin eintragen','primary')}${btn('auto',I('compass',18)+'Woche planen','line')}</div>
 <section class="panel calendar">${heading(fmt(month,{month:'long',year:'numeric'}),'<div>'+icon('month:-1','left','Vorheriger Monat')+icon('month:1','right','Nächster Monat')+'</div>')}
 <div class="month">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(t=>'<small>'+t+'</small>').join('')}${Array.from({length:42},(_,i)=>{
  let d=add(i,start),ev=events().filter(e=>e.date==d)
  return btn('date:'+d,Number(d.slice(-2))+ev.map(e=>'<span class="'+(e.done?'done':'')+'">'+esc(e.title)+'</span>').join(''),(d==day()?'today ':'')+(d.slice(0,7)!=month.slice(0,7)?'outside ':'')+(ev.length?'has':''),long(d)+(ev.length?' · '+ev.map(e=>e.title).join(', '):''))}).join('')}</div></section>
 ${heading('Termine im Monat')}<section class="panel rows">${scheduled.map(eventRow).join('')||blank('Wähle einen Tag im Kalender oder erstelle deinen Wochenplan.')}</section>`
}
function editEvent(id='',date=day(),k=''){
 let e=S.events.find(x=>x.id===id)||{date,title:M.byKey[k]?.titel||'',key:k,type:'Lernen'}
 show(id?'Termin bearbeiten':'Neuer Termin',`<form id="eventform"><input type="hidden" name="id" value="${esc(id)}"><label>Titel<input name="title" value="${esc(e.title)}" maxlength="90" required autofocus></label>
 <div class="pair"><label>Datum<input name="date" type="date" required value="${e.date}"></label><label>Art<select name="type">${['Lernen','Klassenarbeit','Prüfung','Abgabe','Sonstiges'].map(t=>opt(t,t,e.type)).join('')}</select></label></div>
 <label>Kapitel verknüpfen<select name="key">${chapterOptions(e.key)}</select></label><div class="actions"><button class="primary">Speichern</button></div></form>
 ${id?`<div class="actions">${e.key?btn('chapter:'+e.key,'Kapitel öffnen','line'):''}${btn('done:'+id,e.done?'Wieder öffnen':'Erledigt','line')}${btn('delete:'+id,'Löschen','danger')}</div>`:''}`)
}
function propose(){
 let reserved=events().filter(e=>!e.done),ks=M.chapters.filter(k=>!ready(S,M,k.key)&&!reserved.some(e=>e.key==k.key)).sort((x,y)=>(x.year!=S.year)-(y.year!=S.year))
 let slots=Array.from({length:7},(_,i)=>add(i)).filter(d=>!reserved.some(e=>e.date==d)&&!S.days[d]).slice(0,Math.max(0,S.goal-reserved.filter(e=>e.date>=day()&&e.date<=add(6)).length))
 let auto=slots.slice(0,ks.length).map((date,i)=>({title:ks[i].titel,date,key:ks[i].key,id:crypto.randomUUID(),type:'Lernen'}))
 show('Die nächsten sieben Tage',auto.length?'<p>Offene Kapitel, passend zu deinem Lehrjahr und deinen freien Tagen.</p>'+auto.map(e=>'<p><b>'+fmt(e.date)+'</b> · '+esc(e.title)+'</p>').join('')+btn('addweek','Termine übernehmen','primary'):blank('Keine weiteren freien Lerntage oder offenen Kapitel für diese Woche.'))
 if(auto.length)modal.querySelector('[data-a="addweek"]').onclick=()=>{S.events.push(...auto);month=day().slice(0,7)+'-01';if(save()){modal.close();render();toast('Lernwoche eingetragen.')}}
}
function collection(){
 let ks=M.chapters.filter(k=>S.saved.includes(k.key)||S.notes[k.key])
 return `<div class="actions">${btn('dictionary',I('book')+'Glossar · '+D.begriffe.length,'line')}${btn('own',I('plus')+'Karte erstellen','line')}</div>${heading('Lesezeichen & Notizen')}<section class="panel rows">${ks.map(k=>chapterRow(k)+(S.notes[k.key]?'<div class="callout note">'+esc(S.notes[k.key])+'</div>':'')).join('')||blank('Öffne einen Lernzettel und setze ein Lesezeichen oder schreibe eine Notiz.')}</section>${heading('Eigene Karten')}${S.cards.length?btn('custom','Stapel lernen','primary')+S.cards.map(c=>btn('editcard:'+c.id,'<span class="grow">'+esc(c.frage)+'</span>'+I('edit'),'listrow')).join(''):blank('Erstelle deine erste Karte für einen eigenen Lernstapel.')}`
}
function own(id='',zu=''){
 let c=S.cards.find(x=>x.id==id)||{zu}
 show('Eigene Karte',`<form id="ownform"><input name="id" type="hidden" value="${esc(id)}"><label>Frage<textarea rows="2" name="frage" required autofocus maxlength="500">${esc(c.frage)}</textarea></label><label>Antwort<textarea rows="4" name="antwort" maxlength="2000" required>${esc(c.antwort)}</textarea></label><label>Kapitel<select name="zu">${chapterOptions(c.zu)}</select></label><button class="primary">Karte speichern</button></form>${id?btn('remove:'+id,'Karte löschen','danger'):''}`)
}
function progress(){
 let done=M.chapters.filter(k=>ready(S,M,k.key)).length,tot=Object.values(S.days).reduce((a,d)=>a+d.total,0),hits=Object.values(S.days).reduce((a,d)=>a+d.hits,0)
 return `<div class="tiles">${[[done+' / '+M.chapters.length,'Kapitel bestanden'],[tot,'Antworten'],[tot?Math.round(hits*100/tot)+' %':'–','Trefferquote'],[Object.keys(S.days).length,'Lerntage']].map(([n,t])=>'<section class="panel"><h2>'+n+'</h2>'+t+'</section>').join('')}</div>
 <p>Ein Kapitel zählt, wenn alle zugehörigen Quizfragen zuletzt richtig beantwortet wurden. Vorgemerkte Selbsttests findest du unter „Wiederholen“. Bereits richtige Antworten bleiben erhalten, wenn eine neue Zusatzfrage dazukommt.</p>
 <div class="actions">${btn('mode:weak','Fehlertraining · '+weak().length,'line')}${btn('mode:due','Wiederholen · '+dueItems().length,'line')}</div>
 ${historyRows()}${heading('Kapitel je Lernfeld')}<section class="panel rows">${M.fields.map(l=>fieldRow(l.nummer)).join('')}</section>`
}
function profile(first=false){
 show(first?'Willkommen bei AzubiPass':'Deine Ausbildung',`${first?'<p>Stell kurz deine Ausbildung ein. Deine Angaben bleiben in diesem Browser.</p>':''}<form id="profileform"><label>Vorname<input name="name" maxlength="30" value="${first?'':esc(S.name)}" required ${first?'autofocus':''}></label><label>Ausbildungsberuf<select name="job">${Object.keys(job).map(j=>opt(j,job[j],b)).join('')}</select></label><label>Lehrjahr<select name="year">${[1,2,3].map(y=>opt(y,y+'. Lehrjahr',S.year)).join('')}</select></label><label>Wochenziel<select name="goal">${[1,2,3,4,5,6,7].map(y=>opt(y,y+(y==1?' Lerntag':' Lerntage'),S.goal)).join('')}</select></label><small>Jeder Beruf hat einen eigenen Lernstand und Lernplan. Beim Wechsel bleiben beide erhalten.</small><button class="primary">${first?'Los geht’s':'Übernehmen'}</button></form>`)
}
function settings(){
 return `<section class="panel">${heading('Profil',icon('profile','edit','Profil bearbeiten'))}<p>${esc(S.name)} · ${job[b]} · ${S.year}. Lehrjahr · ${S.goal} Lerntage pro Woche</p>${btn('profile','Profil & Beruf ändern','line')}</section>
 <section class="panel">${heading('Daten & Sicherung')}<p>Lernstand, Lernplan und Notizen bleiben in diesem Browser. Gruppenbeiträge speichert die Community online unter deinem Community-Konto. Sie sind von der lokalen Sicherung und dem Zurücksetzen deines Lernstands ausgenommen. Sichere deinen Lernstand vor einem Gerätewechsel oder dem Löschen von Browserdaten. Eine Sicherung enthält nur den aktuellen Beruf.</p><div class="actions">${btn('export','Sicherung herunterladen','primary')}${btn('import','Sicherung laden','line')}<input type="file" id="file" accept=".json" aria-label="Sicherungsdatei" hidden></div>${btn('reset','Diesen Lernstand zurücksetzen','danger')}</section>
 <section class="panel">${heading('AzubiPass · Edition II')}<p>Zweite Variante von AzubiPass mit eigenem Lernstand. Die Aufgaben dienen der Übung. Prüfe zeitabhängige Werte und Regelungen in deinen aktuellen Unterlagen.</p>
 <small>${D.lernfelder.length} Lernfelder · ${M.chapters.length} Kapitel · ${D.tests.length} Freitextaufgaben · ${D.quiz.length} Quizaufgaben</small><div class="actions">${btn('idea','So funktioniert AzubiPass','line')}</div><p><a href="../app.html">Zur bisherigen App</a> · <a href="../datenschutz.html">Datenschutz</a> · <a href="../impressum.html">Impressum</a></p><p>Schriften unter SIL Open Font License · <a href="LIZENZ-IBM-Plex-Sans.txt">IBM Plex Sans</a> · <a href="LIZENZ-Source-Serif-4.txt">Source Serif 4</a></p></section>`
}
let searchIndex
function search(dict=false){
 show(dict?'Glossar':'Suche',`<input type="search" id="query" autofocus aria-label="Suchbegriff" placeholder="${dict?'Begriff suchen':'Kapitel, Begriffe, Notizen …'}"><div id="matches"></div>`)
 if(!searchIndex)searchIndex=M.chapters.map(k=>[k,norm(k.titel+' '+shortNames[b][k.lf-1]+' '+(k.summary+k.parts.map(p=>p.title+' '+p.short+' '+p.body).join(' ')).replace(/<[^>]+>/g,''))])
 function find(){
  let t=norm($('#query').value.trim()),entries=D.begriffe.filter(x=>norm(x.titel).includes(t)||t&&norm(x.text).includes(t)).sort((a,b)=>Number(norm(b.titel).startsWith(t))-Number(norm(a.titel).startsWith(t)))
  let ks=dict?[]:searchIndex.filter(([k,v])=>v.includes(t)||norm(S.notes[k.key]||'').includes(t)).map(x=>x[0]).sort((a,b)=>Number(norm(b.titel).includes(t))-Number(norm(a.titel).includes(t)))
  $('#matches').innerHTML=(!entries.length&&!ks.length?blank('Keine Treffer. Versuche ein anderes Stichwort.'):`${ks.length?heading('Kapitel · '+ks.length)+ks.slice(0,5).map(chapterRow).join(''):''}${entries.length?heading('Begriffe · '+entries.length)+entries.map(x=>'<details><summary>'+esc(x.titel)+'</summary>'+esc(x.text)+'</details>').join(''):''}${ks.slice(5).map(chapterRow).join('')}`)
 }
 $('#query').oninput=find
 find()
}
// Einstiege aus dem Lernzettel: index.html#check/<kapitel> usw.
const entry={
 check:['learn',k=>action('check:'+k)],karten:['practice',k=>configure('card',k)],freitext:['practice',k=>configure('free',k)],
 einplanen:['plan',k=>editEvent('',day(),k)],karte:['collection',k=>own('',k)],
 fragen:['community',k=>askGroup(k,sessionStorage.getItem('ap2-frage')||'')],profil:['home',()=>profile()]
}
function render(scroll=true){
 let parts=location.hash.slice(1).split('/'),after
 page=parts[0]||'home'
 try{arg=decodeURIComponent(parts[1]||'')}catch{arg=''}
 if(Object.hasOwn(entry,page)&&(M.byKey[arg]||page=='profil')){let [p,f]=entry[page],k=arg;page=p;arg='';history.replaceState(null,'','#'+p);after=()=>f(k)}
 const views={community,idea,home,learn,field,practice,exam,plan,progress,collection,settings,run:task,timed:task,result:results}
 if(!Object.hasOwn(views,page)||page=='field'&&!M.fields[arg-1]||page=='result'&&!S.history[arg]?.ids||page=='run'&&!S.run||page=='timed'&&!S.exam)page='home'
 main.innerHTML=shell()+views[page]()
 if(scroll){window.scrollTo(0,0);main.focus({preventScroll:true})}
 if(page=='exam'){estimate();if(!S.exam)Pruefung.preview()}
 if(page=='community')openSocial()
 if(page=='timed')tick()
 after?.()
}
function repaint(){render(false)}
function quizpool(field){return M.items.filter(q=>['mc','map'].includes(q.kind)&&(!field||q.lernfeld===field))}
function estimate(){
 const f=$('#examform'),n=Math.min(quizpool(f.field.value).length,+f.count.value)
 $('#estimate').textContent='Verfügbar in dieser Auswahl · '+n+' Aufgaben in '+n*2+' Minuten'
}
function ask(t,p,label,cb){
 show(t,'<p>'+esc(p)+'</p><div class="actions">'+btn('close','Abbrechen','line')+btn('confirm',label,'primary')+'</div>')
 modal.querySelector('[data-a="confirm"]').onclick=()=>{modal.close();cb()}
}
function changed(){if(save()){modal.close();repaint()}}
function answerCheck(ok){
 let r=S.run,i=r.i,q=question(r,i)
 if(r.checked.includes(i))return
 if(isCard(q))r.answers[i]={...r.answers[i],ok}
 if(!answered(q,r.answers[i]))return toast('Bitte beantworte die Aufgabe vollständig.')
 record(S,q,score(q,r.answers[i]));r.checked.push(i)
 if(save()){repaint();$('.feedback').scrollIntoView({block:'nearest'})}
}
function toggle(a,x){if(a.includes(x))a.splice(a.indexOf(x),1);else a.push(x)}
function action(code){
 let [a,x,y]=code.split(':'),r=current(),i=r?.i
 if(a.startsWith('paper-'))return Pruefung.action(a,x,y)
 if(a.startsWith('soc-'))return socialAction(a,x,y)
 if(menu.some(m=>m[0]==a)||['idea','chapter','field','run','timed','result'].includes(a))return go(a,x)
 switch(a){
 case 'close':return modal.close()
 case 'more':return show('Weitere Bereiche',menu.slice(3,8).map(navitem).join(''))
 case 'profile':return profile()
 case 'alerts':return show('Erinnerungen',events().filter(e=>!e.done).map(eventRow).join('')+(dueItems().length?btn('mode:due',dueItems().length+(dueItems().length===1?' Aufgabe':' Aufgaben')+' wiederholen','primary'):blank('Keine Wiederholungen fällig.'))+btn('event','Termin eintragen','line full'))
 case 'search':case 'dictionary':return search(a=='dictionary')
 case 'filter':filter=x;return repaint()
 case 'mission':{let d=schedule(S,M);return launch(d.title,d.qs)}
 case 'office':return launch(caseNames[+x],office(b,+x,Math.floor(Math.random()*9)+1))
 case 'mode':return configure(x,y)
 case 'check':{
  const questions=quizpool().filter(q=>q.zu===x)
  const open=questions.filter(q=>!S.stats[q.id]?.ok)
  return launch('Wissenscheck',mix(open.length?open:questions))
 }
 case 'fieldquiz':return launch('Lernfeld-Quiz',mix(quizpool(x)))
 case 'custom':return launch('Eigene Karten',mix(S.cards))
 case 'retry':{let h=S.history[arg];return launch('Fehler wiederholen',h.ids.map((id,j)=>question(h,j)).filter((q,j)=>q&&M.byId[q.id]&&!score(q,h.answers[j])),0,h.reverse)}
 case 'discard':return ask('Runde verwerfen?','Der Zwischenstand dieser Runde geht verloren. Bereits geprüfte Antworten bleiben in deiner Statistik.','Verwerfen',()=>{S[x]=null;changed()})
 case 'choose':if(!r.checked.includes(i)){r.answers[i]=+x;if(save())repaint()}return
 case 'flip':r.answers[i]={...r.answers[i],flip:true};changed();return
 case 'rate':return answerCheck(x=='1')
 case 'verify':return answerCheck()
 case 'markq':toggle(r.marks,i);return changed()
 case 'prev':case 'next':case 'jump':
  if(!r.end&&!r.checked.includes(i))return
  if(a=='next'&&i==r.ids.length-1)return finish('run')
  r.i=Math.max(0,Math.min(r.ids.length-1,a=='jump'?+x:i+(a=='next'?1:-1)))
  if(save())render()
  return
 case 'submit':{if(r.format)return Pruefung.submit(r);let left=r.ids.filter((id,j)=>!answered(question(r,j),r.answers[j])).length;return ask('Klausur abgeben?',left+' offene und '+r.marks.length+' markierte Aufgaben. Danach kannst du nichts mehr ändern.','Jetzt abgeben',()=>finish('exam'))}
 case 'month':{let d=new Date(month+'T12:00');d.setMonth(d.getMonth()+Number(x));month=day(d);return repaint()}
 case 'event':return editEvent(x)
 case 'suggest':return editEvent('',day(),x)
 case 'date':{let ev=events().filter(e=>e.date==x);if(ev.length)return show(long(x),ev.map(eventRow).join('')+btn('new:'+x,'Termin eintragen','primary'));return editEvent('',x)}
 case 'new':return editEvent('',x)
 case 'done':{let e=S.events.find(e=>e.id==x);e.done=!e.done;return changed()}
 case 'delete':return ask('Termin löschen?','Der verknüpfte Lernstand bleibt erhalten.','Löschen',()=>{S.events=S.events.filter(e=>e.id!==x);changed()})
 case 'auto':return propose()
 case 'own':return own('',x)
 case 'editcard':return own(x)
 case 'remove':return ask('Karte löschen?','Die Karte wird aus deinem Stapel entfernt.','Löschen',()=>{
  if(S.run?.ids.includes(x))return toast('Beende zuerst dein Kartentraining.')
  S.cards=S.cards.filter(c=>c.id!==x);delete S.stats[x];M=prepare(D,b,S);changed()})
 case 'export':{
  let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify({job:b,state:S})],{type:'application/json'}));link.download='AzubiPass-II-'+b+'-'+day()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),4000);return}
 case 'import':return $('#file').click()
 case 'reload':return location.reload()
 case 'reset':return ask('Lernstand zurücksetzen?','Alle Daten für '+job[b]+' in Edition II werden gelöscht, auch Notizen und Lesezeichen. Lade vorher eine Sicherung herunter.','Zurücksetzen',()=>{S={...fresh(),name:S.name,year:S.year,goal:S.goal,rev:S.rev};if(save()){location.href=location.pathname+'#home';location.reload()}})
 }
}
document.addEventListener('click',e=>{
 let target=e.target.closest('button')
 if(target?.dataset.a){e.preventDefault();if(page=='timed'&&S.exam?.end<=Date.now()){tick();return}action(target.dataset.a)}
})
document.addEventListener('input',e=>{
 let el=e.target,r=current()
 if(page=='timed'&&r?.end<=Date.now()){tick();return}
 if(!r||!['run','timed'].includes(page)||r.checked.includes(r.i))return
 if(r.format)return Pruefung.input(r,el)
 if(el.id=='amount')r.answers[r.i]=el.value
 else if(el.id=='response')r.answers[r.i]={text:el.value}
 else if(el.dataset.map!==undefined)(r.answers[r.i]??={})[el.dataset.map]=el.value
 else return
 save()
 if(page=='timed')all('.gridnums button')[r.i].classList.toggle('tint',answered(question(r,r.i),r.answers[r.i]))
})
document.addEventListener('change',async e=>{
 if(e.target.closest('#paperform'))Pruefung.preview(e.target.name)
 if(e.target.closest('#examform'))estimate()
 if(e.target.id=='file'&&e.target.files[0]){
  try{
   let imported=JSON.parse(await e.target.files[0].text());e.target.value=''
   if(imported.job!==b||!valid(imported.state,D,b))throw Error()
   ask('Sicherung übernehmen?','Ersetzt alle aktuellen Daten für '+job[b]+' inklusive laufender Runden.','Übernehmen',()=>{S={...imported.state,rev:S.rev};if(save())location.reload()})
  }catch{e.target.value='';toast('Ungültige Sicherung oder anderer Ausbildungsberuf.')}
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 let f=e.target,v=Object.fromEntries(new FormData(f))
 for(let i of f.querySelectorAll('[required]'))if(!i.value.trim()){i.focus();return}
 if(f.hasAttribute('data-social'))return socialForm(f,v)
 if(f.getAttribute('id')=='profileform'){
  let next={name:v.name.trim(),goal:+v.goal,year:+v.year}
  if(v.job==b){Object.assign(S,next);return changed()}
  try{
   localStorage.ap2job=v.job
   let k='azubipass2-'+v.job
   if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({...fresh(),...next}))
   else{let old=JSON.parse(localStorage[k]);localStorage.setItem(k,JSON.stringify({...old,...next,rev:old.rev+1}))}
  }catch{return toast('Der Browserspeicher ist voll oder gesperrt.')}
  location.href=location.pathname+'#home';location.reload();return
 }
 if(f.getAttribute('id')=='eventform'){
  let ev=S.events.find(x=>x.id===v.id)
  if(ev)Object.assign(ev,v)
  else S.events.push({...v,id:crypto.randomUUID()})
  month=v.date.slice(0,7)+'-01'
  if(save()){modal.close();repaint();toast('Termin gespeichert.')}
  return
 }
 if(f.getAttribute('id')=='ownform'){
  let c=S.cards.find(q=>q.id==v.id)
  if(c){if(S.run?.ids.includes(c.id))return show('Karte im Training',resume(S.run));Object.assign(c,v);delete S.stats[c.id]}
  else S.cards.push({...v,id:'own-'+crypto.randomUUID(),kind:'card'})
  M=prepare(D,b,S)
  if(save()){modal.close();if(page=='community')groupDraw();else repaint();toast('Karte gespeichert.')}
  return
 }
 if(f.getAttribute('id')=='config'){
  let qs=M.items.filter(q=>(v.mode=='quiz'?['mc','map'].includes(q.kind):q.kind==v.mode)&&(!v.block||q.block==v.block)&&(!v.field||M.byKey[q.zu]?.field==v.field)&&(!v.chapter||q.zu==v.chapter))
  return launch(modes[v.mode],mix(qs).sort((a,b)=>priority(S,a)-priority(S,b)).slice(0,+v.count),0,!!v.reverse)
 }
 if(f.id==='paperform')return Pruefung.startRun()
 if(f.getAttribute('id')=='examform'){let qs=mix(quizpool(v.field)).slice(0,+v.count);return launch('Zeitquiz',qs,qs.length*2)}
})
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'&&!modal.open){e.preventDefault();search()}
 if(e.key=='Enter'&&e.target.id=='amount')action('verify')
})
async function init(){
 D=await loadJob(b)
 let stored=JSON.parse(localStorage.getItem(key))
 S=stored||fresh();M=prepare(D,b,S)
 window.addEventListener('hashchange',()=>{modal.close();render()})
 render();timer=setInterval(tick,1000);tick()
 if(S.name==='Azubi'&&!modal.open&&page!='community'&&!sessionStorage.getItem('ap2-start')){sessionStorage.setItem('ap2-start','1');profile(true)}
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
function idea(){
 return `<article class="panel prose examstart">
 <div class="eyebrow">AzubiPass · Edition II</div>
 <h2>Von der ersten Rückfrage bis zur Prüfung</h2>
 <p>Du hast im Betrieb zwei Angebote auf dem Tisch und bist dir beim Skonto unsicher. Abends im Bus hast du zehn Minuten. Genau da setzt AzubiPass an. Du kannst einen echten Arbeitsschritt üben, deine Rechnung prüfen und dir für morgen merken, wo du noch unsicher bist.</p>
 <h3>Was du heute übst</h3>
 <p>Die Startseite bietet dir eine kurze Runde an. Eine laufende Klausur hat Vorrang, danach ein angefangenes Training. Dann zählt ein heute geplantes, noch offenes Kapitel. Sonst kommen Fehler und fällige Wiederholungen vor den nächsten Terminen und dem Stoff deines Lehrjahrs.</p>
 <h3>Wie du Wissen anwendest</h3>
 <p>Ein Beispiel aus dem Praxisbüro führt vom Listenpreis zum günstigeren Angebot. Jede Teilrechnung bekommt einen eigenen Lösungsweg. Wenn dir die Grundlage fehlt, kannst du direkt aus der Auswertung den passenden Lernzettel aufrufen. Lies die Übersicht oder arbeite dich durch die ausführlichen Beispiele. Mit dem Drucksymbol kannst du die Ansicht als PDF sichern.</p>
 <h3>Wie du deinen Fortschritt prüfst</h3>
 <p>Ein Lerntag beginnt mit einer bewerteten Antwort. Ein Kapitel ist erst bestanden, wenn du jede zugehörige Quizaufgabe zuletzt richtig gelöst hast. Bei Freitext, Karten und Englisch vergleichst du selbst mit der Lösung. In der Probeklausur erhältst du Teilpunkte. Für freie Antworten vergleichst du deinen Text nach der Abgabe mit der Musterlösung und bewertest ihn anhand der Kriterien.</p>
 <h3>Wann Aufgaben wiederkommen</h3>
 <p>Offene Fehler und im Selbsttest vorgemerkte Fragen sind sofort wieder fällig. Eine Vormerkung zählt nicht als Fehler. Bei richtigen Antworten wächst der Abstand auf 1, 3, 7, 14, 30 und schließlich 60 Tage. Eine falsche Antwort setzt die Reihe für diese Aufgabe zurück. Die Trefferquote zeigt deine bisherigen Antworten, aus ihr lässt sich keine Prüfungsnote vorhersagen.</p>
 <h3>Gemeinsam lernen</h3><p>Mit „Gruppe fragen“ stellst du deine Frage direkt zum Kapitel. Dafür brauchst du ein Community-Konto und eine Lerngruppe. Wer die Frage stellt, kann eine beste Antwort wählen. Mit „Aktualisieren“ siehst du neue Beiträge. Ein Quizduell am selben Gerät könnt ihr auch ohne Konto spielen.</p><h3>Wie du die Woche planst</h3>
 <p>Stell deinen Beruf, dein Lehrjahr und dein Wochenziel ein. Der Lernplan schlägt freie Tage und passende Kapitel für die kommenden sieben Tage vor. Du kannst den Vorschlag ändern, Termine mit Kapiteln verknüpfen und nach dem Lernen abhaken.</p>
 <div class="callout"><b>Dein Lernstand gehört dir.</b><p>Sichere deine Daten pro Beruf in den Einstellungen, wenn du das Gerät wechseln möchtest. Am neuen Gerät wählst du denselben Beruf und lädst deine Sicherung.</p></div>
 <div class="actions">${btn('home','Zur Tagesmission','primary')}${btn('mode:number','Praxisbüro öffnen','line')}</div></article>`
}
init().catch(err=>{console.error(err);main.innerHTML='<h2>Lernraum konnte nicht geladen werden.</h2>'+btn('reload','Erneut versuchen','primary')})
