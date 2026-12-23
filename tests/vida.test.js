import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick} from '../public/mundo.js'
import {incident,chat,encounter} from '../public/sociedad.js'
import {mind,contact} from '../public/mente.js'
import {rooms,present} from '../public/interiores.js'
import {advanceVilla,found,village} from '../lib/villa.js'
import {GET as diario} from '../api/diario.js'
import {madrid} from '../public/reloj.js'

test('El miedo cambia la siguiente decisión y el contacto lo reduce',()=>{
  const w=newWorld(5102,600),c=incident(w)
  const p=w.people[c.victim],q=w.people[c.witness]
  Object.assign(p,{action:5,route:[],wait:1,energy:70,full:80,plan:0,planTime:w.time})
  assert.equal(mind(w,p).fear,100)
  tick(w,true)
  assert.equal(p.action,2)
  chat(w,p,q)
  assert.ok(mind(w,p).fear<90)
  assert.equal(w.talks[0].b,q.id)
  assert.match(w.talks[0].subject,/caso/)
  assert.equal(mind(w,p).loneliness,0)
})
test('Los celos dependen de la cercanía y desaparecen al hablar con la pareja',()=>{
  const w=newWorld(),[p,q,r]=w.people
  Object.assign(q,{x:p.x,y:p.y,temper:70,partner:p.id})
  p.partner=q.id;p.friends[r.id]=45
  contact(w,p,r)
  assert.equal(mind(w,q).jealousy,100)
  contact(w,p,q)
  assert.equal(mind(w,q).jealousy,0)
})
test('En la noche los habitantes duermen en su casa y no charlan',()=>{
  const w=newWorld(5102,60)
  encounter(w)
  assert.equal(w.talks.length,0)
  const list=rooms(w)
  assert.equal(list.length,1+w.homes.length+w.shops.length)
  assert.deepEqual(list.flatMap(r=>present(w,r).map(p=>p.id)).sort(),w.people.map(p=>p.id).sort())
  assert.equal(mind(w,w.people[0]).label,'En descanso')
})
test('No se muestra al personal de camino ni en otra tienda',()=>{
  const w=newWorld(),r=rooms(w)[1],p=w.people[r.shop.owner]
  Object.assign(p,{route:[],node:r.shop.node,action:0})
  assert.ok(present(w,r).includes(p))
  p.route=[p.home]
  assert.ok(!present(w,r).includes(p))
})
test('La misma historia tras 53 horas, un guardado intermedio y el cambio de hora',()=>{
  const start=Date.parse('2026-10-24T11:04:00Z'),end=start+53*3600000
  const w=advanceVilla(found(start),end)
  const copy=JSON.parse(JSON.stringify(advanceVilla(found(start),start+26*3600000)))
  advanceVilla(copy,end)
  assert.equal(copy.time%1440,madrid(end)%1440)
  assert.equal(copy.syncedAt,Math.floor(end/60000))
  assert.ok(copy.executed>0)
  assert.equal(JSON.stringify(w),JSON.stringify(copy))
})
test('La lectura común descarta cambios del visitante y el guardado diario exige la versión vigente',async()=>{
  let content,writes=0
  const store={
    async get(){return content?{statusCode:200,stream:content,blob:{etag:'v'+writes}}:null},
    async put(path,data,opts){
      assert.equal(path,'comun/monteclaro-1.json')
      assert.equal(opts.access,'private')
      assert.equal(opts.ifMatch,writes?'v'+writes:undefined)
      content=data;writes++
    }
  }
  const start=Date.parse('2026-12-23T09:00:00Z')
  const w=await village(start,false,store)
  w.people[0].name='Modificación'
  const view=await village(start+600000,false,store)
  assert.notEqual(view.people[0].name,'Modificación')
  assert.equal(writes,1)
  await village(start+600000,true,store)
  assert.equal(writes,2)
  assert.deepEqual(JSON.parse(content),JSON.parse(JSON.stringify(view)))
  assert.equal((await diario(new Request('https://example.com/api/diario'))).status,401)
})
