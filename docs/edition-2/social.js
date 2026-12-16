'use strict'
/* Community der Edition II. Oberfläche aus der Vorschau, Daten über die
   vorhandene Schicht ../mittel/community.js (Supabase, Regeln in der Datenbank).
   Karten sind Tipps mit der Überschrift „Lernkarte · …“, damit die Datenbank
   und die bisherige App unverändert bleiben. */
let socialData=null,groupFilter='all',groupTopic='',groupLoading=false,duel=null,askTopic='',askText='',openThread='',joining='',socialRun=0
const groupKinds={question:'Frage',tip:'Lerntipp',card:'Lernkarte'},CARD='Lernkarte · ',PAGE=40
const reasons={falsch:'Inhalt ist falsch',beleidigung:'Beleidigung',persoenliche_daten:'Persönliche Daten',urheberrecht:'Urheberrecht',spam:'Spam',sonstiges:'Sonstiges'}
const groupLocal=()=>'azubipass2-room'
const C=()=>window.AP?.community
if(C())C().CFG.bibliothek='../mittel/supabase.js'
const accountLink=(t,cl='line')=>`<a class="button ${cl}" href="../app.html#community">${t}</a>`
function community(){
 return `<div class="socialhead"><div><div class="eyebrow">${I('people')} Zusammen lernen</div><h2>Deine Lerngruppe</h2><p>Stellt Fragen, erklärt euch Rechenwege und teilt eure besten Lernkarten.</p></div><div class="versus"><div class="rivals"><span>A</span><em>vs.</em><span>B</span></div>${btn('soc-duel','Quizduell zu zweit','cream')}<small>Ein Gerät · 5 Fragen</small></div></div><div id="socialarea" aria-live="polite">${blank('Gruppen werden geladen …')}</div>`
}
const kindOf=p=>p.art==='frage'?'question':p.titel.startsWith(CARD)?'card':'tip'
// Zuordnung Datenbank ↔ Kapitel: IK-Lernfelder heißen dort lf1–lf13 und haben kein Kapitel
const dbField=f=>f?.replace(/^ik2024-lf0?/,'lf')
function topicOf(p){
 if(!p.lernfeld)return {}
 if(p.beruf!==b)return {label:job[p.beruf]+' · '+(p.lernfeld==='buchfuehrung'?'LF 6':p.lernfeld.replace('lf','LF '))}
 let f=M.fields.find(l=>dbField(l.id)===p.lernfeld),k=f&&p.kapitel?M.byKey[f.kapitel.find(x=>x.id===p.kapitel)?.key]:null
 return {field:f?.id,key:k?.key,label:f?'LF '+f.nummer+(k?' · '+k.titel:' · '+shortNames[b][f.nummer-1]):''}
}
async function openSocial(){
 if(arg.startsWith('invite-'))joining=arg.slice(7).replace(/[^0-9A-Za-z]/g,'').slice(0,12)
 await loadSocial()
}
async function loadSocial(room=localStorage.getItem(groupLocal())||''){
 const run=++socialRun,area=()=>run===socialRun&&page==='community'?$('#socialarea'):null
 const stop=html=>{socialData=null;if(area())area().innerHTML=html}
 if(!C())return stop(`<section class="panel"><p>Die Community braucht eine Internetverbindung.</p>${btn('reload','Erneut versuchen','line')}</section>`)
 try{
  const session=await C().sitzung()
  if(!session)return stop(loginView())
  const me=await C().profil()
  if(!me)return stop(`<section class="panel"><h2>Noch ein Schritt</h2><p>Für die Community brauchst du ein Profil und den Beta-Zugangscode deiner Klasse. Das legst du einmal in der bisherigen App an und kommst danach hierher zurück.</p><div class="actions">${accountLink('Profil anlegen','primary')}${btn('soc-logout','Abmelden','link')}</div></section>`)
  if(!await C().beitraegeFrei())return stop(`<section class="panel"><h2>Bald geht es los</h2><p>Die Lerngruppen sind für die Klassen-Beta noch nicht freigeschaltet. Das Quizduell kannst du schon spielen.</p>${btn('soc-logout','Abmelden','link')}</section>`)
  const groups=(await C().gruppen(true))||[]
  const current=groups.find(g=>g.id===room)||groups[0]
  let data={me:me.id,team:me.rolle==='team',beruf:me.beruf,groups:groups.map(g=>({id:g.id,name:g.name})),room:current?.id||'',people:[],posts:[],answers:{},admin:current?.meine_rolle==='leitung',next:null}
  if(current){
   const [people,first,code]=await Promise.all([C().mitglieder(current.id),C().beitragSeite({gruppe:current.id,ohneAusgeblendete:true,anzahl:PAGE}),C().gruppenCode(current.id)])
   data.people=(people||[]).map(m=>({id:m.nutzer_id,alias:m.profil?.anzeigename||'Mitglied',admin:m.rolle==='leitung'}))
   data.posts=first.zeilen;data.next=first.weiter;data.code=code||''
  }
  if(run!==socialRun)return
  if(data.room!==socialData?.room){openThread='';groupFilter='all';groupTopic=''}
  socialData=data
  try{if(data.room)localStorage.setItem(groupLocal(),data.room);else localStorage.removeItem(groupLocal())}catch{}
  if(openThread)await loadAnswers(openThread)
  if(!area())return
  groupDraw()
  if(joining){let code=joining;joining='';arg='';history.replaceState(null,'','#community');return groupEntry('join',code)}
  if(askTopic&&data.room&&!modal.open){let t=askTopic,x=askText;askTopic=askText='';compose('question',t,x)}
 }catch(err){
  if(err?.art==='veraltet')return
  if(err?.art==='anmeldung')return stop(loginView())
  stop(`<section class="panel"><p>${esc(err?.message||'Keine Verbindung zur Community. Prüfe deine Internetverbindung.')}</p>${btn('soc-refresh','Erneut versuchen','line')}</section>`)
 }
}
function loginView(){
 return `<section class="panel"><h2>Mit wem lernst du?</h2><p>Melde dich mit deinem Community-Konto an. Es ist dasselbe Konto wie in der bisherigen App. Deine Notizen und dein Lernstand bleiben auf deinem Gerät.</p>${askTopic?'<p><b>Deine Frage zum Kapitel ist vorgemerkt.</b></p>':''}
 ${groupForm('login','<label>E-Mail-Adresse<input name="mail" type="email" autocomplete="email" required></label><label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>','Anmelden')}
 <p>${accountLink('Konto erstellen oder Passwort vergessen','link')}</p></section>`
}
async function loadAnswers(id){
 const d=socialData,list=await C().antworten(id)
 if(d===socialData||d?.room===socialData?.room)socialData.answers[id]=(list||[]).filter(a=>!a.versteckt)
}
// Führt eine Änderung aus; Formulare behalten bei Fehlern ihre Eingaben
async function run(task,{form,done,reload=true}={}){
 if(groupLoading)return
 groupLoading=true
 const submit=form?.querySelector('[type=submit]'),alert=form?.querySelector('[role=alert]')
 if(submit)submit.disabled=true
 if(alert)alert.textContent=''
 try{
  await task()
  if(form&&form.closest('dialog')&&form.isConnected)modal.close()
  groupLoading=false
  if(reload&&page==='community')await loadSocial()
  done?.()
 }catch(err){
  const text=err?.message||'Das hat nicht geklappt. Versuch es erneut.'
  if(alert?.isConnected)alert.textContent=text+(err?.art==='unklar'?' Du kannst gefahrlos noch einmal senden.':'')
  else toast(text)
 }finally{groupLoading=false;if(submit)submit.disabled=false}
}
function groupDraw(){
 const el=$('#socialarea'),g=socialData
 if(!g||!el)return
 let room=g.groups.find(x=>x.id===g.room)
 let controls=`<div class="actions">${btn('soc-create',I('plus',17)+'Gruppe gründen','primary')}${btn('soc-join','Mit Code beitreten','line')}</div>`
 let account=`<div class="actions">${accountLink('Profil und alle Beiträge','link')}${btn('soc-logout','Abmelden','link')}</div>`
 if(!room){
  el.innerHTML=`<section class="panel"><h2>Mit wem lernst du?</h2><p>Gründe eine private Gruppe für deine Klasse oder tritt mit einem Gruppencode bei. Deine Notizen und dein Lernstand bleiben auf deinem Gerät.</p>${askTopic?'<p><b>Deine Frage zum Kapitel ist vorgemerkt.</b></p>':''}${controls}<small>Nur Personen mit Community-Konto und Gruppencode können beitreten. In der Gruppe erscheint dein Anzeigename.</small>${account}</section>`
  return
 }
 const entries=g.posts.filter(p=>(!groupTopic||topicOf(p).field===groupTopic)&&(groupFilter==='all'||groupFilter==='open'&&p.art==='frage'&&!p.geloest||groupFilter==='mine'&&p.autor_id===g.me||groupFilter===kindOf(p)))
 el.innerHTML=`<div class="socgrid"><div>
 <section class="panel groupbar"><div class="row spread"><div class="grow"><small>${g.people.length} ${g.people.length===1?'Mitglied':'Mitglieder'}</small><h2>${esc(room.name)}</h2></div>${icon('soc-refresh','repeat','Aktualisieren')}${btn('soc-members',I('people',18)+'Gruppe','line')}</div>
 <div class="actions">${btn('soc-compose:question',I('chat',17)+'Frage stellen','primary')}${btn('soc-compose:tip','Tipp teilen','line')}${btn('soc-compose:card','Karte teilen','line')}</div></section>
 <div class="row filters"><select id="groupFilter" aria-label="Beiträge filtern">${[['all','Alle Beiträge'],['open','Offene Fragen'],['card','Lernkarten'],['tip','Lerntipps'],['mine','Meine Beiträge']].map(([v,t])=>opt(v,t,groupFilter)).join('')}</select>
 <select id="groupTopic" aria-label="Lernfeld filtern">${fieldOptions(groupTopic)}</select></div>
 ${entries.map(postView).join('')||'<section class="panel"><h2>'+(g.posts.length?'Keine passenden Beiträge':'Noch keine Beiträge')+'</h2><p>'+(g.posts.length?'Ändere die Filter, um weitere Beiträge zu sehen.':'Was war heute im Unterricht unklar? Stell die erste Frage oder teile eine Eselsbrücke.')+'</p></section>'}
 ${g.next?btn('soc-more','Ältere Beiträge laden','line full'):''}
 </div><div><section class="panel">${heading('Meine Gruppen')}${g.groups.map(r=>btn('soc-switch:'+r.id,I('people')+'<span class="grow">'+esc(r.name)+'</span>'+(r.id===g.room?I('check',16):''),'listrow')).join('')}
 ${controls}</section><section class="panel">${heading('In dieser Gruppe')}<p>Frag konkret, erkläre deinen Lösungsweg und hilf anderen weiter. Teile keine persönlichen Daten oder vertraulichen Unterlagen.</p>
 <small>Meldungen sieht das AzubiPass-Team.</small>${account}</section></div></div>`
}
function postView(p){
 let g=socialData,kind=kindOf(p),t=topicOf(p),open=openThread===p.id,answers=g.answers[p.id]||[],n=Number(p.antworten)||0
 return `<section class="panel thread" id="thread-${p.id}">
 <div class="row spread"><span class="tag">${groupKinds[kind]}${p.geloest?' · Gelöst':''}</span>${t.key?btn('chapter:'+t.key,esc(t.label),'link topic'):t.label?`<small>${esc(t.label)}</small>`:''}</div>
 <h3>${esc(kind==='card'?p.titel.slice(CARD.length):p.titel)}</h3>${postBody(p,kind)}
 ${kind==='card'?btn('soc-copycard:'+p.id,I('plus',17)+'In meine Karten übernehmen','line'):''}
 <div class="row spread">${btn('soc-thread:'+p.id,I('chat',16)+n+(n===1?' Antwort':' Antworten')+I(open?'down':'right',16),'link')}${btn('soc-reply:'+p.id,'Antworten','link')}</div>
 ${open?answers.map(a=>`<div class="reply">${a.beste?'<span class="tag">Beste Antwort</span>':''}${postBody(a)}${g.me===p.autor_id&&p.art==='frage'?btn('soc-best:'+a.id,a.beste?'Markierung entfernen':'Als beste Antwort wählen','link'):''}</div>`).join('')||blank('Noch keine Antworten.'):''}</section>`
}
// Ohne kind ist es eine Antwort
function postBody(p,kind){
 const g=socialData,own=g.me===p.autor_id,name=kind?p.autor_name:p.autor?.anzeigename
 let content=`<p class="postbody">${esc(p.text)}</p>`,n=Number(p.hilfreich_zahl)||0
 return `${kind==='card'?'<details><summary>Lösung ansehen</summary>'+content+'</details>':content}
 <div class="postline"><small><b>${esc(name||'Mitglied')}</b> · ${new Date(p.erstellt_am).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})}</small>
 <div>${!kind?'':own?'<small>'+n+' hilfreich</small>':btn('soc-like:'+p.id,I('heart',17)+' '+n,'icon '+(p.von_mir_hilfreich?'liked':''),(p.von_mir_hilfreich?'Hilfreich zurücknehmen':'Hilfreich')+' · '+n)}
 ${own?'':btn('soc-report:'+p.id+':'+(kind?'beitrag':'antwort'),'Melden','link')}
 ${own?btn('soc-delete:'+p.id+':'+(kind?'beitrag':'antwort'),'Löschen','danger'):''}</div></div>`
}
function groupForm(type,body,label){
 return `<form data-social="${type}">${body}<p role="alert"></p><button class="primary" type="submit">${label}</button></form>`
}
function groupEntry(type,code=''){
 show(type==='create'?'Gruppe gründen':'Gruppe beitreten',groupForm(type,`<p>Nur Mitglieder sehen den Austausch in der Gruppe.</p>
 ${type==='create'?'<label>Gruppenname<input name="name" minlength="3" maxlength="60" placeholder="z. B. Büromanagement B2" required autofocus></label>':`<label>Gruppencode<input name="code" maxlength="12" value="${esc(code)}" required autofocus autocomplete="off" autocapitalize="characters"></label>`}
 <small>Gruppe und Beiträge werden online gespeichert. Persönliche Lernstände bleiben privat.</small>`,type==='create'?'Gründen':'Beitreten'))
}
function compose(kind,topic='',text=''){
 let reply=kind==='answer'
 show(({question:'Frage stellen',tip:'Lerntipp teilen',card:'Lernkarte teilen',answer:'Antwort schreiben'})[kind],groupForm('post',`<input type="hidden" name="kind" value="${kind}">
 ${reply?`<input type="hidden" name="parent" value="${esc(topic)}"><p>${esc(socialData.posts.find(p=>p.id===topic)?.titel)}</p>`:`<label>${kind==='card'?'Vorderseite':kind==='question'?'Deine Frage':'Überschrift'}<input name="title" minlength="3" maxlength="${kind==='card'?120-CARD.length:120}" value="${esc(text.length<=120&&!text.includes('\n')?text:'')}" required autofocus></label>`}
 <label>${kind==='card'?'Rückseite':reply?'Deine Antwort':kind==='tip'?'Dein Tipp':'Was hast du schon versucht?'}<textarea rows="4" name="body" maxlength="${reply?2000:4000}" required ${reply?'autofocus':''}>${esc(text.length>120||text.includes('\n')?text:'')}</textarea></label>
 ${reply?'':`<label>Kapitel auswählen<select name="topic">${chapterOptions(topic)}</select></label>`}
 <small>Sichtbar für die Gruppe „${esc(socialData.groups.find(g=>g.id===socialData.room)?.name)}“.</small>`,reply?'Antwort senden':'In der Gruppe teilen'))
}
function askGroup(k,text=''){
 sessionStorage.removeItem('ap2-frage')
 if(socialData?.room&&page==='community'&&$('.socgrid'))return compose('question',k,text)
 askTopic=k;askText=text
}
function membersDialog(){
 const g=socialData
 show('Gruppe verwalten',`${g.code?`<div class="callout"><b>Gruppencode</b><div class="code">${esc(g.code)}</div>${btn('soc-copy','Code kopieren','line')} ${btn('soc-invite','Link kopieren','line')}<p class="copyhint" role="status"></p></div><p>Wer beitreten möchte, braucht ein Community-Konto und diesen Code.</p>`:''}
 ${g.people.map(p=>`<div class="listrow"><span class="grow">${esc(p.alias)}${g.me===p.id?' (du)':''}</span>${p.admin?'<small>Leitung</small>':g.admin?btn('soc-exclude:'+p.id,'Entfernen','danger'):''}</div>`).join('')}
 <hr>${btn('soc-leave','Gruppe verlassen','danger')}`)
}
function socialForm(f,v){
 let type=f.dataset.social
 if(type==='duel')return startDuel(v)
 if(type==='login')return run(()=>C().anmeldenMitPasswort(v.mail,v.password),{form:f})
 if(type==='create')return run(async()=>{let id=await C().gruppeGruenden({name:v.name,beschreibung:'',offen:false});localStorage.setItem(groupLocal(),id)},{form:f,done:()=>{if(socialData?.room&&!modal.open)membersDialog()}})
 if(type==='join')return run(async()=>{let id=await C().gruppeBeitreten(v.code);localStorage.setItem(groupLocal(),id)},{form:f,done:()=>toast('Du bist jetzt in der Gruppe.')})
 if(type==='report')return run(()=>C().meldungSenden({art:v.art,ziel:v.target,grund:v.reason,hinweis:v.note}),{form:f,reload:false,done:()=>toast('Danke. Das Team prüft die Meldung.')})
 if(type==='post'){
  // Gleiche Kennung bei erneutem Senden: kein doppelter Beitrag
  const id=f.dataset.vorgang||=C().neueVorgangskennung(),room=socialData.room
  if(v.parent){openThread=v.parent;return run(()=>C().antwortSchreiben(v.parent,v.body,id),{form:f,done:()=>toast('Antwort gespeichert.')})}
  return run(async()=>{
   const k=M.byKey[v.topic]
   if(k&&socialData.beruf!==b){await C().profilAendern({beruf:b});socialData.beruf=b}
   await C().veroeffentlichen({gruppe:room,vorgang:id,art:v.kind==='question'?'frage':'tipp',titel:(v.kind==='card'?CARD:'')+v.title.trim(),text:v.body.trim(),lernfeld:k?dbField(k.field):null,kapitel:k&&b==='kfb'?k.id:null})
   groupFilter='all';groupTopic=''
  },{form:f,done:()=>toast('Beitrag geteilt.')})
 }
}
function socialAction(a,x,y){
 const g=socialData,p=g?.posts?.find(p=>p.id===x)
 let cmd=a.slice(4)
 switch(cmd){
 case 'duel':return duelSetup()
 case 'play':return playDuel()
 case 'pick':return duelPick(+x)
 case 'refresh':return loadSocial()
 case 'switch':return loadSocial(x)
 case 'logout':return run(async()=>{await C().abmelden();socialData=null;localStorage.removeItem(groupLocal())})
 case 'members':return membersDialog()
 case 'copy':case 'invite':{
  const value=cmd==='copy'?g.code:location.origin+location.pathname+'#community/invite-'+g.code
  const message=modal.querySelector('.copyhint')
  return Promise.resolve().then(()=>navigator.clipboard.writeText(value)).then(()=>message.textContent=cmd==='copy'?'Gruppencode kopiert.':'Gruppenlink kopiert.').catch(()=>{message.textContent=value})
 }
 case 'create':case 'join':return groupEntry(cmd)
 case 'compose':return compose(x)
 case 'reply':return compose('answer',x)
 case 'more':return run(async()=>{const r=await C().beitragSeite({gruppe:g.room,ohneAusgeblendete:true,anzahl:PAGE,nach:g.next});if(g===socialData){g.posts.push(...r.zeilen);g.next=r.weiter;groupDraw()}},{reload:false})
 case 'thread':
  if(openThread===x){openThread='';return groupDraw()}
  openThread=x
  return run(async()=>{await loadAnswers(x);groupDraw()},{reload:false})
 case 'best':{const a=Object.values(g.answers).flat().find(a=>a.id===x);return run(()=>C().besteAntwort(x,!a.beste))}
 case 'like':return run(()=>C().hilfreich(x,!p.von_mir_hilfreich))
 case 'copycard':return show('Karte übernehmen',`<form id="ownform"><input name="id" type="hidden" value=""><label>Frage<textarea name="frage" maxlength="500" required>${esc(p.titel.slice(CARD.length))}</textarea></label><label>Antwort<textarea name="antwort" maxlength="4000" rows="5" required>${esc(p.text)}</textarea></label><input type="hidden" name="zu" value="${esc(topicOf(p).key||'')}"><button class="primary">Karte speichern</button></form>`)
 case 'report':return show('Beitrag melden',groupForm('report',`<p>Das AzubiPass-Team prüft den Beitrag.</p><input type="hidden" name="target" value="${esc(x)}"><input type="hidden" name="art" value="${y}"><label>Grund<select name="reason">${Object.entries(reasons).map(([v,t])=>opt(v,t)).join('')}</select></label><label>Hinweis (optional)<textarea name="note" rows="2" maxlength="500"></textarea></label>`,'Meldung senden'))
 case 'delete':return ask((y==='beitrag'?'Beitrag':'Antwort')+' löschen?',y==='beitrag'?'Der Beitrag und zugehörige Antworten werden dauerhaft entfernt.':'Die Antwort wird dauerhaft entfernt.','Löschen',()=>run(()=>y==='beitrag'?C().beitragLoeschen(x):C().antwortLoeschen(x)))
 case 'exclude':return ask('Mitglied entfernen?','Die Person sieht die Gruppe nicht mehr. Ihre Beiträge bleiben stehen. Mit dem Gruppencode könnte sie erneut beitreten.','Entfernen',()=>run(()=>C().mitgliedEntfernen(g.room,x)))
 case 'leave':return ask('Gruppe verlassen?',g.people.length===1?'Du bist das letzte Mitglied. Die Gruppe und alle Beiträge werden gelöscht.':'Deine Beiträge bleiben in der Gruppe.'+(g.admin&&g.people.filter(p=>p.admin).length===1?' Die Leitung geht an das Mitglied, das am längsten dabei ist.':''),'Verlassen',()=>run(()=>C().gruppeVerlassen(g.room)))
 }
}
document.addEventListener('change',e=>{
 if(e.target.id==='groupTopic'){groupTopic=e.target.value;groupDraw()}
 if(e.target.id==='groupFilter'){groupFilter=e.target.value;groupDraw()}
})
function duelSetup(){
 show('Quizduell am Gerät',groupForm('duel',`<p>Ihr beantwortet nacheinander dieselben fünf Fragen. Erst am Ende seht ihr die Lösungen. Eure Antworten bleiben aus dem persönlichen Lernstand heraus.</p>
 <div class="pair"><label>Person A<input name="first" value="${esc(S.name)}" maxlength="24" required></label><label>Person B<input name="second" placeholder="Spitzname" maxlength="24" autofocus required></label></div>
 <label>Thema<select name="field">${fieldOptions()}</select></label>`,'Duell vorbereiten'))
}
function startDuel(v){
 if(!v.first.trim()||!v.second.trim()||v.first.trim()===v.second.trim()){modal.querySelector('[role=alert]').textContent='Wählt zwei unterschiedliche Namen.';return}
 let pool=quizpool(v.field).filter(q=>q.kind==='mc')
 let pairs=mix(pool.map(q=>({question:q.frage,choices:q.optionen.map(o=>o.text),correct:q.optionen.findIndex(o=>o.richtig),reason:q.optionen.find(o=>o.richtig).echo,zu:q.zu})))
 if(pairs.length<5)for(let q of mix(quizpool(v.field).filter(q=>q.kind==='map')))for(let t of q.aufgaben)pairs.push({question:q.frage+' · '+t.text,choices:q.kategorien,correct:q.kategorien.indexOf(t.loesung),zu:q.zu})
 duel={players:[v.first,v.second],turn:0,rounds:mix(pairs).slice(0,5),answers:[[],[]]}
 duelPass()
}
function duelPass(){
 show('Gerät übergeben',`<div class="duelcenter"><div class="avatar">${duel.turn?'B':'A'}</div><h2>${esc(duel.players[duel.turn])} ist dran</h2><p>Die andere Person schaut kurz weg.</p>${btn('soc-play','Bereit','primary')}</div>`)
}
function playDuel(){
 const d=duel,n=d.answers[d.turn].length,q=d.rounds[n]
 show(esc(d.players[d.turn])+' · '+(n+1)+' / '+d.rounds.length,bar(n,d.rounds.length)+`<h3>${esc(q.question)}</h3>`+mix(q.choices.map((_,i)=>i)).map((j,i)=>btn('soc-pick:'+j,'<span>'+String.fromCharCode(65+i)+'</span>'+esc(q.choices[j]),'choice')).join(''))
}
function duelPick(x){
 let d=duel
 d.answers[d.turn].push(x)
 if(d.answers[d.turn].length<d.rounds.length)return playDuel()
 if(!d.turn){d.turn=1;return duelPass()}
 let points=d.answers.map(a=>a.reduce((sum,v,i)=>sum+Number(d.rounds[i].correct===v),0))
 show('Auswertung',`<div class="duelcenter"><div class="eyebrow">${esc(d.players[0])} &nbsp; / &nbsp; ${esc(d.players[1])}</div><h1>${points.join(' : ')}</h1><h2>${points[0]===points[1]?'Unentschieden':esc(d.players[Number(points[1]>points[0])])+' gewinnt!'}</h2></div>
 ${d.rounds.map((q,i)=>`<details><summary>${esc(q.question)}</summary>${d.players.map((name,j)=>'<p>'+esc(name)+' · '+esc(q.choices[d.answers[j][i]])+(d.answers[j][i]===q.correct?' ✓':' ×')+'</p>').join('')}<b>${esc(q.choices[q.correct])}</b><p>${esc(q.reason)}</p>${btn('chapter:'+q.zu,'Zum Lernzettel','link')}</details>`).join('')}${btn('soc-duel','Noch eine Runde','primary full')}`)
 duel=null
}
