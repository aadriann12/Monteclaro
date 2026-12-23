import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick,syncTime} from '../public/mundo.js'
import {chat} from '../public/sociedad.js'
import {mind} from '../public/mente.js'
import {snapshot} from '../public/planes.js'
import {advanceVilla,found} from '../lib/villa.js'
import {madrid} from '../public/reloj.js'
import {weather,profileOf,notePlayerAction,socialExchange,deliverCare,realismoTick} from '../public/realismo.js'

test('Clima dinámico y perfil personal son deterministas y cubren invierno y verano',()=>{
  const w=newWorld(5102,300) // ~05:00 helada intensa
  assert.equal(weather(w,true).id,'blizzard')
  const summerSeen=new Set()
  for(let d=0;d<6;d++)for(let h=0;h<24;h+=3){
    w.time=d*1440+h*60
    summerSeen.add(weather(w,false).id)
  }
  assert.ok(summerSeen.has('rain'))
  assert.ok(summerSeen.has('clear'))
  assert.ok(summerSeen.has('mist'))
  const prof=profileOf(w.people[0])
  assert.ok(['introvert','ambivert','extrovert'].includes(prof.social))
  assert.ok(prof.favSpot&&prof.voiceStyle)
  assert.deepEqual(prof,profileOf(w.people[0]))
})

test('Favores, préstamos asimétricos y devolución funcionan entre amigos',()=>{
  const w=newWorld(5102,600)
  const [a,b]=w.people
  a.coins=80;b.coins=5
  a.friends[b.id]=35;b.friends[a.id]=20
  socialExchange(w,a,b)
  assert.equal(a.coins,70)
  assert.equal(b.coins,15)
  assert.equal(b.favors[a.id].amount,10)
  assert.equal(b.friends[a.id],32)

  b.coins=50
  socialExchange(w,a,b)
  assert.equal(b.coins,40)
  assert.equal(a.coins,80)
  assert.equal(b.favors,undefined)
})

test('Secretos se confían con afinidad alta y se filtran generando rencor',()=>{
  const w=newWorld(5102,600)
  const [owner,gossip,listener]=w.people
  owner.secret='Secreto de prueba'
  owner.friends[gossip.id]=80
  gossip.honesty=20
  // 1) Owner confía el secreto a gossip
  socialExchange(w,owner,gossip)
  assert.ok(gossip.known?.some(k=>k.about===owner.id))
  // 2) Tercer vecino ya conoce el secreto y gossip se lo cuenta a listener -> se filtra (3 adultos)
  const fourth=w.people[3]
  fourth.known=[{about:owner.id,text:owner.secret,from:gossip.id,time:w.time}]
  owner.friends[gossip.id]=70
  socialExchange(w,gossip,listener)
  assert.ok(listener.known?.some(k=>k.about===owner.id))
  assert.ok(owner.secretRevealed)
  assert.ok(owner.grudges?.[gossip.id])
  assert.ok(owner.friends[gossip.id]<70)
  assert.ok(w.news.some(e=>e.text.includes('Se corre el secreto')))
})

test('Resfriado por frío intenso, visita de cuidado y realign de sickUntil',()=>{
  const w=newWorld(5102,625) // minute % 60 === 25
  const [sick,helper]=w.people
  sick.cold=85
  sick.bed=undefined
  sick.id=0
  for(let i=0;i<10;i++){
    w.time=625+i*60
    realismoTick(w)
    if(sick.sickUntil)break
  }
  assert.ok(sick.sickUntil>w.time)
  assert.equal(mind(w,sick).label,'Resfriado')

  const left=sick.sickUntil-w.time
  w.syncedAt=Math.floor(Date.parse('2026-12-23T10:00:00Z')/60000)
  syncTime(w,Date.parse('2026-12-23T12:00:00Z'),false)
  assert.equal(sick.sickUntil-w.time,left)

  const beforeSick=sick.sickUntil
  helper.careFor=sick.id
  deliverCare(w,helper,sick)
  assert.ok(!sick.sickUntil||sick.sickUntil<beforeSick)
  assert.equal(helper.careFor,undefined)
  assert.ok(w.news.some(e=>e.text.includes('caldo caliente')))
})

test('Cortejo previo a pareja y celebración de cumpleaños',()=>{
  const w=newWorld(5102,600)
  const [p,q]=w.people
  delete p.partner;delete q.partner;delete p.courting;delete q.courting
  p.parents=[];q.parents=[]
  p.goal=4;p.friends[q.id]=25;q.friends[p.id]=25
  p.route=[];q.route=[];delete p.bed;delete q.bed
  for(let i=0;i<20&&!p.courting&&p.partner==null;i++){
    chat(w,p,q)
  }
  assert.ok(p.courting===q.id||p.partner===q.id)

  // Celebración de cumpleaños en día múltiplo de 12 (minuto 480)
  w.time=11*1440+479 // día 12 a las 07:59
  tick(w,true)
  assert.ok(w.news.some(e=>e.text.includes('Hoy cumple ')))
})

test('Memoria del jugador cabe en el snapshot y la villa común sigue determinista tras 53 h',()=>{
  const w=newWorld(5102,600)
  notePlayerAction(w,'wood','repartieron leña extra por las casas')
  const snap=snapshot(w,[w.people[0]])
  assert.ok(snap.info.length<=320)
  assert.ok(snap.people[0].length<=420)
  assert.ok(snap.info.includes('repartieron leña extra'))

  const start=Date.parse('2026-10-24T11:04:00Z'),end=start+53*3600000
  const a=advanceVilla(found(start),end)
  const b=JSON.parse(JSON.stringify(advanceVilla(found(start),start+26*3600000)))
  advanceVilla(b,end)
  assert.equal(b.time%1440,madrid(end)%1440)
  assert.equal(JSON.stringify(a),JSON.stringify(b))
})
