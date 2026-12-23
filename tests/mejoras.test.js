import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld,tick,walk,syncTime,clock} from '../public/mundo.js'
import {incident,investigate,judge,population} from '../public/sociedad.js'
import {mind} from '../public/mente.js'
import {accept,batch,snapshot} from '../public/planes.js'
import {madrid} from '../public/reloj.js'
import {POST as consejo} from '../api/consejo.js'
import {GET as diario} from '../api/diario.js'
import {GET as villaApi} from '../api/villa.js'
import {consult,unpack} from '../lib/gemini.js'
import {village,found} from '../lib/villa.js'

const env={GEMINI_API_KEY:'fake',MONTECLARO_ACCESS_CODE:'x'.repeat(24),BLOB_READ_WRITE_TOKEN:'fake'}
const modelResponse=text=>({status:'completed',steps:[{type:'model_output',content:[{type:'text',text}]}]})
const authHeaders={'content-type':'application/json','x-villa-code':Buffer.from(env.MONTECLARO_ACCESS_CODE).toString('base64')}

function chunkedRequest(url,payload,headers={'content-type':'application/json'}){
  const bytes=new TextEncoder().encode(payload)
  const stream=new ReadableStream({
    start(controller){
      controller.enqueue(bytes.subarray(0,512))
      controller.enqueue(bytes.subarray(512))
      controller.close()
    }
  })
  return new Request(url,{method:'POST',headers,body:stream,duplex:'half'})
}

test('realign conserva emociones y última compañía en pausa y cambio de hora',()=>{
  const w=newWorld(5102,madrid(Date.parse('2026-10-24T12:00Z'))%1440)
  syncTime(w,Date.parse('2026-10-24T12:00Z'))
  const p=w.people[0]
  Object.assign(p,{
    scaredUntil:w.time+600,
    lossUntil:w.time+2000,
    jealousUntil:w.time+300,
    supportUntil:w.time+150,
    lastCompany:w.time-20,
    arrival:w.time-100
  })
  const before=mind(w,p)
  const deltaOf={
    scared:p.scaredUntil-w.time,
    loss:p.lossUntil-w.time,
    jealous:p.jealousUntil-w.time,
    support:p.supportUntil-w.time,
    company:w.time-p.lastCompany,
    arrival:w.time-p.arrival
  }
  syncTime(w,Date.parse('2026-10-25T14:00Z'),false)
  assert.equal(p.scaredUntil-w.time,deltaOf.scared)
  assert.equal(p.lossUntil-w.time,deltaOf.loss)
  assert.equal(p.jealousUntil-w.time,deltaOf.jealous)
  assert.equal(p.supportUntil-w.time,deltaOf.support)
  assert.equal(w.time-p.lastCompany,deltaOf.company)
  assert.equal(w.time-p.arrival,deltaOf.arrival)
  assert.equal(mind(w,p).fear,before.fear)
  assert.equal(clock(w.time),'15:00')
})

test('walk no llama a finish ni altera el estado en los paseos',()=>{
  const w=newWorld(5102,600)
  const p=w.people[0]
  Object.assign(p,{action:5,route:[],wait:0,shop:null,full:80,energy:80,mood:55})
  const food=w.food,gold=w.gold,mem=p.memories.length
  for(let i=0;i<50;i++)walk(w,4)
  assert.equal(p.action,5)
  assert.equal(p.mood,55)
  assert.equal(w.food,food)
  assert.equal(w.gold,gold)
  assert.equal(p.memories.length,mem)
})

test('Herencia por afinidad, tienda solo a adultos, prisión limpia agenda y no registra descanso',()=>{
  const w=newWorld(5102,600)
  const victimIdx=incident(structuredClone(w),'Asesinato').victim
  const p=w.people[victimIdx]
  const others=w.people.filter(q=>q.id!==p.id)
  const minor=others[0],adultBest=others[1],adultLow=others[2]
  delete p.partner;p.children=[]
  minor.age=10;minor.parents=[]
  adultBest.age=30;adultLow.age=30
  p.friends={[adultLow.id]:20,[adultBest.id]:95}
  w.shops[0].owner=p.id
  w.homes[p.address].owner=p.id
  const coins=adultBest.coins+p.coins
  incident(w,'Asesinato')
  assert.equal(adultBest.coins,coins)
  assert.equal(w.shops[0].owner,adultBest.id)

  const w2=newWorld(5102,600)
  const c2=incident(w2,'Robo')
  const culprit=w2.people[c2.culprit]
  culprit.agenda={action:3,until:w2.time+100,pending:true}
  culprit.meet=w2.time+100
  culprit.shop=0
  culprit.idea='Hola'
  w2.dialogues=[{a:culprit.id,b:c2.witness,node:culprit.node,subject:'¿?',answer:'!',until:w2.time+100}]
  investigate(w2,c2,0);investigate(w2,c2,1)
  judge(w2,c2,culprit.id)
  assert.equal(culprit.agenda,undefined)
  assert.equal(culprit.meet,undefined)
  assert.equal(culprit.shop,null)
  assert.equal(culprit.idea,'')
  assert.equal(w2.dialogues.length,0)
  w2.security=0
  w2.time=culprit.jail-1
  tick(w2,true)
  assert.equal(culprit.jail,undefined)
  assert.equal(culprit.memories.some(([,txt])=>txt==='Descansé en casa.'),false)
  assert.ok(population(w2)>=11)
})

