import test from 'node:test'
import assert from 'node:assert/strict'
import {madrid,bedtime,wakeTime} from '../public/reloj.js'
import {newWorld,createCitizen,syncTime,walk,now,clock,applyCloud,day} from '../public/mundo.js'
import {batch,accept} from '../public/planes.js'
import {isOpen} from '../public/sociedad.js'
import {points} from '../public/calles.js'

const ms=Date.parse
function start(iso){
  const w=newWorld(5102,madrid(ms(iso))%1440)
  syncTime(w,ms(iso))
  return w
}
test('Hora de Madrid en invierno y verano, independiente del reloj local',()=>{
  assert.equal(clock(madrid(ms('2026-12-23T21:30Z'))),'22:30')
  assert.equal(clock(madrid(ms('2026-07-23T20:30Z'))),'22:30')
  const w=start('2026-12-23T13:02:10Z')
  for(let n=0;n<800;n++)walk(w,4)
  assert.equal(clock(w.time),'14:02')
  assert.equal(syncTime(w,ms('2026-12-23T13:02:59Z')),0)
  assert.equal(syncTime(w,ms('2026-12-23T13:03:00Z')),1)
  assert.equal(clock(w.time),'14:03')
})
test('Los vecinos vuelven a casa por turnos y el sueño bloquea los planes y las compras',()=>{
  const w=start('2026-12-23T21:29:00Z'),p=w.people[0]
  assert.equal(batch(w).length,12)
  assert(w.people.every(p=>bedtime(p)>=1350&&bedtime(p)<1380&&wakeTime(p)>=360&&wakeTime(p)<390))
  p.plan=0;p.agenda={pending:true,action:0,until:w.time+1000}
  syncTime(w,ms('2026-12-23T21:30Z'))
  assert(p.bed);assert(!w.people[1].bed)
  assert.equal(p.plan,null)
  assert.equal(p.agenda,undefined)
  walk(w,2000)
  assert.equal(now(p),'Durmiendo en casa')
  assert.equal(p.node,p.home)
  assert.deepEqual([p.x,p.y],points[p.home])
  syncTime(w,ms('2026-12-23T22:05Z'))
  assert.equal(batch(w).length,0)
  assert(w.people.every(p=>p.bed==='asleep'&&p.node===p.home))
  assert(w.shops.every(s=>!isOpen(w,s)))
  applyCloud(w,[[0,2]],[0],'red')
  accept(w,[p],[{plans:[[0,2,'A trabajar']]}])
  assert(!p.agenda&&p.plan===null)
  assert.equal(createCitizen(w,{name:'Luz'}).bed,'asleep')
})
test('Medianoche y despertar desde las 06:00, sin actividades durante el sueño',()=>{
  const w=start('2026-12-23T22:59Z')
  const sales=w.shops.map(s=>s.sales)
  syncTime(w,ms('2026-12-23T23:00Z'))
  assert.equal(day(w),2)
  assert.equal(clock(w.time),'00:00')
  syncTime(w,ms('2026-12-24T04:59Z'))
  assert.equal(batch(w).length,0)
  assert.deepEqual(w.shops.map(s=>s.sales),sales)
  syncTime(w,ms('2026-12-24T05:00Z'))
  assert.equal(batch(w).length,1)
  assert.equal(w.people[0].energy,100)
  syncTime(w,ms('2026-12-24T05:30Z'))
  assert.equal(batch(w).length,12)
})
test('Se conservan los días de la partida en los dos cambios de hora',()=>{
  for(const [date,from,to] of [['2026-03-29','01:59','03:00'],['2026-10-25','02:59','02:00']]){
    const w=start(date+'T00:59Z')
    assert.equal(clock(w.time),from)
    syncTime(w,ms(date+'T01:00Z'))
    assert.equal(clock(w.time),to)
    assert.equal(day(w),1)
    assert.equal(batch(w).length,0)
    syncTime(w,ms(date+'T12:15Z'))
    assert.equal(w.history.length,1)
  }
})
test('Reapertura tras pausa, partida anterior y ausencia de varios días',()=>{
  const w=newWorld(),p=w.people[0]
  p.jail=w.time+90
  syncTime(w,ms('2026-12-23T11:10Z'))
  assert.equal(clock(w.time),'12:10')
  assert.equal(p.jail-w.time,90)
  syncTime(w,ms('2026-12-23T23:10Z'),false)
  assert.equal(clock(w.time),'00:10')
  assert.equal(p.jail-w.time,90)
  assert.equal(batch(w).length,0)
  const copy=structuredClone(w)
  assert.equal(syncTime(copy,ms('2026-12-27T18:12Z')),1440)
  assert.equal(clock(copy.time),'19:12')
  assert.equal(copy.history.length,1)
  assert.equal(syncTime(copy,ms('2026-12-27T18:12Z')),0)
})
