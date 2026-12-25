import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick,syncTime} from '../public/mundo.js'
import {chat} from '../public/sociedad.js'
import {mind} from '../public/mente.js'
import {snapshot} from '../public/planes.js'
import {advanceVilla,found} from '../lib/villa.js'
import {madrid} from '../public/reloj.js'
import {speak} from '../lib/voz.js'
import {unpack} from '../lib/gemini.js'
import {
  initDrama,dramaticDialogue,resolveDramaEncounter,dramaGoal,dramaTick,
  confessionFor,factionsOf,activePlots,sparkRumor,hostConfessionNight,
  provokeRivalry,relocateResident
} from '../public/drama.js'

test('Diálogos de 3-4 réplicas con rotación anti-repetición',()=>{
  const w=newWorld(5102,600)
  const [a,b]=w.people
  delete a.grudges;delete b.grudges;delete a.rival;delete b.rival
  const seen=new Set()
  for(let i=0;i<6;i++){
    const d=dramaticDialogue(w,a,b,{a:mind(w,a),b:mind(w,b)})
    assert.ok(d.subject&&d.answer&&d.reply)
    seen.add(d.subject)
  }
  assert.ok(seen.size>=5)
  assert.ok(w.drama.recent.length>=5)
  assert.ok(a.recentLines.length>=5)
})

test('Careo baja afinidad de forma asimétrica y genera chisme en testigos; comida neutra da +10/+10',()=>{
  const w=newWorld(5102,600)
  const [a,b,c]=w.people
  delete a.bed;delete b.bed;delete c.bed
  a.friends[b.id]=40;b.friends[a.id]=40
  const mealRes=resolveDramaEncounter(w,a,b,true)
  assert.equal(mealRes.deltaP,10)
  assert.equal(mealRes.deltaQ,10)

  // Careo en público con testigo cerca
  c.x=a.x+20;c.y=a.y
  a.drama={kind:'confront',target:b.id,reason:'una deuda pendiente',until:w.time+60}
  const confRes=resolveDramaEncounter(w,a,b,false)
  assert.ok(confRes.deltaP<0&&confRes.deltaQ<0)
  assert.notEqual(confRes.deltaP,confRes.deltaQ)
  assert.ok(a.grudges?.[b.id])
  assert.ok(w.drama.gossip.length>0)
  assert.ok(activePlots(w).length>0)
  assert.equal(a.drama,undefined)
})

test('Coqueteo con testigo dispara chisme, triángulo amoroso y ruptura con causa',()=>{
  const w=newWorld(5102,600)
  const [a,partner,lover,witness]=w.people
  for(const p of [a,partner,lover,witness]){delete p.bed;p.route=[]}
  a.partner=partner.id;partner.partner=a.id
  a.address=partner.address
  // Testigo cerca pero pareja lejos
  witness.x=a.x+20;witness.y=a.y
  partner.x=a.x+500;partner.y=a.y
  a.drama={kind:'flirt',target:lover.id,until:w.time+60}
  resolveDramaEncounter(w,a,lover,false)
  assert.equal(a.flirt,lover.id)
  assert.ok(w.drama.gossip.some(g=>g.kind==='affair'))
  assert.ok(activePlots(w).some(pl=>pl.kind==='triangle'))
  assert.equal(witness.drama?.kind,'gossip')
  assert.equal(witness.drama?.target,partner.id)

  // Testigo avisa a la pareja -> pareja recibe misión de careo
  resolveDramaEncounter(w,witness,partner,false)
  assert.equal(partner.drama?.kind,'confront')
  assert.equal(partner.drama?.target,a.id)
  assert.equal(partner.drama?.betrayal,true)

  // Careo final -> ruptura con causa
  resolveDramaEncounter(w,partner,a,false)
  assert.equal(a.partner,undefined)
  assert.equal(partner.partner,undefined)
  assert.ok(partner.grudges?.[a.id])
  assert.ok(w.drama.plots.some(pl=>pl.kind==='breakup'))
})

