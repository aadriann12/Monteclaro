import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld} from '../public/mundo.js'
import {addGossip,assignMission,confessionFor,dramaticDialogue,resolveDramaEncounter,upsertPlot} from '../public/drama.js'
import {acceptsPeace,cooling,memoryOf,nextConflict} from '../public/convivencia.js'
import {chat} from '../public/sociedad.js'

function scene(){
  const w=newWorld(5102,600)
  for(const p of w.people){
    Object.assign(p,{x:1000,y:500,friends:{},honesty:75,temper:70,trait:1})
    delete p.partner
    delete p.drama
  }
  const [a,b,t]=w.people
  a.x=b.x=t.x=150
  return {w,a,b,t}
}
function confront(w,a,b,betrayal=false){
  assert.ok(assignMission(w,a,{kind:'confront',target:b.id,reason:betrayal?'un coqueteo':'el alquiler',betrayal}))
  return resolveDramaEncounter(w,a,b)
}
test('El testigo que toma partido cambia vínculos y lo recuerda en el confesionario',()=>{
  const {w,a,b,t}=scene()
  t.friends[a.id]=85;t.friends[b.id]=14
  const absent=w.people[4]
  absent.friends[b.id]=100
  confront(w,a,b)
  const r=memoryOf(w,b.id,a.id)
  assert.equal(r.ally,t.id)
  assert.equal(r.backs,a.id)
  assert.equal(t.friends[b.id],5)
  assert.equal(a.friends[t.id],8)
  assert.match(confessionFor(w,t),new RegExp(a.name))
  assert.ok(!w.drama.gossip[0].knownBy.includes(absent.id))
  assert.ok(!nextConflict(w,[a,b]))
})
test('Una amistad común acelera la tregua, elimina los dos rencores y frena el rumor',()=>{
  const {w,a,b,t}=scene()
  t.friends[a.id]=t.friends[b.id]=70;b.temper=80
  assert.ok(!acceptsPeace(w,a,b))
  confront(w,a,b)
  assert.equal(memoryOf(w,a.id,b.id).mediator,t.id)
  assert.ok(acceptsPeace(w,a,b))
  w.time+=101
  const next=nextConflict(w,[a,b])
  assert.equal(next.kind,'reconcile')
  assert.ok(assignMission(w,a,{kind:next.kind,target:b.id,mediator:t.id}))
  assert.equal(dramaticDialogue(w,a,b).tag,'Mediación')
  assert.equal(resolveDramaEncounter(w,a,b).tone,'reconcile')
  assert.equal(a.grudges[b.id],undefined)
  assert.equal(b.grudges[a.id],undefined)
  assert.equal(w.drama.gossip[0].toldToAffected,true)
  assert.ok(cooling(w,a.id,b.id))
  assert.ok(w.drama.stories[0].ending)
})
test('Una disculpa rechazada no borra el conflicto ni provoca otra visita inmediata',()=>{
  const {w,a,b}=scene()
  b.temper=100
  confront(w,a,b)
  w.time+=211
  assignMission(w,a,{kind:'reconcile',target:b.id})
  assert.equal(dramaticDialogue(w,a,b).tone,'tension')
  resolveDramaEncounter(w,a,b)
  assert.ok(a.grudges[b.id]&&b.grudges[a.id])
  assert.equal(memoryOf(w,a.id,b.id).event,'rejected')
  assert.equal(nextConflict(w,[a,b]),undefined)
})
test('El rumor necesita una fuente, se escucha una sola vez y puede generar dudas',()=>{
  const {w,a,b,t}=scene()
  const g=addGossip(w,{kind:'rumor',about:t.id,text:'Dicen que oculta leña',knower:a.id})
  const m={kind:'gossip',target:b.id,gossipId:g.id}
  assert.equal(assignMission(w,t,m),false)
  assert.ok(assignMission(w,a,m))
  assert.equal(dramaticDialogue(w,a,b).tag,'Dudas')
  assert.equal(resolveDramaEncounter(w,a,b).deltaQ,-8)
  assert.equal(b.friends[t.id],undefined)
  assert.equal(assignMission(w,a,m),false)
  assert.notEqual(dramaticDialogue(w,a,b).tone,'gossip')
  assert.equal(g.knownBy.filter(id=>id===b.id).length,1)
})
test('Un rival no rompe la pareja por un impago ni una discusión ofrece consuelo',()=>{
  const {w,a,b,t}=scene()
  a.partner=b.id;b.partner=a.id;a.rival=t.id
  a.supportUntil=0
  b.grudges={[a.id]:'Alquiler pendiente'}
  chat(w,a,b)
  assert.equal(a.supportUntil,0)
  confront(w,a,b)
  assert.equal(a.partner,b.id)
  assert.equal(b.partner,a.id)
})
test('Las parejas con confianza pueden superar un primer coqueteo',()=>{
  const {w,a,b}=scene()
  a.partner=b.id;b.partner=a.id
  a.friends[b.id]=b.friends[a.id]=95
  confront(w,a,b,true)
  assert.equal(a.partner,b.id)
  assert.ok(a.grudges[b.id])
})
test('Dos conflictos con un protagonista común mantienen repartos separados',()=>{
  const {w,a,b,t}=scene()
  for(const q of [b,t])upsertPlot(w,{kind:'clash',title:'Roces',summary:'Vecinos',cast:[a.id,q.id]})
  assert.equal(w.drama.plots.length,2)
  assert.deepEqual(w.drama.plots.map(p=>p.cast.length),[2,2])
})

test('El tono sugerido por Gemini propone una tregua real y respeta el tiempo de calma',()=>{
  const {w,a,b}=scene()
  b.temper=20
  a.grudges={[b.id]:'Alquiler pendiente'}
  const result=resolveDramaEncounter(w,a,b,false,'reconcile')
  assert.equal(result.tone,'reconcile')
  assert.equal(a.grudges[b.id],undefined)
  resolveDramaEncounter(w,a,b,false,'tension')
  assert.equal(memoryOf(w,a.id,b.id).event,'peace')
  assert.equal(a.grudges[b.id],undefined)
})
