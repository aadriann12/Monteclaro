import test from 'node:test'
import assert from 'node:assert/strict'
import {mapWidth,mapHeight,points,links,path,local} from '../public/calles.js'
import {newWorld,createCitizen,tick,vote,cloudInput,applyCloud,sites} from '../public/mundo.js'
import {features,forward,N,infer} from '../lib/network.js'
import weights from '../lib/weights.js'
import {POST} from '../api/consejo.js'

function post(body) {
  return POST(new Request('https://localhost/api/consejo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}))
}
test('Todos los cruces tienen ruta a la plaza y los cuatro barrios residenciales tienen habitantes',()=>{
  let w=newWorld()
  assert.equal(new Set(w.people.map(p=>p.name+' '+p.last)).size,12)
  assert.equal(local.length,5)
  for(const list of local.slice(0,4)) assert.ok(w.people.some(p=>list.includes(p.home)))
  for(const from of points.keys()){
    let node=from
    for(const to of path(from,0)) {
      assert(links[node].includes(to))
      node=to
    }
    assert.equal(node,0)
  }
})
test('Se puede guardar y reanudar sin alterar el estado de la ciudad',()=>{
  const a=newWorld(),b=JSON.parse(JSON.stringify(a))
  for(let i=0;i<1200;i++){tick(a);tick(b)}
  assert.deepEqual(a,b)
})
test('La red responde a las necesidades de una persona',()=>{
  const probs=(f,e)=>{
    const x=features([4,12,250,198,200,162,1,1],[0,2,f,e,64,2,0])
    assert.equal(x.length,N)
    const {y}=forward(x,weights)
    for(const [a,b] of [[0,6],[6,10]])assert.ok(Math.abs(y.slice(a,b).reduce((a,b)=>a+b)-1)<1e-6)
    return y
  }
  assert.ok(probs(8,80)[1]>probs(90,80)[1]+.5)
  assert.ok(probs(70,5)[2]>probs(70,85)[2]+.5)
})
test('La API procesa un censo completo y rechaza datos de texto o fuera del dominio',async()=>{
  const w=newWorld(),input=cloudInput(w)
  const res=await post(input)
  assert.equal(res.status,200)
  const {planes}=await res.json()
  assert.equal(planes.length,w.people.length)
  assert(planes.every(([a,v])=>a>=0&&a<6&&v>=0&&v<4))
  assert.equal((await post({...input,language:true})).status,400)
  for(const v of ['foo',-1,null,9]){
    input.people[0][0]=v
    assert.equal((await post(input)).status,400)
  }
})
test('Los planes cambian el movimiento y el resultado electoral, sin saltarse las necesidades urgentes',()=>{
  const w=newWorld()
  for(const p of w.people){
    p.route=[];p.wait=1;p.full=80;p.energy=90;p.action=5
  }
  w.people[0].full=5
  applyCloud(w,w.people.map(()=>[3,2]),w.people.map(p=>p.id),'test')
  tick(w)
  assert.equal(w.executed,11)
  assert.equal(w.people[0].action,1)
  assert.equal(w.people[1].action,3)
  vote(w)
  assert.equal(w.policy,2)
  assert.equal(w.history[0].counts[2],12)
  vote(w)
  assert.equal(w.history.length,1)
})
test('Dos vecinos comparten exactamente dos raciones',()=>{
  const w=newWorld()
  w.people=w.people.slice(0,2)
  for(const p of w.people) Object.assign(p,{x:761,y:496,shop:null,friends:{},full:35,route:[],action:1,wait:1})
  const food=w.food
  tick(w)
  assert.equal(w.food,food-2)
  assert.equal(w.people[0].friends[1],10)
  assert.equal(w.people[1].friends[0],10)
})
for(const cadence of [105,420,0]) test('Catorce días en modo '+(cadence||'sin conexión'),()=>{
  let seed=35
  const rng=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const w=newWorld()
  let low=w.food,peakHungry=0
  for(let t=0;t<1440*14;t++){
    if(cadence && t%cadence===0){
      const {city,people}=cloudInput(w)
      applyCloud(w,infer(city,people,weights,rng),w.people.map(p=>p.id),'red')
    }
    tick(w)
    assert(w.gold>=0&&w.food>=0&&w.wood>=0)
    low=Math.min(low,w.food)
    if(t%60===0)peakHungry=Math.max(peakHungry,w.people.filter(p=>p.full<10).length)
  }
  console.log({cadence,low,peakHungry,buildings:w.projects.length,citizens:w.people.length,ai:w.executed})
  assert.equal(w.history.length,14)
  assert(w.projects.length>0&&w.projects.length<=sites.length)
  assert(w.people.length>=12&&w.people.length<=60)
  assert(w.people.every(p=>[p.full,p.mood,p.energy].every(x=>x>=0&&x<=100)))
  assert(w.people.every(p=>p.x>=0&&p.x<=mapWidth&&p.y>=0&&p.y<=mapHeight))
  if(cadence)assert(w.executed>0)
})

import {active,population,advance,incident,investigate,judge,buy,wage} from '../public/sociedad.js'
test('Cada barrio admite un vecino nuevo y conserva domicilio, perfil y límites',()=>{
  const w=newWorld()
  for(let area=0;area<4;area++){
    const p=createCitizen(w,{area,name:'<Luna>',last:'Sol',story:'<hola>&',coins:90,trait:12})
    assert.equal(p.name,'Luna')
    assert.equal(p.story,'hola')
    assert(p.trait<4)
    assert(w.homes[p.address].occupants.includes(p.id))
    assert.equal(p.coins,90)
  }
  for(let i=0;i<80;i++)createCitizen(w,{area:i%4})
  assert.equal(population(w),60)
  assert.equal(createCitizen(w),undefined)
})
test('Caja, impuesto y reserva salarial',()=>{
  const w=newWorld(),s=w.shops.find(s=>s.staff.length),p=w.people[0]
  Object.assign(p,{shop:s.id,node:s.node,coins:19})
  const {stock,cash,price}=s,gold=w.gold
  assert(buy(w,p))
  assert.equal(s.stock,stock-1)
  assert.equal(p.coins,19-price)
  assert.equal(s.cash,cash+price-w.taxes)
  assert.equal(w.gold,gold+w.taxes)
  s.cash=15
  const staff=w.people[s.staff[0]],before=staff.coins
  wage(w,staff);wage(w,staff)
  assert.equal(staff.coins,before+3)
  assert.equal(s.cash,12)
})
test('Justicia respeta el modo pacífico, exige pistas y libera al cumplir condena',()=>{
  const w=newWorld()
  w.security=0
  assert.equal(incident(w,'Asesinato'),undefined)
  w.security=1
  const c=incident(w),p=w.people[c.culprit]
  investigate(w,c,0);investigate(w,c,0);judge(w,c,p.id)
  assert.equal(c.status,'Abierto')
  investigate(w,c,1);judge(w,c,c.suspects.find(id=>id!==p.id))
  assert.equal(c.status,'Abierto')
  judge(w,c,p.id)
  assert(!active(w,p))
  assert.equal(c.status,'Resuelto')
  w.security=0
  advance(w,720*60,tick)
  assert(active(w,p))
})
test('Una muerte transfiere el patrimonio y conserva el expediente',()=>{
  const w=newWorld(),copy=structuredClone(w)
  const {victim}=incident(copy,'Asesinato')
  const p=w.people[victim],q=w.people[(p.id+1)%12],money=q.coins+p.coins
  p.partner=q.id;q.partner=p.id
  w.shops[0].owner=p.id
  w.homes[p.address].owner=p.id
  const c=incident(w,'Asesinato')
  assert.equal(c.victim,p.id)
  assert.equal(population(w),11)
  assert.equal(q.coins,money)
  assert.equal(q.partner,undefined)
  assert.equal(w.homes[p.address].owner,q.id)
  assert.equal(w.shops[0].owner,q.id)
  assert(w.homes.every(h=>!h.occupants.includes(p.id)))
  assert(w.shops.every(s=>!s.staff.includes(p.id)))
})
test('Al volver se simula hasta un día por ausencia',()=>{
  const w=newWorld(),start=w.time
  assert.equal(advance(w,59,tick),0)
  assert.equal(advance(w,48*3600,tick),1440)
  assert.equal(w.time,start+1440)
})
test('La IA devuelve un pensamiento por persona y admite los temas de conversación',async()=>{
  const w=newWorld(),input=cloudInput(w)
  const {lines}=await (await post({...input,context:w.people.map(p=>[0,0,0,p.goal])})).json()
  assert.equal(lines.length,12)
  const one=cloudInput(w,[w.people[0]])
  for(let topic=0;topic<12;topic++){
    const {line}=await (await post({...one,topic})).json()
    assert.match(line,/^[^<>]+\.$/)
  }
  assert.equal((await post({...one,topic:12})).status,400)
  assert.equal((await post({...one,context:[['nombre']]})).status,400)
})
