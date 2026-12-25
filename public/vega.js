import {nearest,path} from './calles.js'
import {news,record,awake} from './sociedad.js'
import {advanceBoard,gainXp} from './vida.js'

export const places=[
  ['Laguna Azul',2330,365,3,'Pesca de orilla','Pescar aporta raciones. Los pescadores con experiencia consiguen más.'],
  ['Pinar de las Moras',1770,330,4,'Recolección','Los vecinos reúnen leña y frutos. El bosque necesita tiempo para recuperarse.'],
  ['Taller del Roble',1840,743,7,'Aprendizaje','Los aprendices fabrican herramientas. Con ellas se pesca mejor y se recoge más leña.'],
  ['Invernadero',2020,333,3,'Cultivo','Una persona siembra, otra puede regar y la cosecha se recoge horas después.'],
  ['Quiosco de música',2260,755,5,'Conciertos','Al atardecer los vecinos se reúnen para tocar juntos. Hacer música mejora el ánimo y la amistad.']
].map(([name,x,y,icon,activity,desc],id)=>({name,x,y,id,node:nearest(x,y),icon,activity,desc}))
export const stages=['Replanteo','Cimientos','Estructura','Cubierta','Acabados','Abierto']
export const shifts=32,interval=60
export const progress=(w,id)=>id<2?shifts:w.vega.lots[id-2].work
export const stage=(w,id)=>Math.ceil(progress(w,id)*4/shifts)+(progress(w,id)===shifts?1:0)
export const activeSite=w=>places.slice(2).find(l=>progress(w,l.id)<shifts)
export const present=(w,i)=>w.people.filter(p=>awake(w,p)&&p.trip?.id===i)
const actions=['Pescando','Recogiendo leña','Aprendiendo el oficio','Cuidando las plantas','Tocando música']
export function tripStatus(p){
  const {id,build}=p.trip
  return p.route.length?'En camino · '+places[id].name:build?'Construyendo · '+places[id].name:actions[id]
}
export function initVega(w){
  if(w.vega)return
  w.vega={lots:[2,3,4].map(()=>({work:0,builders:{}})),visits:[0,0,0,0,0],tools:0,
    nextBuild:0,nextVisit:0,turn:0,concert:-1,crop:0,ripe:0,log:[],last:[0,0,0,0,0]}
}
function note(w,p,id,msg,announce=false){
  const v=w.vega
  record(w,p,msg)
  const text=p.name+' · '+msg
  v.log.unshift({time:w.time,who:p.id,id,text})
  v.log.length=Math.min(40,v.log.length)
  if(announce||(id<2&&v.visits[id]===1)||w.time-v.last[id]>=240){
    news(w,places[id].icon,text,p.id,'vega')
    v.last[id]=w.time
  }
}
// El viaje ocupa la siguiente franja libre del vecino. El reloj por sí solo
// nunca produce materiales, visitas ni turnos de obra.
export function excursion(w,p){
  const t=w.time%1440,v=w.vega
  if(!v||!awake(w,p)||p.trip||t<420||t>=1260||p.full<33||p.energy<33||p.cold>=48||p.scaredUntil>w.time||
    p.agenda?.pending&&p.agenda.until>w.time||p.meet>w.time||p.nextTrip>w.time||p.drama?.until>w.time)return false
  const site=activeSite(w)
  const busy=w.people.filter(q=>q.trip&&awake(w,q))
  if(busy.length>=Math.min(5,Math.ceil(w.people.filter(q=>awake(w,q)).length/2)))return false
  let id,build=false
  if(site&&t<1170&&w.time>=v.nextBuild&&!busy.some(q=>q.trip.build)&&canBuild(w,site.id)){
    id=site.id;build=true
  }else if(!site&&t>=1080&&t<1200&&v.concert!==Math.floor(w.time/1440)&&busy.filter(q=>q.trip.id===4).length<3){
    id=4
  }else{
    if(v.nextVisit>w.time)return false
    const open=places.slice(0,4).filter(l=>progress(w,l.id)===shifts&&!busy.some(q=>q.trip.id===l.id)&&
      !(l.id===3&&v.crop===2&&w.time<v.ripe)&&!(l.id===2&&v.tools>=8)&&
      !(l.id===1&&v.regrow>w.time))
    if(!open.length)return false
    id=(w.wood<24&&open.find(l=>l.id===1)||open[v.turn++%open.length]).id
    v.nextVisit=w.time+23
  }
  p.trip={id,build};p.action=build?4:id===4?3:0
  p.source=null;p.shop=null;p.firewood=false;p.idea='';delete p.site
  p.route=path(p.node,places[id].node)
  p.wait=build?34:id===4?40:19
  p.nextTrip=w.time+115
  return true
}
export function canBuild(w,id){
  return progress(w,id)%8!==0||(w.wood>=w.homes.filter(h=>h.occupants.length).length+6&&w.gold>=12)
}
export function finishTrip(w,p){
  const {build,id}=p.trip,v=w.vega,l=places[id]
  delete p.trip
  if(!l||p.route.length||p.node!==l.node||p.wait>0||!awake(w,p))return
  p.energy=Math.max(0,p.energy-4)
  if(build){
    if(activeSite(w)?.id!==id||!canBuild(w,id)||w.time<v.nextBuild)return
    const q=v.lots[id-2]
    if(q.work%8===0){w.wood-=6;w.gold-=12}
    q.work++;q.builders[p.id]=(q.builders[p.id]||0)+1
    advanceBoard(w,'build',1)
    v.nextBuild=w.time+interval
    if(q.work===shifts){
      q.end=w.time
      note(w,p,id,'¡Inauguramos '+l.name+'! Ya se puede participar en '+l.activity.toLowerCase()+'.',true)
    }else note(w,p,id,l.name+' · '+stages[stage(w,id)]+' · Turno '+q.work+' de '+shifts+'.',q.work%8===1)
    return
  }
  if(progress(w,id)!==shifts)return
  if(id!==4)v.visits[id]++
  const tool=v.tools>0&&id<2
  if(tool)v.tools--
  if(id<4)gainXp(w,p,null,1)
  if(id===0){
    p.fishing=(p.fishing||0)+1
    const catchSize=1+Number(p.job===3||p.fishing>=4)+Number(tool)
    w.food+=catchSize
    advanceBoard(w,'food',catchSize)
    note(w,p,id,'Pesqué en la laguna y traje '+(catchSize===1?'una ración.':catchSize+' raciones.'))
  }else if(id===1){
    const logs=tool?5:3
    w.wood+=logs;w.food++;v.regrow=w.time+55
    advanceBoard(w,'wood',logs)
    note(w,p,id,'Recogí '+logs+' de madera y una ración de moras.')
  }else if(id===2){
    p.lessons=(p.lessons||0)+1
    const made=p.lessons>=3?2:1
    v.tools+=made
    advanceBoard(w,'tools',made)
    note(w,p,id,'Completé la lección '+p.lessons+' y fabriqué '+(made===1?'una herramienta.':'dos herramientas.'))
  }else if(id===3){
    if(!v.crop){v.crop=1;note(w,p,id,'Sembré hortalizas. Hace falta regarlas.')}
    else if(v.crop===1){v.crop=2;v.ripe=w.time+240;note(w,p,id,'Regué los brotes. Madurarán en cuatro horas.')}
    else if(w.time>=v.ripe){v.crop=0;w.food+=12;advanceBoard(w,'food',12);note(w,p,id,'Recogí 12 raciones del invernadero.',true)}
  }else{
    const group=present(w,4).filter(q=>!q.route.length&&q.node===l.node)
    if(!group.length||v.concert===Math.floor(w.time/1440))return
    v.visits[4]++
    v.concert=Math.floor(w.time/1440)
    for(const a of [p,...group]){
      a.mood=Math.min(100,a.mood+14)
      for(const b of [p,...group])if(b!==a)a.friends[b.id]=Math.min(100,(a.friends[b.id]||0)+8)
    }
    note(w,p,id,'Di un concierto con '+group.map(q=>q.name).join(' y ')+'.',true)
  }
}
