import test from 'node:test'
import assert from 'node:assert/strict'
import {newWorld} from '../public/mundo.js'
import {news,incident,judge} from '../public/sociedad.js'
import {upsertPlot,resolvePlot} from '../public/drama.js'
import {buildRecap} from '../public/vida.js'

const summary=(w,since=599)=>buildRecap(w,since,w.time-since).highlights

test('Una ausencia tranquila no rescata sucesos anteriores ni inventa destacados',()=>{
  const w=newWorld(5102,600)
  news(w,5,'Alba y Nil se casaron.',0)
  w.time+=60
  news(w,8,'Pesqué dos raciones.',3,'vega')
  assert.deepEqual(summary(w,600),[])
})

test('Un asesinato, la muerte de la víctima y la sentencia ocupan una sola tarjeta',()=>{
  const w=newWorld(5102,600)
  const c=incident(w,'Asesinato')
  const opened=summary(w)
  assert.equal(opened.length,1)
  assert.ok(!opened[0].cast.includes(c.culprit))
  w.time+=100
  c.clues=[0,1,2]
  judge(w,c,c.culprit)
  for(let i=0;i<100;i++)news(w,9,'Una compra más '+i)
  const cards=summary(w)
  assert.equal(cards.length,1)
  assert.match(cards[0].title,/Asesinato/)
  assert.match(cards[0].text,/cerrado/)
  assert.equal(cards[0].link,'case:'+c.id)
})

test('La tregua reemplaza a la bronca incluso después de desaparecer del panel de tramas',()=>{
  const w=newWorld(5102,600)
  upsertPlot(w,{kind:'clash',title:'Bronca',summary:'Impagos',cast:[1,2]})
  w.time++
  resolvePlot(w,'clash',[2,1],'Hicieron las paces.')
  w.drama.plots=[]
  const cards=summary(w)
  assert.equal(cards.length,1)
  assert.equal(cards[0].label,'Reconciliación')
  assert.equal(cards[0].title,'Hicieron las paces.')
})

test('Se eligen tres historias distintas y una ruptura pesa más que una compra posterior',()=>{
  const w=newWorld(5102,600)
  upsertPlot(w,{kind:'breakup',title:'Ruptura',summary:'Se separaron.',cast:[0,1],heat:78})
  for(let i=2;i<9;i++){
    w.time++
    news(w,9,'Vecino '+i+' abrió una tienda.',i,'shop:'+i)
  }
  news(w,8,'Comida en la plaza.',2,'confirm')
  const result=summary(w)
  assert.equal(result.length,3)
  assert.equal(result[0].label,'Ruptura')
  assert.equal(new Set(result.map(x=>x.key)).size,3)
  assert.ok(!result.some(x=>x.link==='confirm'))
})
