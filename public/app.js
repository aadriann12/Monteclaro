import {weather,profileOf,notePlayerAction,addGrudge,initRealismo} from './realismo.js'
import {initDrama,activePlots,confessionFor,factionsOf,sparkRumor,hostConfessionNight,provokeRivalry,relocateResident,dramaTargets,dramaLabels,toneIcons} from './drama.js'
import {buildRecap,festival,prioritizeTask,tradeVisitor,rankOf,initVida} from './vida.js'
import {drawRelations,drawCharts} from './graficos.js'
import {sound} from './sonido.js'
import {plots} from './parcelas.js'
import {places,stages,stage,shifts,progress,activeSite,present,canBuild} from './vega.js'
import {prepare,temperature,forecast,stock,heated,hearth,households,soup,diners,storm} from './invierno.js'
import {mind} from './mente.js'
import {period,replay} from './continuidad.js'
import {rooms,visit,refreshRoom} from './interiores.js'
import {madrid,bedtime,wakeTime} from './reloj.js'
import {sceneBatch,accept,snapshot,forgetPlans,interval} from './planes.js'
import {barrios,barrio,mapWidth,mapHeight} from './calles.js'
import {establish,goals,parties,modes,population,active,awake,adult,resident,moveIn,isOpen,incident,investigate,judge,news,record} from './sociedad.js'
import {updateTown,createCitizen,jobs,traits,now,policies,structures,sites,day,clock,newWorld,syncTime,walk,tally,vote,cloudInput,applyCloud} from './mundo.js'
import {regionPreview,miniature,camera,draw,controls,ready,go,zoom,pan} from './mapa.js'