test('Las rutas rechazan cuerpos stream/chunked sin content-length que exceden el límite',async()=>{
  const bigConsejo=JSON.stringify({city:[1,12,100,100,100,12,0,0],people:[],pad:'a'.repeat(13000)})
  const res1=await consejo(chunkedRequest('http://localhost/api/consejo',bigConsejo))
  assert.equal(res1.status,400)
  const bigGemini=JSON.stringify({kind:'round',info:'x',people:['a'.repeat(17000)]})
  const res2=await consult(chunkedRequest('http://localhost/api/gemini',bigGemini,authHeaders),{env,lock:async()=>({spent:0}),send:async()=>{throw Error('No debe llamar')}})
  assert.equal(res2.status,400)
})

test('Gemini acepta resultados parciales, trunca líneas largas y valida historial de chat',async()=>{
  const w=newWorld(5102,600),list=batch(w),data={kind:'round',...snapshot(w,list)}
  const longLine='a'.repeat(240)
  const scene={plans:Array.from({length:6},()=>({action:3,party:1,line:longLine})),
    a:0,b:1,question:'q'.repeat(300),answer:'r'.repeat(300)}
  const unpacked=unpack(modelResponse(JSON.stringify(scene)),6,false)
  assert.equal(unpacked.plans[0][2].length,180)
  assert.equal(unpacked.dialogue.question.length,240)
  assert.equal(unpacked.dialogue.answer.length,240)
  assert.equal(unpack(modelResponse('z'.repeat(950)),1,true).line.length,800)

  let call=0
  const send=async()=>{
    call++
    if(call===1)return Response.json(modelResponse(JSON.stringify(scene)))
    return new Response('err',{status:500})
  }
  const res=await consult(new Request('http://localhost/api/gemini',{method:'POST',headers:authHeaders,body:JSON.stringify(data)}),
    {env,lock:async()=>({spent:500}),send})
  assert.equal(res.status,200)
  const {groups}=await res.json()
  assert.equal(groups.length,2)
  assert.equal(groups.filter(Boolean).length,1)
  accept(w,list,groups)
  assert.equal(w.geminiRounds,1)

  const chatData={kind:'chat',...snapshot(w,[w.people[0]]),message:'¿Sigues aquí?',
    history:[{message:'Hola',answer:'¡Buenas!'}]}
  let seenInput
  const chatRes=await consult(new Request('http://localhost/api/gemini',{method:'POST',headers:authHeaders,body:JSON.stringify(chatData)}),
    {env,lock:async()=>({spent:100}),send:async(u,{body})=>{seenInput=JSON.parse(JSON.parse(body).input);return Response.json(modelResponse('Claro.'))}})
  assert.equal(chatRes.status,200)
  assert.deepEqual(seenInput.historial,chatData.history)

  const badHistory={...chatData,history:[{message:'1',answer:'1'},{message:'2',answer:'2'},{message:'3',answer:'3'},{message:'4',answer:'4'}]}
  const badRes=await consult(new Request('http://localhost/api/gemini',{method:'POST',headers:authHeaders,body:JSON.stringify(badHistory)}),
    {env,lock:async()=>({spent:100}),send:async()=>{throw Error('No debe llamar')}})
  assert.equal(badRes.status,400)
})

test('diario valida CRON_SECRET y devuelve 503 si falla el almacén',async()=>{
  const prevSecret=process.env.CRON_SECRET
  process.env.CRON_SECRET='secreto-cron-prueba'
  try{
    assert.equal((await diario(new Request('https://example.com/api/diario'))).status,401)
    assert.equal((await diario(new Request('https://example.com/api/diario',{headers:{authorization:'Bearer otro'}}))).status,401)
    assert.equal((await diario(new Request('https://example.com/api/diario',{headers:{authorization:'Bearer secreto-cron-prueba'}}))).status,503)
  }finally{
    if(prevSecret===undefined)delete process.env.CRON_SECRET
    else process.env.CRON_SECRET=prevSecret
  }
})

test('village no falla en lectura ante conflicto ETag y api/villa rechaza preview',async()=>{
  const start=Date.parse('2026-12-20T09:00:00Z')
  const saved=found(start)
  const store={
    async get(){return {statusCode:200,stream:JSON.stringify(saved),blob:{etag:'v1'}}},
    async put(){throw Error('ETag conflict')}
  }
  const res=await village(start+3*86400000,false,store)
  assert.ok(res.syncedAt>saved.syncedAt)

  await assert.rejects(()=>village(start+3*86400000,true,store))

  const prevEnv=process.env.VERCEL_ENV
  process.env.VERCEL_ENV='preview'
  try{
    assert.equal((await villaApi()).status,503)
  }finally{
    if(prevEnv===undefined)delete process.env.VERCEL_ENV
    else process.env.VERCEL_ENV=prevEnv
  }
})
