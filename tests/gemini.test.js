import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick,cloudInput,applyCloud} from '../public/mundo.js'
import {active,population,chat} from '../public/sociedad.js'
import {accept,batch,snapshot,forgetPlans} from '../public/planes.js'
import {consult,unpack} from '../lib/gemini.js'
import {allocate,reserve} from '../lib/presupuesto.js'

const env={GEMINI_API_KEY:'fake',MONTECLARO_ACCESS_CODE:'x'.repeat(24),BLOB_READ_WRITE_TOKEN:'fake'}
const request=(data,code=env.MONTECLARO_ACCESS_CODE)=>new Request('http://localhost/api/gemini',{method:'POST',
  headers:{'content-type':'application/json','x-villa-code':Buffer.from(code).toString('base64')},body:JSON.stringify(data)})
const modelResponse=text=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text}]}]})
const scene={plans:Array.from({length:6},()=>({action:3,party:2,line:'Voy a reunir a mis vecinos.'})),
  a:0,b:1,question:'¿Cenamos en la plaza?',answer:'Sí, llevaré pan.'}
test('Doce residentes, cuatro barrios, cinco titulares y crecimiento solo por altas y nacimientos',()=>{
  const w=newWorld()
  assert.equal(population(w),12)
  assert.equal(new Set(w.shops.map(s=>s.owner)).size,5)
  assert.equal(new Set(w.people.map(p=>p.story)).size,12)
  assert(w.people.every(p=>p.secret&&active(w,p)))
  w.security=0
  for(let i=0;i<1440*15;i++)tick(w)
  assert(w.projects.some(q=>q.type===3))
  assert(w.people.slice(12).every(p=>p.parents.length===2))
})
test('Dos grupos de seis. Una reserva cubre ambos y los planes llegan al motor',async()=>{
  const w=newWorld(),list=batch(w),data={kind:'round',...snapshot(w,list)}
  let calls=0,locks=0
  const lock=async(kind,cost)=>{
    assert.equal(kind,'round');assert.equal(calls,0);locks++
    console.log('Reserva de 30 días a 4 h diarias (USD)',cost*1440/1e6)
    return {spent:cost}
  }
  const send=async(url,{body})=>{
    const params=JSON.parse(body)
    assert.equal(JSON.parse(params.input).vecinos.length,6)
    assert.equal(params.store,false)
    calls++
    return Response.json(modelResponse(JSON.stringify(scene)))
  }
  const res=await consult(request(data),{env,lock,send})
  assert.equal(res.status,200)
  const {groups}=await res.json()
  assert.equal(calls,2);assert.equal(locks,1)
  accept(w,list,groups)
  assert.equal(w.dialogues.length,2)
  applyCloud(w,list.map(()=>[0,0]),list.map(p=>p.id),'red')
  for(const p of list)Object.assign(p,{action:5,route:[],full:80,energy:80,wait:1})
  tick(w)
  assert.equal(w.geminiActions,12)
  assert(list.every(p=>p.action===3&&p.party===2))
  chat(w,list[0],list[1])
  assert(w.talks.some(t=>t.answer===scene.answer))
  assert(list[1].book.some(e=>e[1].includes(scene.question)))
  forgetPlans(w)
  assert(!list.some(p=>p.agenda))
})
test('Una pregunta libre se limita a una persona',async()=>{
  const w=newWorld(),data={...snapshot(w,[w.people[0]]),kind:'chat',message:'¿Cómo estás?'}
  const res=await consult(request(data),{env,lock:async()=>({spent:1000}),send:async()=>Response.json(modelResponse('Tengo sueño.'))})
  assert.equal((await res.json()).groups[0].line,'Tengo sueño.')
  assert.throws(()=>unpack(modelResponse('{"plans":[]}'),6,false))
})
test('Sin autorización, sin reserva o por encima del límite no se contacta con el proveedor',async()=>{
  const w=newWorld(),data={...snapshot(w,batch(w)),kind:'round'}
  let calls=0
  const send=async()=>{calls++}
  for(const [req,settings,status] of [
    [request(data),{env:{}},503],
    [request(data,'intruso'),{env},403],
    [request(data),{env,lock:async()=>{throw Error()}},503],
    [request(data),{env,lock:async()=>({reason:'budget',spent:7999999})},429],
    [request({...data,people:[...data.people,'extra']}),{env},400]
  ])assert.equal((await consult(req,{...settings,send})).status,status)
  assert.equal(calls,0)
})
test('Ventana móvil de gasto, frecuencia por tipo y cupo compartido',()=>{
  const t=Date.now(),first=allocate({rows:[]},'round',7999000,t)
  assert.equal(allocate(first.state,'round',100,t+299000).reason,'wait')
  assert.equal(allocate(first.state,'chat',1100,t+1000).reason,'budget')
  assert.equal(allocate(first.state,'round',1100,t+31*86400000).reason,'budget')
  assert.equal(allocate(first.state,'round',1100,t+32*86400000).spent,1100)
  assert.equal(allocate({rows:[[Math.floor(t/3600000),123,1900]]},'chat',1,t).reason,'quota')
})
test('Dos instancias que leen la misma versión solo pueden reservar una vez',async()=>{
  let rev=1
  const io={get:async()=>({statusCode:200,blob:{etag:'v1'},stream:new Response('{"rows":[]}').body}),
    put:async(path,body,opts)=>{if(opts.ifMatch!=='v'+rev)throw Error('conflicto');rev++}}
  const outcomes=await Promise.allSettled([reserve('round',100,io),reserve('round',100,io)])
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1)
  assert.equal(rev,2)
})