const $=id=>document.getElementById(id)
const storeKey='monteclaro.villa.5'
const commonVisitKey='monteclaro.comun.vista'
const shared=new URLSearchParams(location.search).get('villa')==='comun'
let canonical,updating=false,retryAfter=0,offline=false,serverMinute
async function getWorld(){
  const response=await fetch('/api/villa',{signal:AbortSignal.timeout(22000)})
  if(!response.ok)throw Error('Villa no disponible')
  const {world}=await response.json()
  updateTown(world)
  prepare(world)
  serverMinute=world.syncedAt
  return world
}
if(shared){
  document.body.classList.add('shared')
  $('switchVilla').lastElementChild.textContent='Mi partida'
  $('switchVilla').title='Mi partida'
  $('switchVilla').setAttribute('aria-label','Mi partida')
  try{canonical=await getWorld()}
  catch(error){
    $('loading').lastElementChild.innerHTML='Villa temporalmente sin conexión. <a href="?villa=comun">Reintentar</a> · <a href="/">Mi partida</a>'
    throw error
  }
}
function syncShared(){
  const now=Date.now(),minute=Math.floor(now/60000)
  const due=Math.floor(minute/period)>Math.floor(serverMinute/period)
  if(due&&!updating&&now>=retryAfter){
    updating=true
    retryAfter=now+30000
    getWorld().then(world=>{
      canonical=world
      offline=false
      if(!paused){w=structuredClone(world);worldRev++;hud();if(panel==='people')renderPeople();else if(panel==='chat'&&w.people[selected].bed)render();showSharedRecap()}
    }).catch(()=>{offline=true;toast('Sin conexión. Reintentando en 30 segundos…')})
      .finally(()=>{updating=false})
  }
  if(due||minute<=canonical.syncedAt||minute-canonical.syncedAt>period)return false
  replay(canonical,now)
  w=structuredClone(canonical)
  return true
}
function restore() {
  if(shared)return {world:structuredClone(canonical),options:{names:true,night:true,cloud:true,pins:true}}
  try {
    // Recuperar el guardado de la misma versión en el dominio anterior.
    const key=localStorage.getItem(storeKey)!==null?storeKey:
      Object.keys(localStorage).find(k=>/^[a-z]+\.villa\.5$/.test(k))
    const data=key&&JSON.parse(localStorage.getItem(key))
    if(data?.world.version===5){updateTown(data.world);return data}
  } catch {}
  return {world:newWorld(5102,madrid()%1440),options:{names:true,night:true,cloud:true,pins:true,away:true}}
}
let {world:w,options,savedAt}=restore()
options.bubbles??=true
options.snow??=true
options.winter??=true
options.sound??=false
document.body.classList.toggle('winter',options.winter)
let detail=0,watched=false,lastCut=0,hiddenAt=0,answer='',question=0,chatBusy=false
let worldRev=0,renderedRev=-1,renderedPanel=null,peopleScope='alive',lastRecap=null,relationMode='all',lastMinuteChime=-1
let pendingVisit
function showSharedRecap(){
  if(pendingVisit===undefined||document.hidden||paused)return
  const since=pendingVisit
  pendingVisit=undefined
  if(panel&&panel!=='recap')return
  const minutes=since==null||since>w.time?720:Math.min(1440,w.time-since)
  if(minutes<15)return
  lastRecap={...buildRecap(w,w.time-minutes,minutes),first:since==null}
  open('recap')
}
function resume(then){
  if(shared){
    let last=null
    try{last=localStorage.getItem(commonVisitKey)}catch{}
    pendingVisit=last!=null&&Number.isSafeInteger(Number(last))?Number(last):null
    if(!paused&&syncShared()&&panel==='people')renderPeople()
    if(!updating)showSharedRecap()
    hud()
    return
  }
  const before={time:w.time,pop:population(w),gold:w.gold,food:w.food,wood:w.wood}
  const n=syncTime(w,Date.now(),!!then&&options.away&&!paused)
  if(n>0){
    worldRev++
    if(n>=15&&panel!=='chat'){lastRecap=buildRecap(w,w.time-n,n,before);open('recap')}
    else toast('La villa avanzó '+n+' min durante tu ausencia.')
  }
  if(panel==='people')renderPeople()
  if(panel==='chat'&&w.people[selected].bed)render()
  hud()
}
if(!shared)forgetPlans(w)
let panel=null,speed=1,paused=savedAt===0,elapsed=0,selected=0,filter='',district=-1,notice,realTime=0
let state=options.cloud?'Conectando…':'Desactivada',nextBrain=0,requesting=false
const pretty=n=>n.toLocaleString('es-ES')
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=id=>'<i data-icon="'+Number(id)+'"></i>'
const face=p=>'<i data-face="'+Number(p.avatar)+'"></i>'
const person=p=>p.name+' '+p.last
const place=p=>barrios[barrio(p.x,p.y)][0]
const button=(act,txt,cls='primary')=>'<button class="'+cls+'" data-action="'+act+'">'+txt+'</button>'
const row=(image,title,desc,action='',amount='')=>{
  const tag=action?'button':'div'
  return '<'+tag+' class="row" '+(action?'data-action="'+action+'"':'')+'>'+image+'<span><b>'+title+'</b><small>'+desc+'</small></span><strong>'+amount+'</strong></'+tag+'>'
}
const meter=(title,num,value=num+' %',color='var(--mint)')=>'<div class="label"><span>'+title+'</span><b>'+value+'</b></div><div class="meter"><div style="width:'+Math.min(100,num)+'%;background:'+color+'"></div></div>'
const toggle=(key,txt,desc)=>'<label class="row"><span>'+txt+'<small>'+desc+'</small></span><input type="checkbox" data-option="'+key+'" '+(options[key]?'checked':'')+'></label>'
function icons(el=document) {
  for(const image of el.querySelectorAll('i[data-icon],i[data-face]')){
    const i=Number(image.dataset.icon??image.dataset.face)
    image.style.backgroundPosition=(i%4)*100/3+'% '+Math.floor(i/4)*100/3+'%'
  }
}
function toast(txt){
  $('toast').hidden=false
  $('toast').textContent=txt
  clearTimeout(notice)
  notice=setTimeout(()=>$('toast').hidden=true,2900)
}
let warned=false
function save() {
  if(shared){
    try{localStorage.setItem(commonVisitKey,String(w.time))}catch{}
    return
  }
  try {localStorage.setItem(storeKey,JSON.stringify({world:w,options,savedAt:paused?0:Date.now()}))}
  catch {if(!warned)toast('No se pudo guardar en este navegador.');warned=true}
}
function events(n) {
  return w.events.slice(0,n).map(e=>{
    const act=e.link||(e.who!=null?'person:'+e.who:e.icon===6?'politics':e.icon===1?'map':'works')
    const time=n>3?'D'+(Math.floor(e.time/1440)+1)+' · ':''
    return button(act,'<time>'+time+clock(e.time)+'</time>'+icon(e.icon)+'<span>'+esc(e.text)+'</span>','entry')
  }).join('')
}
let eventKey
function hud() {
  const east=camera.x>=1586
  $('crew').textContent=w.people.filter(p=>p.trip&&awake(w,p)).length
  $('crossing').lastElementChild.textContent=east?'← Plaza':'La Vega →'
  $('crossing').title=east?'Volver a la plaza':'Ir a La Vega'
  $('degrees').textContent=temperature(w.time)+' °C'
  if(shared&&!paused)$('live').lastElementChild.textContent=offline?'Sin conexión':'En común'
  for(const id of ['food','gold','wood']) $(id).textContent=pretty(w[id])
  $('pop').textContent=population(w)
  if(camera.follow!=null&&!resident(w.people[camera.follow]))stopFollow()
  $('clock').title='Día '+day(w)+' · Hora peninsular española'
  $('clock').textContent=clock(w.time)
  const sky=w.time%1440<360||w.time%1440>=1200?15:1
  if(+$('sky').dataset.icon!==sky) {$('sky').dataset.icon=sky;icons(document.querySelector('.timebar'))}
  const key=w.events[0]?w.events[0].time+'|'+w.events[0].text:''
  if(eventKey!==key) {
    eventKey=key;$('recent').innerHTML=events(3);icons($('recent'))
  }
  $('following').hidden=camera.follow===null&&!watched
  if(watched==='vega'){
    const p=w.people[camera.follow]
    $('following').textContent='Salir de la cámara de La Vega  ×'
    $('caption').textContent=p?p.name+' · '+status(p):'La Vega · A la espera de la próxima visita'
    return
  }
  if(camera.follow!==null)$('following').textContent='Siguiendo a '+person(w.people[camera.follow])+'  ×'
}
function stopFollow(){watched=false;$('caption').hidden=true;camera.follow=null;$('following').hidden=true}
function select(id){
  selected=id
  stopFollow()
  open('person')
}
function open(name) {
  if(name&&watched)stopFollow()
  answer=''
  if(name!=='chat')document.querySelector('.extra button.active')?.classList.remove('active')
  document.querySelectorAll('.extra button').forEach(b=>{
    const activeBtn=b.dataset.action===name
    b.classList.toggle('active',activeBtn)
    b.setAttribute('aria-expanded',String(activeBtn))
  })
  panel=name
  camera.selected=name==='person'?selected:null
  $('drawer').hidden=!name
  document.querySelectorAll('.dock button').forEach(btn=>{
    const activeBtn=btn.dataset.action===name || (name==='person' && btn.dataset.action==='people')
    btn.classList.toggle('active',activeBtn)
    btn.setAttribute('aria-expanded',String(activeBtn))
  })
  if(name) {
    $('content').scrollTop=0
    if(name==='people'){filter='';district=-1;peopleScope='alive'}
    render()
  }
}
function renderPeople(){
  const list=w.people.filter(p=>{
    if(peopleScope==='alive'&&p.dead)return false
    if(peopleScope==='dead'&&!p.dead)return false
    if(peopleScope==='cold'&&(!resident(p)||p.cold<40))return false
    if(peopleScope==='jail'&&!(p.jail>w.time))return false
    return (district<0||barrio(p.x,p.y)===district)&&person(p).toLocaleLowerCase().includes(filter.toLocaleLowerCase())
  })
  $('neighbors').innerHTML=list.map(p=>row(face(p),esc(person(p)),status(p)+' · '+place(p),'person:'+p.id,'›')).join('')||'<p>No se encontraron habitantes.</p>'
  icons($('neighbors'))
}
function citizenView(p) {
  const ties=Object.keys(p.friends).sort((a,b)=>p.friends[b]-p.friends[a]).slice(0,4)
  const ai=p.source,m=mind(w,p)
  const canFollow=!p.bed&&!(p.jail>w.time)
  const canChat=active(w,p)&&!p.bed
  const rank=p.age>=18?rankOf(p):null
  const prof=profileOf(p)
  const favorEntries=p.favors?Object.entries(p.favors):[]
  const grudgeEntries=p.grudges?Object.entries(p.grudges):[]
  return '<div class="face">'+face(p)+'<div><b>'+esc(person(p))+'</b><small>'+(p.age<18?'Infancia':jobs[p.job]+(rank?' · '+rank.name:''))+' · '+p.age+' años'+' · '+traits[p.trait]+'</small><small>'+place(p)+'</small></div></div>'+
    '<p class="note">'+status(p)+(ai?' · '+esc(p.source):'')+'</p>'+
    (p.dead?'<p>Su historia queda en el archivo de la villa.</p>':'<p class="balloon"><b>'+m.label+'</b><br>«'+esc(m.thought)+'»</p>'+
    '<div class="confession"><small>En el confesionario</small>«'+esc(confessionFor(w,p))+'»</div>'+
    '<div class="chips"><span class="chip">'+prof.socialLabel+'</span><span class="chip">Le gusta '+prof.favSpot+'</span><span class="chip">Habla '+prof.voiceStyle+'</span>'+
      (p.drama?.until>w.time?'<span class="chip coral">'+esc(dramaLabels[p.drama.kind]||p.drama.kind)+' → '+esc(w.people[p.drama.target]?.name||'')+'</span>':'')+
      (p.flirt!=null&&p.flirtUntil>w.time&&w.people[p.flirt]?'<span class="chip rose">Tonteo con '+esc(w.people[p.flirt].name)+'</span>':'')+
      (p.sickUntil>w.time?'<span class="chip gold">Resfriado</span>':'')+
      (p.courting!=null&&w.people[p.courting]?'<span class="chip gold">Cortejando a '+esc(w.people[p.courting].name)+'</span>':'')+
      (p.secretRevealed?'<span class="chip">Secreto conocido en la plaza</span>':'')+'</div>'+
    (p.bed?button('home:'+p.address,'Ver vivienda','secondary'):(canFollow||canChat)?choices(...[canFollow?button('follow','Seguir'):'',canChat?button('chat','Conversar','secondary'):''].filter(Boolean)):'')+
    (!shared?'<details><summary>Cambiar de casa (El Súper)</summary>'+form('moveHouse',choose('home','Nueva vivienda',w.homes.map(h=>[h.id,propertyName(h)+' ('+h.occupants.length+'/9)']),p.address),'Mudar a '+esc(p.name))+'</details>':'')+
    (rank?'<div class="chips"><span class="chip gold">'+rank.name+'</span><span class="chip">'+(p.xp||0)+' exp.</span></div>'+(rank.next?meter('Progreso hacia siguiente grado',Math.round(((p.xp||0)/rank.next)*100),(p.xp||0)+' / '+rank.next,'#ffda78'):''):'')+
    '<p>Rutina nocturna · '+clock(bedtime(p))+' – '+clock(wakeTime(p))+'</p>'+
    '<p class="winterNote">❄ '+(p.bed==='asleep'?'En casa':p.layers===2?'Abrigo, gorro y bufanda':'Abrigo y bufanda')+' · '+hearth(w.homes[p.address])+'</p>'+
    meter('Frío acumulado',p.cold,p.cold+' %','#85dfff')+meter('Saciedad',p.full,p.full+' %','#ffca62')+meter('Energía',p.energy)+meter('Ánimo',p.mood,p.mood+' %','#c694fa')+
    '<h3>Estado emocional</h3>'+[['Estrés',m.stress],['Soledad',m.loneliness],['Ambición',m.ambition],['Miedo',m.fear],['Duelo',m.grief],['Celos',m.jealousy]].filter(([,n],i)=>n||i<3).map(([label,n])=>meter(label,n,n+' %',label==='Ambición'?'#86ceff':'#fa987c')).join('')+
    '<h3>Reflexiones</h3>'+(p.reflections?.length?p.reflections.map(r=>'<p class="note">'+esc(r)+'</p>').join(''):'<p>Se formarán al final del día.</p>')+
    (favorEntries.length||grudgeEntries.length||p.known?.length?'<h3>Favores y rencores</h3>'+
      favorEntries.map(([id,f])=>w.people[id]?row(face(w.people[id]),'Debe '+f.amount+' monedas a '+esc(w.people[id].name),esc(f.note),'person:'+id,'›'):'').join('')+
      grudgeEntries.map(([id,reason])=>w.people[id]?row(face(w.people[id]),'Rencor con '+esc(w.people[id].name),esc(reason),'person:'+id,'›'):'').join('')+
      (p.known?.length?'<p><small>Secretos conocidos: '+p.known.length+'</small></p>':''):''))+personal(p)+choices(button('relations','Mapa de relaciones','secondary'),button('people','Ver todos los habitantes','secondary'))+
    '<h3>Preferencia política</h3>'+row(icon(policies[p.party][2]),policies[p.party][0],p.id===w.mayor?'Alcaldía':'Asamblea vecinal','politics')+
    (ties.length?'<h3>Amistades</h3>'+ties.map(id=>row(face(w.people[id]),esc(person(w.people[id])),'Afinidad del '+p.friends[id]+' %','person:'+id)).join(''):'')+
    '<h3>Recuerdos</h3>'+ (p.memories.map(([t,s])=>'<p><b>'+clock(t)+'</b> · '+esc(s)+'</p>').join('')||'<p>Aún no hay recuerdos.</p>')
}
function politics(){
  const counts=tally(w),m=w.people[w.mayor]
  const current=w.policy===4?'Primera votación pendiente':policies[w.policy][0]
  return choices(button('inside:0','Entrar al ayuntamiento'),button('board','Tablón vecinal','secondary'))+button('chronicle','Crónica y gráficas','secondary')+row(face(m),esc(person(m)),w.history.length?'Alcaldía · '+current:'Alcaldesa interina','person:'+m.id,'›')+
    '<h3>Asamblea ciudadana</h3><p>Cada día a las 12:00, los vecinos votan una medida y eligen representante entre sus partidarios. Influye su ánimo, su energía y cuántas amistades tienen.</p>'+
    policies.map(([name,desc],i)=>meter(parties[i]+' · '+name,100*counts[i]/Math.max(1,counts.reduce((a,b)=>a+b)),counts[i]+' votos',['#f6c883','#85d2a9','#9dbdff','#cf9fee'][i])+'<p>'+desc+'</p>').join('')+
    (w.time-w.lastVote>=360?button('vote','Convocar votación ahora'):'<p>La asamblea volverá a abrir dentro de '+(360-w.time+w.lastVote)+' minutos de la ciudad.</p>')+
    '<h3>Impuesto de venta · '+w.taxes+' por compra</h3>'+w.ordinances.slice(0,3).map(o=>'<p>'+esc(w.people[o.mayor].name)+' propuso cobrar '+o.tax+' por venta. '+o.support+' apoyos · '+(o.approved?'Aprobado':'Rechazado')+'</p>').join('')+
    (w.debates?.length?'<h3>Debates entre vecinos</h3>'+w.debates.slice(0,3).map(d=>row(face(w.people[d.from]),esc(w.people[d.from].name)+' convenció a '+esc(w.people[d.to].name),'«'+esc(d.line)+'»','person:'+d.from)).join(''):'')+
    '<h3>Resultados</h3>'+(w.history.map(v=>row(icon(12),policies[v.winner][0],'Día '+(1+Math.floor(v.time/1440))+' · '+esc(person(w.people[v.leader])),'person:'+v.leader,v.counts[v.winner])).join('')||'<p>'+current+'</p>')
}
function project(q){
  const n=q.end?q.type:5
  return row('<i class="project" style="background-position:'+((n%3)*50)+'% '+(n>2?100:0)+'%"></i>',structures[q.type][0],barrios[sites[q.site].district][0]+' · '+(q.end?'Día '+(1+Math.floor(q.end/1440)):'En construcción'),'site:'+q.site,'›')+
    '<p>'+structures[q.type][1]+'</p>'
}
function buildingState(l){
  const n=progress(w,l.id),current=activeSite(w)
  if(n===shifts)return ['Pesca de orilla','Recolección',w.vega.tools===1?'Una herramienta disponible':Number(w.vega.tools)+' herramientas disponibles',
    ['Por sembrar','Necesita riego',w.time>=w.vega.ripe?'Listo para cosechar':'Creciendo · '+(w.vega.ripe-w.time)+' min'][w.vega.crop],
    'Música a partir de las 18:00'][l.id]
  if(current!==l)return 'Solar reservado'
  return stages[stage(w,l.id)]+' · '+Number(n)+' de '+shifts+' turnos'
}
function workStrip(l){
  const n=progress(w,l.id)
  return '<div class="shift">'+[0,8,16,24].map(k=>'<span><b style="width:'+Math.max(0,Math.min(100,(n-k)*12.5))+'%"></b></span>').join('')+'</div>'
}
function valleyLog(id){
  const logs=w.vega.log.filter(e=>id==null||e.id===id)
  return '<h3>Cuaderno de La Vega</h3>'+(logs.slice(0,12).map(e=>row(face(w.people[e.who]),esc(e.text),'Día '+(1+Math.floor(e.time/1440))+' · '+clock(e.time),'person:'+Number(e.who))).join('')||'<p>La próxima tarea terminada quedará anotada aquí.</p>')
}
function crewList(group){
  return group.map(p=>row(face(p),esc(person(p)),status(p),'person:'+p.id,'›')).join('')||'<p>Ahora no hay nadie de turno. Los vecinos salen entre las 07:00 y las 21:00.</p>'
}
const valleyArt='<canvas class="regionArt" width="720" height="282" aria-label="Paisaje de La Vega"></canvas>'
function showValley(){
  go(2106,500,Math.max(innerHeight/925,innerWidth/1640,Math.min(innerWidth/1060,innerHeight/855)))
}
function valleyView(){
  const l=activeSite(w)
  return valleyArt+choices(button('valleyWatch','▶ Observar'),button('valleyMap','Ir a La Vega','secondary'))+
    (l?'<div class="vegaIntro"><h3>'+l.name+'</h3><strong>'+buildingState(l)+'</strong>'+workStrip(l)+
      '<p>La cuadrilla trabaja por turnos. Cada obra lleva varios días.</p>'+button('spot:'+l.id,'Ver la obra','secondary')+'</div>':'<p class="note">Ya están abiertos los cinco lugares.</p>')+
    '<h3>En camino o de turno</h3>'+crewList(w.people.filter(p=>p.trip&&awake(w,p)))+
    '<h3>Lugares</h3>'+places.map(q=>row(icon(q.icon),q.name,buildingState(q),'spot:'+q.id,'›')).join('')+valleyLog()
}
function placeView(l){
  const q=w.vega.lots[l.id-2],building=progress(w,l.id)<shifts
  const waiting=activeSite(w)!==l,visits=Number(w.vega.visits[l.id])
  const unit=l.id===4?(visits===1?'concierto':'conciertos'):(visits===1?'tarea completada':'tareas completadas')
  return valleyArt+'<div class="vegaIntro"><h3>'+l.name+'</h3><strong>'+buildingState(l)+'</strong>'+
    (building?workStrip(l)+'<p>'+(waiting?'Se empezará cuando termine la obra anterior.':!canBuild(w,l.id)?'Faltan materiales o fondos. Se reserva la leña para las viviendas.':
      'Cada fase consume 6 de madera y 12 monedas. Se trabaja de día y pasa al menos una hora entre turnos terminados.')+'</p>':
      '<p>'+visits+' '+unit+'</p>')+
    '<p>'+l.desc+'</p></div>'+choices(button('visitSpot:'+l.id,'Ver en el mapa'),button('vega','Toda La Vega','secondary'))+
    '<h3>Actividad actual</h3>'+crewList(present(w,l.id))+
    (q&&q.work?'<h3>Quién ha construido aquí</h3>'+Object.entries(q.builders).sort((a,b)=>b[1]-a[1]).map(([id,count])=>row(face(w.people[id]),esc(person(w.people[id])),Number(count)+(count===1?' turno':' turnos'),'person:'+Number(id))).join(''):'')+valleyLog(l.id)
}
function works(){
  return choices(button('vega','La Vega · Obras'),button('board','Tablón vecinal','secondary'))+(w.current?project(w.current)+meter('Avance',w.current.work*100/w.current.need,w.current.work+' / '+w.current.need)+button('site:'+w.current.site,'Localizar obra'):'<p>'+(w.projects.length===sites.length?'Los solares del casco antiguo ya están ocupados.':'Los vecinos revisan los recursos para iniciar la siguiente obra cada tres horas.')+'</p>')+
    '<p>La ciudad elige qué construir según los recursos disponibles y la política vigente. En el casco antiguo se completa como máximo un turno cada 45 minutos.</p>'+
    '<h3>Obras terminadas · '+w.projects.length+' de '+sites.length+'</h3>'+w.projects.slice().reverse().map(project).join('')
}
function economy(){
  return (w.visitor?button('visitor','★ '+esc(w.visitor.name)+' está en la plaza'):'')+
  choices(button('stores','Tiendas'),button('houses','Viviendas','secondary'))+button('chronicle','Crónica y gráficas','secondary')+row(icon(2),'Tesoro','Comercio, oficios y obras','',pretty(w.gold))+
  row(icon(3),'Raciones','Cosechas, pesca y panadería','',pretty(w.food))+
  row(icon(4),'Madera','Carpintería y construcción','',pretty(w.wood))+
  '<h3>Bienestar medio</h3>'+['full','energy','mood'].map((k,i)=>meter(['Saciedad','Energía','Ánimo'][i],Math.round(w.people.filter(resident).reduce((s,p)=>s+p[k],0)/Math.max(1,population(w))))).join('')+
  '<h3>Profesiones</h3>'+jobs.map((j,i)=>row(icon([3,3,4,3,9,7,7,5][i]),j,'','',w.people.filter(p=>adult(p)&&p.job===i).length)).join('')
}
let available=false,access='',nextRound=0,spent=null,roundBusy=false
let gemStatus='Consultando disponibilidad…'
const calls=new Set()
const errors={
  input:'Revisa los datos de la petición.',access:'Código privado incorrecto.',
  storage:'No se pudo reservar el gasto. Gemini está en pausa.',
  budget:'Límite de 8 USD alcanzado. Sigue la IA de la villa.',
  quota:'Límite de operaciones alcanzado. Sigue la IA de la villa.',
  setup:'Sin conectar · Faltan credenciales en Vercel. La villa usa su propia IA.',
  provider:'Google no respondió con un resultado válido. Sigue la IA de la villa.',
  wait:'Espera unos segundos antes de la siguiente consulta.'
}
function halt(){
  for(const call of calls)call.abort()
  calls.clear()
}
function disconnect(){
  halt();access='';nextRound=0;forgetPlans(w)
  gemStatus=available?'Acceso privado cerrado.':errors.setup
}
function gemPanel(){
  const controls=!options.cloud?'<p>Activa la IA en la nube para conectar Gemini.</p>':
    !available?'':access?button('disconnect','Desconectar Gemini','secondary'):
    form('unlock',field('code','Código privado de la villa','','password','required minlength="16" maxlength="160" autocomplete="off"')+
    '<p>Acceso privado para adultos. Al conectar, Google recibe fichas ficticias con sus nombres, historias, secretos, recuerdos y tus mensajes. Usa solo datos inventados. El código se conserva en esta pestaña hasta recargar.</p>','Conectar Gemini')
  return '<h3>Gemini 3.5 Flash-Lite</h3><p class="note">'+esc(gemStatus)+'</p>'+
    (spent==null?'':meter('Reserva estimada · 31 días',spent/80000,(spent/1e6).toFixed(3)+' / 8 USD'))+
    '<p>Como máximo una ronda cada 30 minutos con hasta 6 vecinos disponibles. El resumen y la memoria social funcionan sin Gemini. La reserva es una estimación de la aplicación, no el saldo de Google.</p>'+
    '<p>'+(w.geminiRounds||0)+' rondas completadas · '+(w.geminiActions||0)+' decisiones ejecutadas</p>'+controls
}
async function checkSetup(){
  try{
    const r=await fetch('/api/gemini',{cache:'no-store'})
    if(!r.ok)throw Error()
    available=(await r.json()).configured
    gemStatus=available?'Listo para conectar en privado.':errors.setup
  }catch{gemStatus='No se pudo comprobar el acceso a Gemini.'}
  if(panel==='settings')render()
}
async function callGemini(body,code=access){
  const ctrl=new AbortController()
  calls.add(ctrl)
  try{
    const res=await fetch('/api/gemini',{method:'POST',
      headers:{'Content-Type':'application/json','x-villa-code':code},body:JSON.stringify(body),
      signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(26000)])})
    const data=await res.json()
    if(Number.isFinite(data.spent))spent=data.spent
    if(!res.ok){
      if(data.error==='wait'&&body.kind==='round'){
        nextRound=Date.now()+data.remaining+500
        throw Error('Ya se pidió una ronda. La próxima será en '+Math.ceil(data.remaining/1000)+' s.')
      }
      if(['quota','budget','access','setup'].includes(data.error))disconnect()
      throw Error(errors[data.error]||'Gemini no disponible.')
    }
    return data
  }finally{calls.delete(ctrl)}
}
async function unlock(code){
  const encoded=btoa(String.fromCharCode(...new TextEncoder().encode(code.trim())))
  try{
    await callGemini({kind:'check'},encoded)
    if(!options.cloud||document.hidden)return
    access=encoded;nextRound=0;gemStatus='Acceso autorizado. La primera ronda empezará al jugar.'
  }catch(err){gemStatus=errors.access===err.message?err.message:'No se pudo abrir la sesión privada.'}
  if(panel==='settings')render()
}
async function round(){
  if(!access||!options.cloud||roundBusy||Date.now()<nextRound)return
  const world=w,group=sceneBatch(w)
  if(!group.length){nextRound=Date.now()+60000;gemStatus='Esperando a dos vecinos libres · Sin consultas a Gemini';return}
  roundBusy=true;nextRound=Date.now()+interval+500
  gemStatus='Gemini está preparando los planes…'
  try{
    const data=await callGemini({kind:'round',...snapshot(w,group)})
    if(w!==world||!access||document.hidden||paused)return
    accept(w,group,data.groups)
    gemStatus='Gemini conectado · '+group.length+' vecinos a las '+clock(w.time)
    worldRev++
    save()
  }catch(e){
    if(w===world&&e.name!=='AbortError')gemStatus=e.message
  }finally{roundBusy=false;if(panel==='settings')render()}
}
async function talkToResident(message,formEl){
  const box=$('reply'),p=w.people[selected],trimmed=message.trim()
  if(!box||!access||!awake(w,p)||!trimmed||chatBusy)return
  if(paused){box.textContent='Reanuda la partida para hablar con Gemini.';return}
  const seq=++question,input=formEl?.querySelector('input[name=message]'),submitBtn=formEl?.querySelector('button[type=submit]')
  chatBusy=true
  if(submitBtn)submitBtn.disabled=true
  if(input)input.value=''
  box.textContent='Pensando…'
  try{
    const history=(p.conversation||[]).slice(0,3).reverse()
    const {groups}=await callGemini({kind:'chat',...snapshot(w,[p]),message:trimmed,history})
    if(seq!==question||!awake(w,p)||!access||!w.people.includes(p))return
    const reply=groups[0]
    if(!reply?.line)throw Error('Gemini no respondió.')
    answer=reply.line
    p.conversation??=[]
    p.conversation.unshift({message:trimmed,answer})
    p.conversation.length=Math.min(5,p.conversation.length)
    record(w,p,'Me preguntaron «'+trimmed.slice(0,70)+'». Respondí «'+answer.slice(0,130)+'»')
    answer='';worldRev++;save();if(box.isConnected)render()
  }catch(e){
    if(input&&!input.value)input.value=trimmed
    if(seq===question){box.textContent=e.message;gemStatus=e.message}
  }finally{
    chatBusy=false
    if(submitBtn?.isConnected)submitBtn.disabled=false
  }
}


