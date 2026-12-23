import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick} from '../public/mundo.js'
import {news} from '../public/sociedad.js'
import {prepare,temperature,forecast,stock,heatPerLog,winterMinute,soup} from '../public/invierno.js'

test('El frente frío es reproducible y más intenso al amanecer',()=>{
  const min=temperature(300)
  assert.ok(min<=-13&&min<temperature(900))
  assert.equal(forecast(300).at(-1).degrees,temperature(1020))
  const w=newWorld(5102,430)
  assert.ok(w.people.every(p=>p.layers===2))
})
test('Las partidas anteriores reciben calefacción una sola vez, sin perder a sus vecinos',()=>{
  const w=newWorld(),start=w.wood
  const names=w.people.map(p=>p.name)
  delete w.winter
  for(const p of w.people){delete p.cold;delete p.layers}
  for(const h of w.homes)delete h.heat
  prepare(w);prepare(w)
  assert.equal(w.wood,start-w.homes.length*2)
  assert.deepEqual(names,w.people.map(p=>p.name))
  assert.ok(w.homes.every(h=>h.heat===heatPerLog*2))
  assert.ok(w.people.every(p=>p.cold===0))
})
test('Se calienta primero la casa sin leña y se conserva el total de madera',()=>{
  const w=newWorld()
  w.wood=1
  w.homes[0].heat=10
  w.homes[2].heat=0
  assert.equal(stock(w,4),1)
  assert.equal(w.wood,0)
  assert.equal(w.homes[2].heat,heatPerLog)
  assert.equal(w.homes[0].heat,10)
  assert.equal(stock(w,4),0)
})
test('El frío intenso cambia un paseo por refugio y la estufa reduce el frío',()=>{
  const w=newWorld(5102,430),p=w.people[0]
  Object.assign(p,{action:5,route:[],full:90,energy:95,cold:80,wait:1,plan:5,planTime:w.time})
  tick(w,true)
  assert.equal(p.action,2)
  p.node=p.home;p.route=[]
  const cold=p.cold
  winterMinute(w,news)
  assert.equal(p.cold,cold-5)
})
test('La ronda de las 17 h queda registrada y la sopa no se sirve dos veces',()=>{
  const w=newWorld(5102,1019)
  tick(w)
  assert.ok(w.news.some(e=>e.text.includes('revisó las estufas')))
  assert.ok(w.homes.every(h=>h.heat>2*heatPerLog))
  const food=w.food
  w.people[0].cold=58
  assert.equal(soup(w,news),true)
  assert.equal(w.people[0].cold,18)
  assert.equal(soup(w,news),false)
  assert.equal(w.food,food-w.people.length)
})
test('La cena automática respeta las reservas y el descanso nocturno',()=>{
  const w=newWorld(5102,1229)
  tick(w)
  assert.equal(w.winter.supper,0)
  const low=newWorld(5102,1229)
  low.food=1;tick(low)
  assert.equal(low.winter.supper,-1)
  assert.equal(soup(newWorld(5102,120),news),false)
})
