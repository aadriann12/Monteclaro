import test from 'node:test'
import assert from 'node:assert/strict'
import {points,links,nearest,path,barrio} from '../public/calles.js'
import {newWorld,updateTown,walk} from '../public/mundo.js'
import {places,excursion,finishTrip,stage,shifts} from '../public/vega.js'
import {found,advanceVilla} from '../lib/villa.js'

test('Los cinco destinos se alcanzan a pie desde la plaza por el puente',()=>{
  const plaza=nearest(793,501)
  for(const l of places){
    assert.equal(barrio(l.x),4)
    assert.deepEqual(points[l.node],[l.x,l.y])
    const route=path(plaza,l.node)
    assert.ok(route.includes(nearest(1565,533)))
    let prev=plaza
    for(const node of route){assert.ok(links[prev].includes(node));prev=node}
    assert.equal(prev,l.node)
    assert.equal(path(prev,plaza).at(-1),plaza)
  }
})

test('Un guardado anterior conserva sus rutas y las obras sobreviven a la recarga',()=>{
  const w=newWorld(), routes=structuredClone(w.people.map(p=>p.route))
  delete w.vega
  updateTown(w)
  assert.deepEqual(w.people.map(p=>p.route),routes)
  assert.equal(stage(w,2),0)
  w.vega.lots[0].work=12
  const loaded=JSON.parse(JSON.stringify(w))
  updateTown(loaded)
  assert.deepEqual(loaded.vega,w.vega)
  assert.equal(stage(loaded,2),2)
})

function visit(w,p,id,build=false){
  p.node=places[id].node
  ;[p.x,p.y]=points[p.node]
  p.route=[];p.trip={id,build};p.wait=0
  finishTrip(w,p)
}

test('Viajar, llegar antes de tiempo o perder la financiación no completa un turno',()=>{
  const w=newWorld(),p=w.people[0],q=w.vega.lots[0]
  w.gold=100;w.wood=50
  Object.assign(p,{full:90,energy:90,cold:0})
  assert.ok(excursion(w,p))
  assert.equal(p.trip.build,true)
  assert.ok(p.route.length)
  finishTrip(w,p)
  assert.equal(q.work,0)
  p.trip={id:2,build:true}
  walk(w,4000)
  assert.equal(p.node,places[2].node)
  finishTrip(w,p)
  assert.equal(q.work,0)
  w.wood=6
  visit(w,p,2,true)
  assert.equal(q.work,0)
  w.wood=50
  visit(w,p,2,true)
  visit(w,w.people[1],2,true)
  assert.deepEqual([q.work,w.wood,w.gold],[1,44,88])
  w.time+=60
  visit(w,w.people[1],2,true)
  assert.deepEqual([q.work,w.wood,w.gold],[2,44,88])
  assert.deepEqual(q.builders,{0:1,1:1})
})

test('Se respetan el descanso, las citas y la franja diurna',()=>{
  const w=newWorld(),p=w.people[0]
  for(const condition of [{bed:'asleep'},{energy:10},{cold:70},{meet:w.time+20},{agenda:{pending:true,until:w.time+30}}]){
    assert.equal(excursion(w,{...p,...condition}),false)
  }
  w.time=1260
  assert.equal(excursion(w,p),false)
})

test('Herramientas, riego y cosecha dependen de visitas sucesivas',()=>{
  const w=newWorld(),[a,b]=w.people
  visit(w,a,2)
  assert.equal(w.vega.tools,0)
  for(const lot of w.vega.lots)lot.work=shifts
  visit(w,a,2)
  assert.equal(w.vega.tools,1)
  const wood=w.wood
  visit(w,b,1)
  assert.equal(w.vega.tools,0)
  assert.equal(w.wood,wood+5)
  const food=w.food
  visit(w,a,3);visit(w,b,3)
  assert.equal(w.vega.crop,2)
  w.time+=239
  visit(w,a,3)
  assert.equal(w.food,food)
  w.time++
  visit(w,b,3)
  assert.equal(w.food,food+12)
  assert.equal(w.vega.crop,0)
})

test('La villa común avanza durante días sin órdenes y usa las cinco actividades',()=>{
  const ms=Date.parse('2026-12-23T12:00Z'),w=found(ms)
  for(let day=1;day<=16;day++){
    advanceVilla(w,ms+86400000*day)
    const [a,b,c]=w.vega.lots
    if(day===1)assert.ok(a.work>0&&a.work<shifts)
    if(a.work<shifts)assert.equal(b.work,0)
    if(b.work<shifts)assert.equal(c.work,0)
  }
  let prev=780
  for(const lot of w.vega.lots){
    assert.equal(lot.work,shifts)
    assert.equal(Object.values(lot.builders).reduce((a,b)=>a+b),shifts)
    assert.ok(Object.keys(lot.builders).length>1)
    assert.ok(lot.end-prev>2*1440)
    prev=lot.end
  }
  assert.ok(w.vega.visits.every(n=>n>0))
  assert.equal(w.vega.log.length,40)
})