function settings(){
  const speech=toggle('winter','Ambientación de Navidad','Alterna entre nieve navideña y el mapa de verano.')+toggle('snow','Nieve en el mapa','Activa los copos si tu dispositivo permite animaciones.')+toggle('sound','Paisaje sonoro','Sonido ambiental suave generado en el navegador (río, campanas y estufa).')+toggle('bubbles','Voces y pensamientos','Muestra los diálogos y pensamientos en el mapa.')
  if(shared)return '<h3>Villa común · Observación</h3><p>Todos ven la misma historia. La ciudad se guarda a diario y recupera el tiempo transcurrido al abrirla. La pausa solo afecta a tu pantalla.</p><p>La red neuronal de Monteclaro toma decisiones cada diez minutos. Los vecinos siguen sus rutinas con la hora de Madrid.</p>'+button('switchVilla','Volver a mi partida editable')+speech+toggle('pins','Letreros','Señala las tiendas y los lugares de La Vega.')+toggle('names','Nombres','Muestra las etiquetas.')+toggle('night','Luz','Oscurece al anochecer.')
  return gemPanel()+'<h3>Inteligencia de los vecinos</h3>'+toggle('cloud','IA en la nube',state)+
    '<p>Una red neuronal de Monteclaro en Vercel elige actividades y preferencias en grupo cada 30 segundos. Si no responde, los vecinos siguen rutinas.</p>'+
    '<p class="note">'+pretty(w.modelPlans)+' planes recibidos · '+pretty(w.executed)+' acciones iniciadas por IA.</p>'+
    '<p>Voz de Monteclaro genera frases en español con un modelo de trigramas. Ambos modelos funcionan en Vercel sin claves externas.</p>'+
    '<h3>Hora peninsular · Día '+day(w)+'</h3><p>El reloj sigue la hora de Madrid. Los vecinos vuelven a casa desde las 22:30 y se despiertan desde las 06:00. Los botones 1×, 2× y 4× cambian la velocidad al caminar.</p>'+
    toggle('away','Avanzar al regresar','Simula hasta 24 horas de ausencia. El reloj siempre vuelve a la hora de Madrid.')+
    toggle('pins','Letreros del mapa','Señala las tiendas y los lugares de La Vega.')+
    '<h3>Mapa</h3>'+speech+toggle('names','Nombres y acciones','Muestra etiquetas sobre los vecinos.')+toggle('night','Ciclo de luz','Oscurece al anochecer.')+
    '<h3>Partida</h3><p>El progreso se guarda en este navegador. El tiempo en pausa se respeta al salir.</p>'+
    button('switchVilla','Visitar la villa común')+button('save','Guardar ahora','secondary')+
    choices(button('exportSave','Exportar partida','secondary'),button('importSave','Importar partida','secondary'))+
    '<input type="file" id="importFile" accept="application/json" hidden>'+
    button('reset','Reiniciar ciudad','secondary danger')
}
const sections={drama:[5,'Tramas y salseo'],recap:[12,'Lo esencial'],relations:[5,'Relaciones y familia'],board:[12,'Tablón vecinal'],visitor:[8,'Visitante'],chronicle:[10,'Crónica y gráficas'],vega:[8,'La Vega'],spot:[8,'Lugar de La Vega'],winter:[11,'Navidad en Monteclaro'],rooms:[11,'Interiores'],danger:[12,'Confirmar suceso'],create:[0,'Nuevo habitante'],manage:[13,'Editar la villa'],paper:[12,'El diario'],law:[0,'Justicia'],case:[12,'Expediente'],stores:[9,'Tiendas'],shop:[9,'Negocio'],houses:[11,'Viviendas'],home:[11,'Vivienda'],chat:[5,'Conversación'],edit:[13,'Editar vecino'],found:[9,'Nuevo negocio'],map:[8,'Mapa de Monteclaro'],people:[null,'Habitantes'],politics:[6,'Gobierno'],works:[7,'Obras'],economy:[9,'Economía'],person:[null,'Habitante'],events:[10,'Actividad'],settings:[14,'Ajustes'],reset:[11,'Reiniciar ciudad']}
function render() {
  if(!panel)return
  const body=$('content'),scroll=body.scrollTop
  const [id,title]=sections[panel]
  $('heading').innerHTML=(id===null?face(w.people[panel==='person'?selected:1]):icon(id))+title+(panel==='people'?' · '+population(w):'')
  if(panel==='people'){
    body.innerHTML=choices(button('create','+ Añadir habitante'),button('relations','Relaciones','secondary'))+'<input type="search" id="search" placeholder="Buscar por nombre" aria-label="Buscar por nombre">'+
      choices('<select id="scope" aria-label="Estado"><option value="alive">Vivos</option><option value="cold">Con frío</option><option value="jail">En prisión</option><option value="dead">Archivo (fallecidos)</option><option value="all">Todos</option></select>',
        '<select id="district" aria-label="Filtrar por barrio"><option value="-1">Todos los barrios</option>'+barrios.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')+'</select>')+
      '<div id="neighbors"></div>'
    $('search').value=filter
    $('scope').value=peopleScope
    $('district').value=String(district)
    $('search').oninput=e=>{filter=e.target.value;renderPeople()}
    $('scope').onchange=e=>{peopleScope=e.target.value;renderPeople()}
    $('district').onchange=e=>{district=+e.target.value;renderPeople()}
    renderPeople()
  } else if(panel==='map'){
    body.innerHTML='<button class="overview" aria-label="Ir a un punto del mapa"><canvas width="526" height="199"></canvas></button>'+button('overview','Ver la ciudad completa','secondary')+'<p>Arrastra el mapa para moverte. Usa la rueda o dos dedos para acercarte.</p>'+
    barrios.map(([name,x,y,desc],i)=>row(icon([3,0,9,11,4][i]),name,desc,'district:'+i,'›')).join('')
    miniature(body.querySelector('.overview canvas'),false,options.winter,w)
    body.querySelector('.overview').onclick=e=>{
      const r=e.currentTarget.getBoundingClientRect()
      go((e.clientX-r.left)/r.width*mapWidth,(e.clientY-r.top)/r.height*mapHeight)
      open(null)
    }
  } else if(panel==='person')body.innerHTML=citizenView(w.people[selected])
  else if(panel==='events') body.innerHTML=events(100)
  else if(panel==='politics') body.innerHTML=politics()
  else if(panel==='vega')body.innerHTML=valleyView()
  else if(panel==='spot')body.innerHTML=placeView(places[detail])
  else if(panel==='works') body.innerHTML=works()
  else if(panel==='economy') body.innerHTML=economy()
  else if(panel==='settings')body.innerHTML=settings()
  else if(panel==='reset')body.innerHTML='<p>Se borrará el progreso de esta ciudad en este navegador. No se puede deshacer.</p>'+button('confirm','Crear una ciudad nueva')+button('settings','Cancelar','secondary')
  else body.innerHTML=extension(panel)
  if(shared){
    body.querySelectorAll('form,[name=security]').forEach(el=>(el.closest('label')||el).remove())
    body.querySelectorAll('[data-action]').forEach(el=>{
      if(blocked.has(el.dataset.action.split(':')[0]))el.remove()
    })
    if(panel!=='settings'&&panel!=='recap')body.insertAdjacentHTML('afterbegin','<div class="readMode">Villa común · Solo lectura '+button('switchVilla','Mi partida ›','')+'</div>')
  }
  if(panel==='relations')drawRelations(body.querySelector('.graphCanvas'),w,selected,relationMode,id=>select(id))
  if(panel==='chronicle')drawCharts(body.querySelector('.chartCanvas'),w.chronicle)
  if(panel==='spot'||panel==='vega')regionPreview(body.querySelector('.regionArt'),w,options.winter,panel==='spot'?places[detail]:null)
  if(panel==='winter')miniature(body.querySelector('.winterScene canvas'),true,options.winter)
  icons($('drawer'))
  body.scrollTop=scroll
  renderedRev=worldRev
  renderedPanel=panel
}
function changeSpeed(n){
  const wasPaused=paused
  paused=!n
  sound.setEnabled(options.sound&&!paused&&!document.hidden)
  if(paused)halt()
  if(wasPaused&&!paused){if(shared){w=structuredClone(canonical);syncShared()}else syncTime(w,Date.now(),false);worldRev++;hud()}
  if(n&&speed!==n)toast('Velocidad al caminar · '+n+'× · Hora de Madrid')
  if(n)speed=n
  document.querySelectorAll('[data-speed]').forEach(b=>{
    const selected=+b.dataset.speed===n
    b.classList.toggle('selected',selected)
    b.setAttribute('aria-pressed',String(selected))
  })
  $('pause').title=paused?'Reanudar (espacio)':'Pausar (espacio)'
  $('pause').setAttribute('aria-label',paused?'Reanudar':'Pausar')
  $('pause').setAttribute('aria-pressed',String(paused))
  $('pause').classList.toggle('play',paused)
  $('live').classList.toggle('paused',paused)
  $('live').lastElementChild.textContent=paused?'En pausa':'En vivo'
}
const blocked=new Set('stoke soup save reset confirm vote edit create manage found rob murder simulate danger clue accuse rain gift crisis toggleShop deposit fire disconnect importSave prioritize trade sparkRumor confessionNight provokeRivalry moveHouse dramaLevel'.split(' '))
function action(value){
  const [act,param]=value.split(':'),id=Number(param)
  if(shared&&blocked.has(act))return
  if(act==='recap')lastRecap=null
  if(act==='switchVilla'){save();location.href=shared?'/':'/?villa=comun';return}
  if(act==='inside'){visit(w,id,icons,options.winter);return}
  if(act==='leaveRoom'){$('room').close();return}
  if($('room').open)$('room').close()
  if(handle(act,id,param)){worldRev++;hud();return}
  if(act==='pause')changeSpeed(paused?speed:0)
  else if(act==='plus')zoom(1.3)
  else if(act==='minus')zoom(1/1.3)
  else if(act==='center'){stopFollow();go();open(null)}
  else if(act==='unfollow')stopFollow()
  else if(act==='close')open(null)
  else if(act==='overview'){stopFollow();go(mapWidth/2,mapHeight/2,.01);open(null)}
  else if(act==='east'||act==='valleyMap'){
    const back=act==='east'&&camera.x>=1586
    stopFollow();open(null)
    if(back)go()
    else showValley()
  }
  else if(act==='spot'&&places[id]){detail=id;open('spot')}
  else if(act==='visitSpot'&&places[id]){stopFollow();go(places[id].x,places[id].y-75,1.35);open(null)}
  else if(act==='valleyWatch'){open(null);watched='vega';cut(performance.now())}
  else if(act==='district'){stopFollow();if(id===4)showValley();else go(barrios[id][1],barrios[id][2]);open(null);toast(barrios[id][0])}
  else if(act==='person')select(id)
  else if(act==='site'){stopFollow();go(plots[id][0],plots[id][1]-50,1.8);open(null)}
  else if(act==='follow'){camera.follow=selected;camera.z=Math.max(1.45,camera.z);open(null)}
  else if(act==='toggleLog'){
    const feed=document.querySelector('.feed'),mobile=matchMedia('(max-width:780px),(max-height:600px)').matches
    const hide=mobile?!feed.classList.toggle('expanded'):feed.classList.toggle('small')
    const b=feed.querySelector('[data-action=toggleLog]')
    b.title=hide?'Mostrar actividad':'Contraer actividad';b.setAttribute('aria-label',b.title)
  } else if(act==='vote'){
    vote(w);worldRev++;save();render();toast(w.policy===4?'Sin votantes disponibles':'Medida aprobada · '+policies[w.policy][0])
  } else if(act==='save'){save();if(!warned)toast('Ciudad guardada')}
  else if(act==='exportSave'){
    const blob=new Blob([JSON.stringify({world:w,options,savedAt:Date.now()})],{type:'application/json'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='monteclaro-dia-'+day(w)+'.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    toast('Partida exportada')
  } else if(act==='importSave'){
    $('importFile')?.click()
  } else if(act==='confirm'){
    disconnect();stopFollow();w=newWorld(Date.now()>>>0,madrid()%1440);syncTime(w);worldRev++;go();open(null);changeSpeed(1);save();nextBrain=0;toast('Comienza una nueva historia')
  }else if(act in sections) open(panel===act?null:act)
  hud()
}
document.addEventListener('click',e=>{
  if(options.sound&&!paused&&!document.hidden)sound.setEnabled(true)
  const btn=e.target.closest('button')
  if(btn?.dataset.action) action(btn.dataset.action)
  if(btn?.dataset.speed) changeSpeed(+btn.dataset.speed)
})
document.addEventListener('change',e=>{
  const k=e.target.dataset.option
  if(k){
    options[k]=e.target.checked
    if(k==='winter')document.body.classList.toggle('winter',options.winter)
    if(k==='sound')sound.setEnabled(options.sound&&!paused&&!document.hidden)
    if(k==='cloud'){
      nextBrain=0
      state=options.cloud?'Conectando…':'Desactivada'
      if(!options.cloud)disconnect()
      if(!options.cloud)w.people.forEach(p=>{p.plan=null;p.idea=''})
    }
    worldRev++;save();render()
  }
})
addEventListener('keydown',e=>{
  if($('room').open||e.target.matches('input,select,textarea'))return
  if(e.key==='Escape'){open(null);stopFollow()}
  if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();action('pause')}
  if(e.key==='+'||e.key==='=')zoom(1.3)
  if(e.key==='-')zoom(1/1.3)
  if(e.key.startsWith('Arrow')&&!$('drawer').contains(e.target)){
    e.preventDefault()
    stopFollow()
    const offset=75/camera.z
    pan(e.key==='ArrowRight'?offset:e.key==='ArrowLeft'?-offset:0,e.key==='ArrowDown'?offset:e.key==='ArrowUp'?-offset:0)
  }
})
controls(select,open,stopFollow,action)
function payload(group){
  return {...cloudInput(w,group),context:group.map(p=>[+(p.coins<10),+w.cases.some(c=>c.status==='Abierto'&&[c.witness,c.victim,...c.suspects].includes(p.id)),+(p.partner!=null),p.goal])}
}
async function requestAI(msg){
  const res=await fetch('/api/consejo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(msg),signal:AbortSignal.timeout(10000)})
  if(!res.ok)throw Error('IA no disponible')
  return res.json()
}
async function brain(){
  if(!options.cloud||requesting||Date.now()<nextBrain)return
  nextBrain=Date.now()+30000
  const world=w,group=w.people.filter(p=>awake(w,p))
  if(!group.length){
    state='En descanso · Sin vecinos disponibles'
    if(panel==='settings'&&!$('unlock'))render()
    return
  }
  requesting=true
  try{
    const data=await requestAI(payload(group))
    if(world!==w||!options.cloud)return
    applyCloud(w,data.planes,group.map(p=>p.id),data.model)
    group.forEach((p,i)=>{if(awake(w,p)&&!(p.agenda?.until>w.time)&&!(p.drama?.until>w.time))p.idea=data.lines[i]})
    worldRev++
    state='Conectada · '+group.length+' vecinos · Voz activa'
  }catch{state='Sin conexión · Rutinas de respaldo'}
  finally{requesting=false}
  if(panel==='settings'&&!document.querySelector('#unlock:focus-within')&&!document.querySelector('#unlock input')?.value)render()
}
let lastFrame=0,lastPaint=0,lastInfo=0
function frame(t) {
  requestAnimationFrame(frame)
  const delta=Math.min(120,t-lastFrame)
  lastFrame=t
  if(document.hidden)return
  if(!paused) {
    const advanced=shared?syncShared():syncTime(w)
    if(advanced){
      worldRev++
      const m=((w.time%1440)+1440)%1440
      if((m===420||m===720)&&lastMinuteChime!==w.time){
        lastMinuteChime=w.time
        sound.chime(m===420?'dawn':'noon')
      }
      if(!shared)save()
      hud()
      if(panel==='chat'&&w.people[selected].bed)render()
      if(panel==='people')renderPeople()
    }
    elapsed+=delta*speed*3.5/1000
    realTime+=delta*speed
    while(elapsed>=1){walk(w);elapsed--}
    if(!shared){brain();round()}
    if(watched&&t-lastCut>(watched==='vega'?26000:9000))cut(t)
  }
  if(t-lastPaint>1000/45) {draw(w,elapsed,options,realTime);lastPaint=t}
  if(t-lastInfo>900) {
    hud()
    sound.update(camera,w,$('room').open,options.winter)
    if(panel&&['drama','board','visitor','chronicle','spot','vega','winter','politics','works','person','economy','events','law','case','paper','stores'].includes(panel)&&(worldRev!==renderedRev||panel!==renderedPanel)&&!$('content').matches(':focus-within, :active')&&!$('content').querySelector('details[open]'))render()
    if($('room').open)refreshRoom(w,icons,false,options.winter)
    lastInfo=t
  }
}
if(!shared)checkSetup();icons();if(paused)changeSpeed(0);resume(savedAt)
addEventListener('pagehide',()=>{sound.setEnabled(false);halt();save()})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){sound.setEnabled(false);halt();hiddenAt=paused?0:Date.now();save()}
  else {sound.setEnabled(options.sound&&!paused);resume(hiddenAt);hiddenAt=0;save()}
})
ready.then(()=>{
  draw(w,0,options,0)
  $('loading').hidden=true
  requestAnimationFrame(frame)
}).catch(error=>{
  console.error('Error al iniciar el mapa',error)
  $('loading').lastElementChild.textContent='No se pudo cargar el mapa. Vuelve a abrir la página.'
})