test('Fricción de convivencia por impagos o casa fría genera trama y realign conserva tiempos',()=>{
  const w=newWorld(5102,494) // 08:14
  const h=w.homes.find(home=>home.occupants.length>=2)
  assert.ok(h)
  const [u,v]=h.occupants.map(id=>w.people[id])
  h.owner=u.id
  v.arrears=5
  delete u.bed;delete v.bed
  w.time=495
  dramaTick(w)
  assert.ok(u.grudges?.[v.id])
  assert.ok(activePlots(w).some(pl=>pl.kind==='house'))

  const goal=dramaGoal(w,u)
  assert.ok(goal&&goal.action===3)
  const deltaLeft=u.drama.until-w.time
  const plotAge=w.time-w.drama.plots[0].started
  w.syncedAt=Math.floor(Date.parse('2026-12-25T08:15:00Z')/60000)
  syncTime(w,Date.parse('2026-12-25T10:15:00Z'),false)
  assert.equal(u.drama.until-w.time,deltaLeft)
  assert.equal(w.time-w.drama.plots[0].started,plotAge)
})

test('Confesionario, bandos y acciones de El Súper funcionan y registran tramas',()=>{
  const w=newWorld(5102,600)
  const [a,b]=w.people
  delete a.bed;delete b.bed
  a.grudges={[b.id]:'Me dejó en ridículo.'}
  assert.ok(confessionFor(w,a).includes(b.name))
  assert.ok(factionsOf(w).length>=1)

  assert.equal(sparkRumor(w).ok,true)
  assert.equal(hostConfessionNight(w).ok,true)
  assert.equal(provokeRivalry(w).ok,true)
  const otherHome=w.homes.find(h=>h.id!==a.address&&h.occupants.length<9)
  assert.equal(relocateResident(w,a.id,otherHome.id).ok,true)
  assert.equal(a.address,otherHome.id)
})

test('lib/voz genera variedad válida, snapshot respeta límites y unpack soporta followup/tone opcionales',()=>{
  let s=1234
  const rng=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296
  const out=new Set()
  for(let i=0;i<20;i++){
    const line=speak(3,1,rng)
    assert.match(line,/^[^<>]+\.$/)
    out.add(line)
  }
  assert.ok(out.size>=12)

  const w=newWorld(5102,600)
  initDrama(w)
  sparkRumor(w)
  w.people[0].grudges={[w.people[1].id]:'Motivo largo de prueba para el snapshot'}
  w.people[0].flirt=w.people[2].id;w.people[0].flirtUntil=w.time+300
  const snap=snapshot(w,w.people.slice(0,4))
  assert.ok(snap.info.length<=320)
  for(const pLine of snap.people)assert.ok(pLine.length<=420)

  const baseScene={
    plans:Array.from({length:6},()=>({action:3,party:1,line:'Voy a encarar a mi rival.'})),
    a:0,b:1,question:'¿De verdad crees que no te vi?',answer:'No sé de qué hablas.'
  }
  const res1=unpack({status:'completed',output_text:JSON.stringify(baseScene)},6,false)
  assert.equal(res1.dialogue.followup,undefined)
  assert.equal(res1.dialogue.tone,undefined)
  const res2=unpack({status:'completed',output_text:JSON.stringify({...baseScene,followup:'Pues toda la plaza lo vio.',tone:'tension'})},6,false)
  assert.equal(res2.dialogue.followup,'Pues toda la plaza lo vio.')
  assert.equal(res2.dialogue.tone,'tension')
})

test('chat guarda escenas multiturno y la villa común sigue determinista tras 53 h',()=>{
  const w=newWorld(5102,600)
  chat(w,w.people[0],w.people[1])
  assert.ok(w.talks[0].reply)
  assert.ok(w.talks[0].tone)

  const start=Date.parse('2026-10-24T11:04:00Z'),end=start+53*3600000
  const a=advanceVilla(found(start),end)
  const b=JSON.parse(JSON.stringify(advanceVilla(found(start),start+26*3600000)))
  advanceVilla(b,end)
  assert.equal(b.time%1440,madrid(end)%1440)
  assert.equal(JSON.stringify(a),JSON.stringify(b))
})
