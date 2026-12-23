import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick,walk,syncTime,jobs} from '../public/mundo.js'
import {createCitizen} from '../public/mundo.js'
import {snapshot} from '../public/planes.js'
import {advanceVilla,found} from '../lib/villa.js'
import {madrid} from '../public/reloj.js'
import {
  initVida,weekday,festival,refreshBoard,prioritizeTask,advanceBoard,boardBoost,
  rankOf,gainXp,childStep,reflect,visitorTick,tradeVisitor,snapshotDay,buildRecap
} from '../public/vida.js'

test('Boletín de regreso calcula deltas y recoge noticias recientes',()=>{
  const w=newWorld(5102,600)
  const before={time:w.time,pop:w.people.filter(p=>!p.dead).length,gold:w.gold,food:w.food,wood:w.wood}
  for(let i=0;i<180;i++)tick(w,true)
  const recap=buildRecap(w,before.time,180,before)
  assert.equal(recap.minutes,180)
  assert.ok(recap.deltas)
  assert.equal(recap.deltas.gold,w.gold-before.gold)
  assert.equal(recap.deltas.food,w.food-before.food)
  assert.equal(recap.deltas.wood,w.wood-before.wood)
  assert.ok(Array.isArray(recap.highlights))
  assert.ok(recap.highlights.length<=8)
})

test('Tablón vecinal crea 3 encargos distintos, orienta prioridades y premia al completar',()=>{
  const w=newWorld(5102,600)
  initVida(w)
  w.wood=20
  const tasks=refreshBoard(w)
  assert.equal(tasks.length,3)
  assert.equal(new Set(tasks.map(t=>t.kind)).size,3)
  const woodTask=tasks.find(t=>t.kind==='wood')
  assert.ok(woodTask)
  assert.equal(prioritizeTask(w,woodTask.id),woodTask.id)
  const lumberjack=w.people.find(p=>p.job===2)||w.people[0]
  lumberjack.job=2
  assert.equal(boardBoost(w,lumberjack),0)

  const goldBefore=w.gold,completedBefore=w.board.completed
  lumberjack.mood=50
  advanceBoard(w,'wood',woodTask.target)
  assert.equal(woodTask.done,true)
  assert.equal(w.board.priority,null)
  assert.equal(w.board.completed,completedBefore+1)
  assert.equal(w.gold,goldBefore)
  assert.equal(lumberjack.mood,55)
  assert.ok(w.news.some(e=>e.text.includes('Encargo vecinal cumplido')))
})

test('Calendario semanal detecta mercado, día de oficios (2x XP) y domingo con merienda',()=>{
  const w=newWorld(5102,660)
  w.calendarStart=6 // Sábado
  assert.equal(weekday(w),6)
  assert.equal(festival(w).id,'market')
  assert.equal(festival(w).active,true)

  w.calendarStart=3 // Miércoles
  assert.equal(festival(w).id,'craft')
  const p=w.people[0]
  p.xp=0
  gainXp(w,p,jobs,1)
  assert.equal(p.xp,2)

  w.calendarStart=0 // Domingo
  w.time=1049 // 17:29
  w.food=100
  const moodBefore=w.people[0].mood
  tick(w,true) // 17:30
  assert.equal(festival(w).id,'sunday')
  assert.ok(w.news.some(e=>e.text.includes('Merienda dominical')))
  assert.ok(w.food>=0)
  assert.ok(w.people[0].mood>=moodBefore)
})

test('Maestría progresa de Aprendiz a Maestro y los menores juegan de día y duermen en casa',()=>{
  const w=newWorld(5102,660)
  w.calendarStart=1 // Lunes (sin 2x XP)
  const p=w.people[0]
  p.xp=0
  assert.equal(rankOf(p).name,'Aprendiz')
  gainXp(w,p,jobs,5)
  assert.equal(rankOf(p).name,'Oficial')
  assert.ok(p.book.some(([,t])=>t.includes('Oficial')))
  gainXp(w,p,jobs,10)
  assert.equal(rankOf(p).name,'Maestro')
  assert.ok(p.book.some(([,t])=>t.includes('Maestro')))

  const child=createCitizen(w,{area:1,name:'Peque',age:8})
  child.wait=1
  childStep(w,child)
  assert.equal(child.action,5)
  assert.ok(Array.isArray(child.route))

  w.time=23*60+30
  syncTime(w,Date.parse('2026-12-23T22:30:00Z'),false)
  assert.equal(child.bed,'asleep')
  assert.equal(child.node,child.home)
})

test('Reflexiones nocturnas se generan a las 22:15 y caben en el snapshot de Gemini',()=>{
  const w=newWorld(5102,1334) // 22:14
  const [p,q]=w.people
  p.friends[q.id]=80
  p.xp=18
  p.coins=220
  w.people[w.mayor].trust=20
  if(p.id===w.mayor)w.mayor=w.people.find(x=>x.id!==p.id).id
  w.people[w.mayor].trust=20
  tick(w,true) // 22:15
  assert.ok(Array.isArray(p.reflections)&&p.reflections.length>0&&p.reflections.length<=3)
  assert.ok(p.reflections.some(r=>r.includes(q.name)))
  const snap=snapshot(w,[p])
  assert.ok(snap.people[0].length<=420)
})

test('Visitante llega a las 09:30, comercia, se marcha a las 18:30 y realign conserva su horario',()=>{
  const w=newWorld(5102,569) // Día 1 (d=0), 09:29
  w.visitor=null
  tick(w,true) // 09:30
  assert.ok(w.visitor)
  assert.equal(w.visitor.kind,'merchant')
  const startUntil=w.visitor.until

  // Avanzar caminando hasta la plaza
  for(let i=0;i<300;i++)walk(w,2)
  assert.equal(w.visitor.route.length,0)

  w.time=w.visitor.arrived+45
  w.food=300
  visitorTick(w)
  assert.equal(w.visitor.doneEvent,true)

  assert.equal(tradeVisitor(w,'wood').ok,true)
  assert.equal(tradeVisitor(w,'gold').ok,true)
  assert.equal(tradeVisitor(w,'buyWood').ok,false)
  assert.ok(w.food>=0&&w.gold>=0&&w.wood>=0)

  // realign al pausar/reanudar desplaza arrived y until
  const deltaLeft=w.visitor.until-w.time
  w.syncedAt=Math.floor(Date.parse('2026-12-23T09:15:00Z')/60000)
  syncTime(w,Date.parse('2026-12-23T11:15:00Z'),false)
  assert.ok(w.visitor)
  assert.equal(w.visitor.until-w.time,deltaLeft)
  assert.ok(w.visitor.until!==startUntil)

  // Marcha al cumplir until
  w.time=w.visitor.until
  visitorTick(w)
  assert.equal(w.visitor,null)
})

test('Crónica histórica limita a 30 días y la villa común sigue siendo determinista tras 53 h',()=>{
  const w=newWorld(5102,600)
  for(let d=0;d<35;d++){
    w.time=d*1440+1435
    snapshotDay(w)
  }
  assert.equal(w.chronicle.length,30)
  assert.equal(w.chronicle.at(-1).day,35)

  const start=Date.parse('2026-10-24T11:04:00Z'),end=start+53*3600000
  const a=advanceVilla(found(start),end)
  const b=JSON.parse(JSON.stringify(advanceVilla(found(start),start+26*3600000)))
  advanceVilla(b,end)
  assert.equal(b.time%1440,madrid(end)%1440)
  assert.equal(JSON.stringify(a),JSON.stringify(b))
})