function choices(...items){return '<div class="choices">'+items.join('')+'</div>'}
function status(p){return p.dead?'Falleció el día '+(1+Math.floor(p.dead/1440)):p.jail>w.time?'En prisión':p.bed?now(p):p.age<18?'En familia':now(p)}
function field(name,title,value='',type='text',extra=''){
  return '<label>'+title+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>'
}
function choose(name,title,values,index=0){
  return '<label>'+title+'<select name="'+name+'">'+values.map((entry,i)=>{
    const [key,txt]=Array.isArray(entry)?entry:[i,entry]
    return '<option value="'+key+'" '+(index===key?'selected':'')+'>'+esc(txt)+'</option>'
  }).join('')+'</select></label>'
}
function num(name,title,x,max=100,min=0){return field(name,title,x,'number','required min="'+min+'" max="'+max+'"')}
function form(id,content,submit){
  return '<form id="'+id+'">'+content+'<button type="submit" class="primary">'+submit+'</button></form>'
}
function editor(p){
  const area=p?barrio(w.homes[p.address]?.x||p.x):1
  const portraits=Array.from({length:16},(_,i)=>'<label><input type="radio" name="avatar" aria-label="Aspecto '+(i+1)+'" value="'+i+'" '+(i===(p?.avatar??0)?'checked':'')+'>'+face({avatar:i})+'</label>').join('')
  return form('resident',choices(field('name','Nombre',p?.name,'text','required maxlength="18"'),field('last','Apellidos',p?.last,'text','maxlength="20"'))+
    '<div class="portraits">'+portraits+'</div>'+
    choices(choose('area','Barrio',barrios.slice(0,4).map(b=>b[0]),area),choose('job','Oficio',jobs,p?.job),num('age','Edad',p?.age??25,Math.max(90,p?.age??0),p&&p.age<18?0:18),num('coins','Monedas',p?.coins??85,9999),
      choose('trait','Carácter',traits,p?.trait),choose('party','Partido',parties,p?.party),num('honesty','Honestidad',p?.honesty??75),num('temper','Agresividad',p?.temper??30))+
    choose('goal','Objetivo',goals,p?.goal)+field('story','Historia',p?.story,'text','maxlength="170"')+field('secret','Secreto',p?.secret,'text','maxlength="90"'),p?'Guardar cambios':'Añadir a Monteclaro')
}
function relative(id,role){
  const p=w.people[id]
  return p?row(face(p),esc(person(p)),role+(p.dead?' · Falleció':''),'person:'+id,'›'):''
}
function personal(p){
  return '<h3>Vida personal</h3>'+row(icon(2),pretty(p.coins)+' monedas',p.arrears?'Debe '+p.arrears+' de alquiler':'Sin deudas')+
    (p.story?'<p>'+esc(p.story)+'</p>':'')+(p.secret?'<details><summary>Secreto</summary><p>'+esc(p.secret)+'</p></details>':'')+
    '<p>Objetivo · '+goals[p.goal]+'<br>Honestidad '+p.honesty+' · Agresividad '+p.temper+'</p>'+
    (p.dead?'':choices(button('edit','Editar perfil','secondary'),button('home:'+p.address,'Ver casa','secondary')))+
    w.shops.filter(s=>s.owner===p.id||s.staff.includes(p.id)).map(s=>row(icon(9),esc(s.name),s.owner===p.id?'Propiedad':'Empleo','shop:'+s.id,'›')).join('')+
    relative(p.partner,p.marriedAt?'Matrimonio':'Pareja')+p.parents.map(i=>relative(i,'Progenitor')).join('')+p.children.map(i=>relative(i,'Descendiente')).join('')+
    (p.book.length?'<h3>Biografía</h3>'+p.book.slice(0,5).map(([time,text])=>'<p>Día '+(1+Math.floor(time/1440))+' · '+esc(text)+'</p>').join(''):'')
}
function propertyName(h){return barrios[barrio(h.x)][0]+' · Casa '+(h.id+1)}
function shopView(s){
  if(!s)return button('stores','Todas las tiendas')
  const owner=w.people[s.owner]
  const available=w.people.filter(p=>active(w,p)&&p.id!==s.owner&&!w.shops.some(t=>t.staff.includes(p.id)||t.owner===p.id))
  return '<div class="face">'+icon(s.goods?7:9)+'<div><b>'+esc(s.name)+'</b><small>'+s.product+' · '+(isOpen(w,s)?'Abierto':'Cerrado')+' · 06:00–22:00</small></div></div>'+
    button('inside:'+(1+s.id),'Ver interior')+row(icon(2),s.cash+' en caja',s.sales+' ventas · '+s.stock+' unidades en tienda')+
    (s.price<=w.taxes?'<p class="danger">Con el impuesto actual ('+w.taxes+' monedas), cada venta deja margen cero en caja.</p>':'')+
    choices(button('locateShop:'+s.id,'Ver en mapa'),button('toggleShop',s.opened?'Cerrar tienda':'Abrir tienda','secondary'))+
    form('price',num('price','Precio por unidad',s.price,25,1),'Actualizar precio')+
    relative(s.owner,'Propietario · '+(owner?.coins??0)+' monedas')+
    button('deposit','Aportar 20 monedas del dueño','secondary')+
    '<h3>Empleo · Hasta 6 monedas por turno</h3>'+s.staff.map(id=>row(face(w.people[id]),esc(person(w.people[id])),shared?'En plantilla':'Finalizar contrato',shared?'person:'+id:'fire:'+id,shared?'›':'×')).join('')+
    (available.length&&s.staff.length<3?form('hire',choose('hire','Seleccionar empleado',available.map(p=>[p.id,person(p)])),'Contratar'):'')+
    '<p>Se reservan 12 monedas de la caja antes de pagar salarios. El dueño repone existencias a las 06:00 pagando una moneda por unidad. Cada venta aporta hasta '+w.taxes+' al tesoro.</p>'+button('stores','Todas las tiendas','secondary')
}
function caseView(c){
  if(!c)return button('law','Volver a Justicia')
  return '<h3>Caso '+c.id+' · '+c.kind+'</h3><p>Día '+(1+Math.floor(c.time/1440))+' · '+clock(c.time)+' · '+esc(c.area)+' · '+c.status+'</p>'+
    relative(c.victim,'Víctima')+relative(c.witness,'Testigo')+button('locateCase:'+c.id,'Ir al lugar','secondary')+
    (c.status!=='Abierto'?relative(c.culprit,'Responsable'):'')+
    '<h3>Investigación · '+c.clues.length+'/3</h3>'+
    ['Interrogar al testigo','Contrastar coartadas','Examinar el lugar'].map((txt,i)=>c.clues.includes(i)?'<p class="note">'+esc(c.facts[i])+'</p>':c.status==='Abierto'?button('clue:'+i,txt,'secondary'):'').join('')+
    (c.status==='Abierto'?'<h3>Tribunal</h3><p>Reúne dos pistas para acusar o deja que la guardia investigue.</p>'+c.suspects.map(id=>{
      const p=w.people[id]
      return row(face(p),esc(person(p)),id===c.cleared?'Absuelto':c.clues.length>=2?'Presentar acusación':'Sospechoso',c.clues.length>=2&&id!==c.cleared?'accuse:'+id:'person:'+id,'›')
    }).join(''):'')+button('law','Volver a Justicia','secondary')
}
function discussions(p){
  return w.talks.filter(t=>!p||[t.a,t.b].includes(p.id)).slice(0,8).map(t=>{
    const tone=t.tone||'warm',cls='balloon tone-'+tone
    const tag=(t.tag||toneIcons[tone])?'<span class="dramaTag">'+esc((toneIcons[tone]?toneIcons[tone]+' ':'')+(t.tag||''))+'</span>':''
    const pa=w.people[t.a],pb=w.people[t.b]
    if(!pa||!pb)return ''
    return '<p class="'+cls+'"><b>'+clock(t.time)+' · '+esc(pa.name)+tag+'</b> '+esc(t.subject)+'</p>'+
      '<p class="'+cls+'"><b>'+esc(pb.name)+'</b> '+esc(t.answer)+'</p>'+
      (t.reply?'<p class="'+cls+'"><b>'+esc(pa.name)+'</b> '+esc(t.reply)+'</p>':'')+
      (t.closing?'<p class="'+cls+'"><b>'+esc(pb.name)+'</b> '+esc(t.closing)+'</p>':'')
  }).join('')
}
function festivalCard(){
  const f=festival(w),wx=weather(w,options.winter)
  return '<div class="taskCard'+(f.active?' priority':'')+'"><b>'+esc(f.dayName)+' · '+esc(f.name)+'</b><small>'+(f.active?'En curso ahora':'Calendario semanal')+' · '+esc(wx.label)+'</small><p>'+esc(f.desc)+'</p></div>'
}
function winterPanel(){
  const homes=households(w),warm=homes.filter(heated).length
  const cold=w.people.filter(p=>resident(p)&&p.cold>=40)
  const guests=diners(w).length
  const wx=weather(w,options.winter)
  return festivalCard()+'<div class="winterScene"><canvas width="710" height="232"></canvas><small>❄ '+esc(wx.label)+' · '+(storm(w.time)?'Helada intensa':'Invierno en la villa')+'</small><strong>'+temperature(w.time)+' °C</strong><span>Plaza Mayor · '+clock(w.time)+'</span></div>'+
    '<div class="forecast">'+forecast(w.time).map(({time,degrees},i)=>'<div>'+(i?clock(time):'Ahora')+'<b>'+degrees+'°</b></div>').join('')+'</div>'+
    '<p>Previsión simulada para las próximas 12 horas. Los vecinos se abrigan y acortan sus paseos. Al llegar al 65 % de frío buscan refugio en su siguiente decisión.</p>'+
    '<h3>Estufas encendidas · '+warm+' de '+homes.length+'</h3>'+
    '<p>Quedan '+w.wood+' unidades de madera. La villa revisa la leña cada hora. A las 17:00 los vecinos refuerzan las reservas. Una carga calienta una casa durante 6 horas.</p>'+
    (shared?'':button('stoke','Repartir leña extra · Hasta 24 h','secondary'))+
    '<h3>Olla de Navidad</h3>'+
    (w.winter.supper===day(w)-1?'<p class="note">Ya se ha servido la sopa de hoy.</p>':'<p>A las 20:30, si sobran provisiones, habrá sopa para los vecinos despiertos. Cada plato reduce el frío hasta 40 puntos.</p>'+
     (!shared&&guests?button('soup','Servir ahora · '+guests+' raciones'):''))+
    (cold.length?'<h3>Vecinos con frío</h3>'+cold.map(p=>row(face(p),esc(person(p)),status(p),'person:'+p.id,p.cold+' %')).join(''):'<p class="note">Nadie tiene frío intenso ahora.</p>')+
    '<h3>Visitar los hogares</h3>'+homes.map(h=>row(icon(11),propertyName(h),hearth(h),'inside:'+(1+w.shops.length+h.id),'›')).join('')+
    toggle('snow','Nieve en el mapa','Mostrar copos en movimiento.')
}
function recapPanel(){
  const r=lastRecap||buildRecap(w,w.time-720,720)
  const duration=(r.minutes>=60?Math.floor(r.minutes/60)+' h ':'')+(r.minutes%60?r.minutes%60+' min':'')
  const periodLabel=lastRecap&&!r.first?'A tu vuelta · '+duration:'Últimas 12 horas'
  const cards=r.highlights.map(e=>{
    const days=Math.floor(w.time/1440)-Math.floor(e.time/1440)
    const stamp=(days===1?'Ayer · ':days>1?'Día '+(day(w)-days)+' · ':'')+clock(e.time)
    const art=e.cast.slice(0,2).map(id=>face(w.people[id])).join('')||icon(e.icon)
    const tone=['Conflicto','Celos','Ruptura','Justicia','Corrupción'].includes(e.label)?'hot':
      ['Nueva pareja','Boda','Nacimiento','Reconciliación','Inauguración'].includes(e.label)?'good':''
    return button(e.link,'<span class="portraits">'+art+'</span><span class="lead">'+
      '<span class="byline"><span>'+esc(e.label)+'</span><time>'+stamp+'</time></span>'+
      '<b>'+esc(e.title)+'</b>'+(e.text?'<small>'+esc(e.text)+'</small>':'')+'</span><span aria-hidden="true">›</span>','story '+tone)
  }).join('')
  return '<div class="digest"><div class="digestHead"><span>'+(shared?'Villa común':'Mi partida')+'</span>'+periodLabel+'</div>'+
    (cards||'<div class="quiet">'+icon(11)+'<b>Monteclaro está en calma</b><small>No ha habido grandes cambios en este tiempo.</small></div>')+
    choices(w.people.some(p=>awake(w,p))?button('watchDrama','▶ Seguir las tramas'):button('drama','Ver las tramas'),button('paper','Diario completo','secondary'))+'</div>'
}
function relationsPanel(){
  const couples=[],strong=[],tensions=[],flirts=[]
  for(const p of w.people){
    if(p.partner!=null&&p.partner>p.id&&w.people[p.partner])couples.push([p,w.people[p.partner]])
    if(!p.dead&&p.rival!=null&&w.people[p.rival]&&!w.people[p.rival].dead)tensions.push([p,w.people[p.rival],'Celos activos'])
    if(!p.dead)for(const [gid,reason] of Object.entries(p.grudges||{})){
      const g=w.people[Number(gid)]
      if(g&&!g.dead)tensions.push([p,g,reason])
    }
    if(!p.dead&&p.flirt!=null&&p.flirtUntil>w.time&&p.flirt>p.id&&w.people[p.flirt]&&!w.people[p.flirt].dead)flirts.push([p,w.people[p.flirt]])
    if(!p.dead)for(const [idStr,val] of Object.entries(p.friends||{})){
      const id=Number(idStr)
      if(id>p.id&&val>=45&&w.people[id]&&!w.people[id].dead)strong.push([p,w.people[id],val])
    }
  }
  strong.sort((a,b)=>b[2]-a[2])
  const modeBtn=(m,lbl)=>button('relMode:'+m,lbl,relationMode===m?'primary':'secondary')
  return button('drama','🔥 Tramas y salseo')+
    '<div class="choices">'+modeBtn('all','Todas')+modeBtn('family','Familia')+modeBtn('social','Amistades')+'</div>'+
    '<canvas class="graphCanvas" width="360" height="300" aria-label="Mapa de relaciones de Monteclaro"></canvas>'+
    '<div class="legend"><span><b class="dot" style="background:#ffda78"></b>Pareja</span><span><b class="dot" style="background:#7cc9ff"></b>Familia</span><span><b class="dot" style="background:#89e1ae"></b>Amistad</span><span><b class="dot" style="background:#ff6b6b"></b>Rencor/Rival</span><span><b class="dot" style="background:#ff85c0"></b>Coqueteo</span></div>'+
    '<p>Pulsa un círculo en el mapa para abrir la ficha del habitante.</p>'+
    '<h3>Parejas y familias · '+couples.length+'</h3>'+(couples.map(([a,b])=>row(face(a),esc(a.name+' y '+b.name),a.marriedAt?'Matrimonio':'Pareja','person:'+a.id,'›')).join('')||'<p>Aún no hay parejas formadas.</p>')+
    (flirts.length?'<h3>Tonteos activos</h3>'+flirts.map(([a,b])=>row(face(a),esc(a.name+' ♥ '+b.name),'Química reciente','person:'+a.id,'›')).join(''):'')+
    '<h3>Amistades fuertes</h3>'+(strong.slice(0,6).map(([a,b,v])=>row(face(a),esc(a.name+' y '+b.name),'Afinidad del '+v+' %','person:'+a.id,'›')).join('')||'<p>Las amistades se irán fortaleciendo con las charlas.</p>')+
    (tensions.length?'<h3>Tensiones y rencores</h3>'+tensions.slice(0,8).map(([a,b,why])=>row(face(a),esc(a.name+' ↔ '+b.name),esc(why),'person:'+a.id,'›')).join(''):'')
}
function boardPanel(){
  initVida(w)
  const b=w.board
  return festivalCard()+'<p>Prioriza un encargo diario para orientar sin microgestionar a los vecinos que estén libres. Cada encargo cumplido aporta +5 de ánimo a los vecinos despiertos.</p>'+
    '<p class="note">Encargos completados acumulados: <b>'+(b.completed||0)+'</b></p>'+
    b.tasks.map(t=>{
      const pct=Math.round(t.progress*100/Math.max(1,t.target)),isPri=b.priority===t.id
      return '<div class="taskCard'+(isPri?' priority':'')+'"><b>'+(t.done?'✓ ':'')+esc(t.title)+'</b>'+
        '<small>'+(t.done?'Completado':isPri?'Priorizado por ti':'En marcha')+'</small>'+
        meter('Progreso',pct,t.progress+' / '+t.target,t.done?'var(--mint)':isPri?'#ffda78':'#86ceff')+
        (t.done||shared?'':button('prioritize:'+t.id,isPri?'Quitar prioridad':'Priorizar este encargo',isPri?'secondary':'primary'))+'</div>'
    }).join('')+button('chronicle','Ver crónica y gráficas','secondary')
}
function visitorPanel(){
  const v=w.visitor
  if(!v)return '<p>Ahora mismo no hay visitantes en la Plaza Mayor. Cada dos días (y todos los sábados) llega un viajero por el puente a las 09:30.</p>'+button('paper','Volver al diario','secondary')
  const left=Math.max(0,2-(v.trades||0))
  return '<div class="face">'+face(v)+'<div><b>'+esc(v.name)+'</b><small>'+esc(v.role)+'</small><small>En la plaza hasta las '+clock(v.until)+'</small></div></div>'+
    (v.note?'<p class="note">'+esc(v.note)+'</p>':'<p>Ha cruzado el puente para visitar Monteclaro y saludar a los vecinos.</p>')+
    button('locateVisitor','Localizar en el mapa','secondary')+
    (v.kind==='merchant'?'<h3>Trueques disponibles · '+left+'/2</h3>'+
      (left?choices(button('trade:wood','25 rac. → 15 madera'),button('trade:gold','25 rac. → 30 oro','secondary'),button('trade:buyWood','30 oro → 18 madera','secondary')):'<p>Ya has realizado los dos trueques de esta visita.</p>'):'')+
    button('paper','Volver al diario','secondary')
}
function chroniclePanel(){
  initVida(w)
  const rows=(w.chronicle||[]).slice().reverse()
  return '<canvas class="chartCanvas" width="360" height="270" aria-label="Gráficas históricas de Monteclaro"></canvas>'+
    button('exportPostcard','Descargar postal (TXT)','secondary')+
    '<h3>Registro diario · '+rows.length+' días</h3>'+
    (rows.slice(0,12).map(r=>row(icon(12),'Día '+r.day+' · '+r.pop+' vecinos','Oro '+pretty(r.gold)+' · Rac. '+pretty(r.food)+' · Mad. '+pretty(r.wood)+' · Mín '+r.minTemp+'°')).join('')||'<p>Sin registros aún.</p>')
}
function dramaPanel(){
  initDrama(w)
  const plots=activePlots(w)
  const gossip=(w.drama?.gossip||[]).slice(0,5)
  const groups=factionsOf(w)
  const levels=[['calm','Tranquilo'],['normal','Gran Hermano'],['chaos','Explosivo']]
  return choices(button('watchDrama','▶ Seguir el salseo'),button('relations','Mapa de vínculos','secondary'))+
    (!shared?choose('dramaIntensity','Intensidad del drama',levels,w.drama.intensity||'normal'):'')+
    (!shared?'<h3>Modo «El Súper»</h3>'+choices(button('sparkRumor','Soltar secreto','secondary'),button('confessionNight','Noche de confesiones','secondary'),button('provokeRivalry','Encender un pique','secondary')):'')+
    '<h3>Tramas activas · '+plots.length+'</h3>'+
    (plots.map(pl=>'<div class="plotCard"><b>'+esc(pl.title)+'</b><p>'+esc(pl.summary)+'</p>'+
      meter('Tensión',pl.heat,pl.heat+' %',pl.heat>=70?'#ff6b6b':'#ffca62')+
      '<div class="chips">'+pl.cast.map(id=>w.people[id]?button('person:'+id,esc(w.people[id].name),'chip'):'').join('')+'</div>'+
      button('locatePlot:'+pl.id,'Ir con la cámara','secondary')+'</div>').join('')||'<p class="note">Ahora hay calma tensa en el pueblo. Pronto saltará una chispa (o usa «El Súper»).</p>')+
    (gossip.length?'<h3>Chismes circulando</h3>'+gossip.map(g=>row(icon(12),esc(g.text),g.knownBy.length+' vecinos lo saben · '+(g.toldToAffected?'Ya llegó al afectado':'En secreto'),g.about!=null?'person:'+g.about:'events','›')).join(''):'')+
    (groups.length?'<h3>Bandos del pueblo</h3>'+groups.map(gr=>row(icon(6),esc(gr.name),gr.members.length+' vecinos · Líder: '+esc(w.people[gr.leader]?.name||'—')+(gr.rivalGroup?' · Frente a '+gr.rivalGroup:''),gr.leader!=null?'person:'+gr.leader:'politics','›')).join(''):'')+
    '<h3>Últimas escenas</h3>'+(discussions()||'<p>Aún no hay escenas recientes.</p>')
}
function extension(type){
  if(type==='drama')return dramaPanel()
  if(type==='recap')return recapPanel()
  if(type==='relations')return relationsPanel()
  if(type==='board')return boardPanel()
  if(type==='visitor')return visitorPanel()
  if(type==='chronicle')return chroniclePanel()
  if(type==='winter')return winterPanel()
  const p=w.people[selected]
  if(type==='rooms')return '<p>Entra en un edificio y toca los objetos para explorar. Elige a un vecino para conocer su historia.</p>'+rooms(w).map((r,i)=>row(icon(r.home?11:r.shop?9:6),esc(r.title),esc(r.note),'inside:'+i,'›')).join('')
  if(type==='create'||type==='edit')return editor(type==='edit'?p:null)
  if(type==='chat'&&!active(w,p))return relative(p.id,status(p))+'<p>No puede conversar en este momento.</p>'+button('person:'+p.id,'Volver a su ficha','secondary')
  if(type==='chat'&&p.bed)return relative(p.id,status(p))+'<p>Vuelve a las '+clock(wakeTime(p))+' para conversar.</p>'
  if(type==='chat')return relative(p.id,status(p))+
    (active(w,p)&&access?form('direct',field('message','Hablar con '+esc(p.name)+' · Gemini','','text','required maxlength="280" placeholder="¿Qué planes tienes hoy?" autocomplete="off"'),'Enviar')+
    (p.conversation||[]).slice(0,3).map(t=>'<p class="balloon"><b>Tú</b> '+esc(t.message)+'</p><p class="balloon"><b>'+esc(p.name)+'</b> '+esc(t.answer)+'</p>').join(''):
    active(w,p)&&!shared?button('settings','Gemini · Acceso privado','secondary'):'')+
    '<p id="reply" class="balloon" aria-live="polite">'+esc(answer||p.idea||'¿De qué hablamos?')+'</p>'+
    (options.cloud?'<p>Pregúntale por…</p>'+choices(...['Trabajo','Comida','Descanso','Amigos','Obras','Paseos','Dinero','La guardia','Familia','Política'].map((t,i)=>button('ask:'+i,t,'secondary'))):'<p>Activa la IA en Ajustes para conversar.</p>')+
    '<h3>Últimas conversaciones</h3>'+(discussions(p)||'<p>Aún no ha hablado con otros vecinos.</p>')
  if(type==='stores')return button('found','+ Abrir negocio')+w.shops.map(s=>row(icon(s.goods?7:9),esc(s.name),(isOpen(w,s)?'Abierto':'Cerrado')+' · '+s.stock+' unidades · '+s.sales+' ventas','shop:'+s.id,s.price+' 🪙')).join('')+button('houses','Ver viviendas','secondary')
  if(type==='shop')return shopView(w.shops[detail])
  if(type==='found'){
    const owners=w.people.filter(p=>active(w,p)&&p.coins>=45&&!w.shops.some(s=>s.owner===p.id))
    const lots=w.homes.filter(h=>!w.shops.some(s=>Math.hypot(s.x-h.x,s.y-h.y)<70))
    return !owners.length||!lots.length?'<p>Se necesita un local libre y un vecino sin negocio con 45 monedas.</p>':form('business',
    field('name','Nombre de la tienda','','text','required maxlength="30"')+choose('owner','Propietario',owners.map(p=>[p.id,person(p)+' · '+p.coins+' monedas']))+
    choose('lot','Local en planta baja',lots.map(h=>[h.id,propertyName(h)]))+choose('product','Mercancía',products)+num('price','Precio de venta',4,25,1)+'<p>El propietario aporta 45 monedas a la caja. Se retiran 24 unidades de la reserva de la villa.</p>','Inaugurar')
  }
  if(type==='houses')return w.homes.map(h=>row(icon(11),propertyName(h),h.occupants.length+(h.occupants.length===1?' residente · ':' residentes · ')+hearth(h),'home:'+h.id,'›')).join('')
  if(type==='home'){
    const h=w.homes[detail]
    if(!h)return button('houses','Ver viviendas')
    return button('inside:'+(1+w.shops.length+h.id),'Entrar en la casa')+'<h3>'+propertyName(h)+'</h3><p class="winterNote">❄ '+hearth(h)+'</p>'+relative(h.owner,'Propiedad')+button('locateHome:'+h.id,'Ver en el mapa','secondary')+
      form('rent',num('rent','Alquiler diario por adulto',h.rent,20),'Fijar alquiler')+
      '<h3>Residentes</h3>'+h.occupants.map(id=>relative(id,status(w.people[id]))).join('')+button('houses','Todas las viviendas','secondary')
  }
  if(type==='law')return choose('security','Nivel de delincuencia',modes,w.security)+'<p>La guardia investiga cada tres horas. En modo pacífico no se generan delitos nuevos.</p>'+
    (w.security?button('rob','Simular un robo','secondary')+button('murder','Simular un asesinato…','secondary danger'):'')+
    '<h3>Expedientes</h3>'+(w.cases.map(c=>row(icon(12),'N.º '+c.id+' · '+c.kind,esc(c.area)+' · '+c.status,'case:'+c.id,c.clues.length+'/3')).join('')||'<p>La villa está tranquila.</p>')+
    '<h3>Prisión</h3>'+(w.people.filter(q=>q.jail>w.time).map(q=>relative(q.id,'Sale el día '+(1+Math.floor(q.jail/1440))+' a las '+clock(q.jail))).join('')||'<p>Sin reclusos.</p>')
  if(type==='danger')return '<p>Un vecino adulto de esta partida morirá permanentemente. La guardia abrirá un caso y sus bienes pasarán a sus herederos.</p>'+button('simulate','Confirmar suceso')+button('law','Cancelar','secondary')
  if(type==='case')return caseView(w.cases.find(c=>c.id===detail))
  if(type==='paper')return button('recap','Ver lo esencial','secondary')+(w.visitor?button('visitor','★ '+esc(w.visitor.name)+' está en la plaza'):'')+
    button('drama','🔥 Tramas y salseo')+
    festivalCard()+choices(button('board','Tablón vecinal','secondary'),button('relations','Relaciones','secondary'),button('chronicle','Crónica y gráficas','secondary'))+
    button('vega','La Vega · Crónica y cámara','secondary')+'<div class="gazette"><h3>La Voz de Monteclaro</h3><time>Día '+day(w)+' · '+population(w)+' vecinos · '+w.shops.length+' negocios</time>'+
    w.news.slice(0,8).map(e=>button(e.link||(e.who!=null?'person:'+e.who:'events'),'<time>Día '+(1+Math.floor(e.time/1440))+' · '+clock(e.time)+'</time>'+esc(e.text),'')).join('')+
    '</div>'+button('watch','▶ Modo espectador')+button('events','Toda la actividad','secondary')+'<h3>Voces de la plaza</h3>'+discussions()
  if(type==='manage')return '<p>La villa comienza con 12 habitantes. Crece con los nacimientos y los vecinos que añadas, hasta 60 personas.</p>'+
    choices(button('create','+ Vecino'),button('found','+ Negocio'),button('houses','Viviendas','secondary'),button('works','Construcción','secondary'),button('law','Justicia','secondary'),button('politics','Asamblea','secondary'))+
    '<h3>El Súper · Convivencia y salseo</h3>'+choices(button('drama','🔥 Tramas y salseo'),button('sparkRumor','Soltar secreto','secondary'),button('confessionNight','Noche de confesiones','secondary'),button('provokeRivalry','Encender un pique','secondary'))+
    '<h3>Sucesos locales</h3>'+button('rain',w.drought>w.time?'Terminar sequía':'Provocar sequía durante un día','secondary')+button('gift','Añadir 100 raciones','secondary')+button('crisis','Reducir el tesoro un 20 %','secondary danger')+
    '<h3>Observación</h3>'+button('watch','▶ Modo espectador')+button('settings','Ajustes de IA y partida','secondary')
}
const products=['Pan','Fruta','Pescado','Sopa','Té','Herramientas']

function clean(s,max){return String(s||'').replace(/[<>&"{}\\]/g,'').trim().slice(0,max)}
document.addEventListener('submit',e=>{
  e.preventDefault()
  if(shared)return
  const f=e.target,d=Object.fromEntries(new FormData(f))
  if(f.id==='unlock'){unlock(d.code);f.reset();return}
  if(f.id==='direct'){talkToResident(d.message,f);return}
  for(const key of Object.keys(d))if(!['name','last','story','secret'].includes(key))d[key]=Number(d[key])
  if('name' in d&&!clean(d.name,30))return toast('Escribe un nombre válido.')
  if(f.id==='resident'){
    if(panel==='edit'){
      const p=w.people[selected]
      const h=w.homes.find(h=>barrio(h.x)===d.area&&h.occupants.length<9)
      if(!h&&barrio(w.homes[p.address].x)!==d.area)return toast('Ese barrio está lleno.')
      if(h&&barrio(w.homes[p.address].x)!==d.area)moveIn(w,p,h.id)
      const limits={avatar:[0,15],job:[0,7],trait:[0,3],age:[p.age<18?0:18,Math.max(90,p.age)],coins:[0,9999],goal:[0,4],honesty:[0,100],temper:[0,100],party:[0,3]}
      for(const [k,[min,max]] of Object.entries(limits)){
        if(Number.isInteger(d[k])&&d[k]>=min&&d[k]<=max)p[k]=d[k]
      }
      p.name=clean(d.name,18)||p.name
      p.last=clean(d.last,20)||p.last
      p.story=clean(d.story,170)
      p.secret=clean(d.secret,90)
      select(p.id)
    }else{
      if(!w.homes.some(h=>barrio(h.x)===d.area&&h.occupants.length<9))return toast('El barrio está lleno. Prueba en otro.')
      const p=createCitizen(w,d)
      if(!p)return toast('No quedan plazas en esta villa.')
      go(p.x,p.y,1.35);select(p.id)
      toast('Ya vive aquí '+person(p))
    }
    nextBrain=0
  }else if(f.id==='business'){
    const owner=w.people[d.owner],h=w.homes[d.lot],key=d.product===5?'wood':'food'
    if(!owner||!h||!Number.isInteger(d.price)||d.price<1||d.price>25||owner.coins<45||!active(w,owner)||w[key]<24)return toast('Fondos o reservas insuficientes.')
    owner.coins-=45;w[key]-=24
    const s=establish(w,clean(d.name,30),products[d.product],h.x-20,h.y+35,owner.id,d.price)
    news(w,9,owner.name+' abre '+s.name+'.',owner.id,'shop:'+s.id)
    detail=s.id;open('shop')
  }else if(f.id==='price'){
    const s=w.shops[detail]
    if(!s||!Number.isInteger(d.price)||d.price<1||d.price>25)return toast('Precio inválido (1–25).')
    s.price=d.price;toast('Precio actualizado');render()
  }else if(f.id==='hire'){
    const s=w.shops[detail],cand=w.people[d.hire]
    if(!s||!cand||s.staff.length>=3||d.hire===s.owner||s.staff.includes(d.hire)||!active(w,cand))return toast('No se puede contratar a este vecino.')
    s.staff.push(d.hire)
    render()
  }else if(f.id==='moveHouse'){
    const res=relocateResident(w,selected,d.home)
    toast(res.msg);render()
  }else if(f.id==='rent'){
    const h=w.homes[detail]
    if(!h||!Number.isInteger(d.rent)||d.rent<0||d.rent>20)return toast('Alquiler inválido (0–20).')
    if(d.rent>h.rent){
      notePlayerAction(w,'rent','subieron el alquiler')
      for(const id of h.occupants){
        const r=w.people[id]
        if(r&&id!==h.owner&&!r.dead&&r.age>=18)r.mood=Math.max(0,r.mood-8)
      }
    }
    h.rent=d.rent;toast('Alquiler actualizado');render()
  }
  worldRev++;save();hud()
})
document.addEventListener('change',e=>{
  if(!shared&&e.target.name==='security'){w.security=Number(e.target.value);worldRev++;save();render()}
  if(!shared&&e.target.name==='dramaIntensity'){initDrama(w);const val=['calm','normal','chaos'].includes(e.target.value)?e.target.value:'normal';w.drama.intensity=val;toast('Intensidad: '+({calm:'Tranquilo',normal:'Gran Hermano',chaos:'Explosivo'})[val]);worldRev++;save();render()}
  if(!shared&&e.target.id==='importFile'){
    const file=e.target.files?.[0]
    if(!file)return
    file.text().then(raw=>{
      const data=JSON.parse(raw)
      const incoming=data?.world
      if(incoming?.version!==5||!Array.isArray(incoming.people)||!incoming.people.length||incoming.people.length>300||
         !Array.isArray(incoming.homes)||!incoming.homes.length||!Array.isArray(incoming.shops)||!Number.isFinite(incoming.time))throw Error('Formato inválido')
      updateTown(incoming);prepare(incoming);initVida(incoming);initRealismo(incoming);initDrama(incoming);forgetPlans(incoming);disconnect();stopFollow()
      w=incoming
      if(data.options&&typeof data.options==='object'){
        for(const k of ['names','night','cloud','pins','away','bubbles','snow','winter','sound']){
          if(typeof data.options[k]==='boolean')options[k]=data.options[k]
        }
        document.body.classList.toggle('winter',options.winter)
        sound.setEnabled(options.sound&&!paused&&!document.hidden)
      }
      worldRev++;save();nextBrain=0;render();hud()
      toast('Partida importada')
    }).catch(()=>toast('Archivo de partida no válido.'))
    e.target.value=''
  }
})
async function ask(id){
  const p=w.people[selected],box=$('reply')
  if(!box||!options.cloud||p.bed)return
  const seq=++question
  box.textContent='Pensando…'
  try{
    const msg=await requestAI({...payload([p]),topic:id})
    if(!box.isConnected||question!==seq||p.bed)return
    if(p.dead){box.textContent='Ha fallecido.';return}
    const friend=Object.keys(p.friends).sort((a,b)=>p.friends[b]-p.friends[a])[0]
    const job=w.shops.find(s=>s.owner===p.id||s.staff.includes(p.id))
    answer=msg.line
    if(id===0&&job)answer+=' '+(job.owner===p.id?'Mi negocio es ':'Trabajo en ')+job.name+'.'
    if(id===1&&p.full<30)answer+=' Tengo mucha hambre.'
    if(id===2)answer+=' Vivo en '+barrios[barrio(w.homes[p.address].x)][0]+'.'
    if(id===3&&friend!=null)answer+=' Me llevo bien con '+person(w.people[friend])+'.'
    if(id===4&&w.current)answer+=' Estamos construyendo en '+barrios[sites[w.current.site].district][0]+'.'
    if(id===8&&p.partner!=null)answer+=' Mi pareja es '+person(w.people[p.partner])+'.'
    if(id===8&&p.children.length)answer+=' Tengo '+(p.children.length===1?'un hijo.':p.children.length+' hijos.')
    if(id===6)answer+=' Tengo '+p.coins+' monedas.'
    if(id===9)answer+=' Apoyo a '+parties[p.party]+'.'
    if(id===7&&p.rumor)answer+=' Dicen que '+p.rumor+'.'
    box.textContent=answer
    if(!shared)record(w,p,'«'+answer+'»')
    save()
  }catch{if(question===seq)box.textContent='La IA no ha respondido. Vuelve a intentarlo.'}
}
function handle(act,id,param){
  const s=w.shops[detail],c=w.cases.find(c=>c.id===detail)
  if(['case','shop','home'].includes(act)){detail=id;open(act)}
  else if(act==='relMode'){relationMode=['all','family','social'].includes(param)?param:'all';render();return true}
  else if(act==='prioritize'){
    const next=w.board?.priority===param?null:param
    prioritizeTask(w,next)
    toast(next?'Encargo priorizado en el tablón':'Prioridad retirada')
    render()
  }
  else if(act==='trade'){
    const res=tradeVisitor(w,param)
    toast(res.msg)
    if(res.ok)sound.chime('task')
    render()
  }
  else if(act==='locateVisitor'){
    if(!w.visitor)return true
    go(w.visitor.x,w.visitor.y,1.6);open(null);toast(w.visitor.name)
    return true
  }
  else if(act==='exportPostcard'){
    const f=festival(w)
    const lines=[
      'MONTECLARO · POSTAL DEL DÍA '+day(w),
      'Hora de Madrid: '+clock(w.time)+' · Temperatura: '+temperature(w.time)+' °C',
      'Población: '+population(w)+' · Oro: '+w.gold+' · Raciones: '+w.food+' · Madera: '+w.wood,
      'Calendario: '+f.dayName+' — '+f.name,
      w.visitor?'Visitante: '+w.visitor.name+' ('+w.visitor.role+')':'Visitante: ninguno',
      '',
      'ÚLTIMAS NOTICIAS:',
      ...w.news.slice(0,8).map(e=>'- D'+(1+Math.floor(e.time/1440))+' '+clock(e.time)+' · '+e.text)
    ]
    const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='monteclaro-postal-dia-'+day(w)+'.txt'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    toast('Postal descargada')
    return true
  }
  else if(act==='disconnect'){disconnect();render()}
  else if(act==='ask'){ask(id);return true}
  else if(act==='watch'){open(null);watched=true;cut(performance.now())}
  else if(act==='watchDrama'){open(null);watched='drama';cut(performance.now())}
  else if(act==='locatePlot'){
    const pl=(w.drama?.plots||[]).find(x=>x.id===id)
    const p=pl?.cast.map(cid=>w.people[cid]).find(q=>q&&awake(w,q))
    if(!p){toast('Los implicados están descansando.');return true}
    camera.follow=p.id;camera.z=Math.max(1.5,camera.z);open(null);toast(pl.title)
    return true
  }
  else if(act==='sparkRumor'||act==='confessionNight'||act==='provokeRivalry'){
    const res=act==='sparkRumor'?sparkRumor(w):act==='confessionNight'?hostConfessionNight(w):provokeRivalry(w)
    toast(res.msg)
    if(res.ok&&res.focusId!=null){const fp=w.people[res.focusId];if(fp&&!fp.bed){camera.follow=fp.id;camera.z=Math.max(1.45,camera.z)}}
    render()
  }
  else if(act==='locateShop'||act==='locateCase'||act==='locateHome'){
    const dest=act==='locateShop'?s:act==='locateCase'?c:w.homes[id]
    if(!dest)return true
    go(dest.x,dest.y,1.6);open(null);toast(dest.name??dest.area??propertyName(dest))
  }
  else if(act==='stoke'){
    const used=stock(w,4)
    if(used){notePlayerAction(w,'wood','repartieron leña extra por las casas');news(w,4,'Repartimos '+used+' cargas extra de leña entre las casas.',null,'winter')}
    toast(used?'Se repartieron '+used+' cargas de leña.':w.wood?'Las casas ya tienen suficiente leña.':'No queda madera disponible.')
    render()
  }
  else if(act==='soup'){
    const ok=soup(w,news)
    if(ok)notePlayerAction(w,'soup','sirvieron sopa caliente en la plaza')
    toast(ok?'¡La sopa está servida!':'No hay raciones suficientes para todos.')
    render()
  }
  else if(act==='toggleShop'){if(!s)return true;s.opened=!s.opened;render()}
  else if(act==='deposit'){
    if(!s)return true
    const owner=w.people[s.owner]
    if(owner?.coins>=20){s.cash+=20;owner.coins-=20;render()}
    else toast('El dueño no dispone de 20 monedas.')
  }
  else if(act==='fire'){
    if(!s)return true
    if(s.staff.includes(id)&&w.people[id])addGrudge(w.people[id],s.owner,'Me despidieron de la tienda.',12)
    s.staff=s.staff.filter(i=>i!==id);render()
  }
  else if(act==='murder')open('danger')
  else if(act==='rob'||act==='simulate'){
    const crime=incident(w,act==='rob'?'Robo':'Asesinato')
    if(!crime){toast('Se necesitan seis adultos despiertos y libres y el modo realista o caótico.');open('law')}
    else {detail=crime.id;open('case')}
  }
  else if(act==='clue'){if(!c)return true;investigate(w,c,id);render()}
  else if(act==='accuse'){if(!c)return true;judge(w,c,id);render();toast(c.status==='Abierto'?'Absuelto · El caso sigue abierto':'Caso cerrado')}
  else if(['rain','gift','crisis'].includes(act)){
    let msg
    if(act==='rain'){w.drought=w.drought>w.time?0:w.time+1440;msg=w.drought?'Comienza la sequía. Las cosechas disminuyen.':'Vuelve la lluvia.';if(w.drought)notePlayerAction(w,'crisis','llegaron tiempos difíciles de repente')}
    if(act==='gift'){w.food+=100;msg='Llegan 100 raciones a la villa.';notePlayerAction(w,'gift','llegaron 100 raciones inesperadas')}
    if(act==='crisis'){w.gold=Math.floor(w.gold*.8);msg='Crisis fiscal. El tesoro pierde un 20 %.';notePlayerAction(w,'crisis','llegaron tiempos difíciles de repente')}
    news(w,act==='gift'?3:2,msg,null,'economy');toast(msg);render()
  }
  else return false
  save();return true
}
function cut(t){
  if(watched==='drama'){
    lastCut=t
    const ids=dramaTargets(w)
    const list=ids.length?ids.map(id=>w.people[id]).filter(q=>q&&awake(w,q)):w.people.filter(q=>awake(w,q))
    const p=list[(list.findIndex(q=>q.id===camera.follow)+1)%list.length]
    if(!p){stopFollow();return}
    camera.follow=p.id;camera.z=1.52
    const talk=w.talks.find(tk=>tk.a===p.id||tk.b===p.id)
    const pl=activePlots(w).find(x=>x.cast.includes(p.id))
    $('caption').hidden=false
    $('caption').textContent=p.drama?.until>w.time?p.name+' · '+mind(w,p).thought:pl?'🔥 '+pl.title:talk?p.name+': «'+talk.subject+'»':person(p)+' · '+status(p)
    hud();return
  }
  if(watched==='vega'){
    lastCut=t
    const crew=w.people.filter(q=>q.trip&&awake(w,q))
    const p=crew[(crew.findIndex(q=>q.id===camera.follow)+1)%crew.length]
    if(p){camera.follow=p.id;camera.z=1.36}
    else showValley()
    $('caption').hidden=false
    hud();return
  }
  const e=w.events.find(e=>e.who!=null&&e.who!==camera.follow&&awake(w,w.people[e.who]))
  const p=e?w.people[e.who]:w.people.find(q=>q.id!==camera.follow&&awake(w,q))
  if(!p){stopFollow();return}
  lastCut=t;camera.follow=p.id;camera.z=1.48
  $('caption').hidden=false
  $('caption').textContent=e?clock(e.time)+' · '+e.text:person(p)+' · '+status(p)
  hud()
}
