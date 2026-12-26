import {socialMemory} from './convivencia.js'
import {temperature} from './invierno.js'
import {weather,profileOf} from './realismo.js'
import {activePlots,dramaLabels} from './drama.js'
import {mind} from './mente.js'
import {awake,goals,parties,record,population} from './sociedad.js'
import {jobs,traits,day,clock,structures} from './mundo.js'

export const interval=30*60*1000

// Una única escena por ronda. Primero se reúnen los protagonistas de una
// historia reciente y las demás plazas rotan por tiempo sin participar.
function focus(w,people){
  const ids=new Set(people.map(p=>p.id))
  return activePlots(w).find(pl=>w.time-pl.updated<720&&pl.cast.slice(0,2).every(id=>ids.has(id)))
}
export function sceneBatch(w){
  const free=w.people.filter(p=>awake(w,p)&&!p.trip&&!(p.sickUntil>w.time)&&
    !(p.meet>w.time)&&!(p.drama?.until>w.time)&&!(p.agenda?.pending&&p.agenda.until>w.time))
  if(free.length<2)return []
  free.sort((a,b)=>(a.lastScene??-1)-(b.lastScene??-1)||a.id-b.id)
  const scene=focus(w,free)
  const cast=scene?free.filter(p=>scene.cast.slice(0,3).includes(p.id)):[]
  return [...new Set([...cast,...free])].slice(0,6)
}
export function snapshot(w,people){
  const mark=w.playerMarks?.[0],scene=focus(w,people)
  const plot=scene?('En curso: '+scene.title+'. '+scene.summary).slice(0,110):''
  const info=['Día '+day(w),clock(w.time),`Navidad, ${weather(w).label}, ${temperature(w.time)} °C y ${w.wood} de madera`,population(w)+' habitantes',w.food+' raciones',
    w.gold+' monedas públicas',w.current?'Obra: '+structures[w.current.type][0]:'Sin obra',
    w.cases.filter(c=>c.status==='Abierto').length+' casos abiertos',mark?'Reciente: '+mark.text.slice(0,70):'',plot].filter(Boolean).join(', ').slice(0,320)
  return {info,people:people.map(p=>{
    const partner=w.people[p.partner],prof=profileOf(p)
    const grudgeId=p.grudges&&Object.keys(p.grudges)[0]
    const favorId=p.favors&&Object.keys(p.favors)[0]
    const rival=p.rival!=null&&w.people[p.rival]
    const flirt=p.flirt!=null&&p.flirtUntil>w.time&&w.people[p.flirt]
    const home=w.homes[p.address]
    const mate=home?.occupants.map(id=>w.people[id]).find(q=>q&&q.id!==p.id&&!q.dead&&q.age>=18)
    const known=p.known?.find(k=>k.about!==p.id&&w.people[k.about])
    const dramaPlan=p.drama?.until>w.time?dramaLabels[p.drama.kind]+'→'+(w.people[p.drama.target]?.name||''):''
    const lastSaid=(w.talks||[]).find(t=>t.a===p.id)?.subject?.slice(0,36)||''
    const memory=p.book[0]?.[1]||p.memories[0]?.[1]||''
    return [p.name,p.age+' años',jobs[p.job],traits[p.trait],prof.socialLabel+', habla '+prof.voiceStyle,mind(w,p).label,
      socialMemory(w,p),
      grudgeId!=null&&w.people[grudgeId]?'rencor '+w.people[grudgeId].name+': '+String(p.grudges[grudgeId]).slice(0,40):'',
      partner?'pareja '+partner.name:'',
      p.sickUntil>w.time?'resfriado':'',p.courting!=null?'corteja a '+(w.people[p.courting]?.name||''):'',
      flirt?'tontea con '+flirt.name:'',dramaPlan?'plan '+dramaPlan:'',
      mate?'casa con '+mate.name:'',rival?'rival '+rival.name:'',
      goals[p.goal],parties[p.party],
      p.coins+' monedas','sac/ene/án '+[p.full,p.energy,p.mood].join('/'),
      p.cold>=25?'frío '+p.cold+'%':'',home?.heat?'casa cálida':'casa sin leña',
      favorId!=null&&w.people[favorId]?'favor a '+w.people[favorId].name:'',
      known?'sabe secreto de '+w.people[known.about].name:'',
      lastSaid?'ya dijo «'+lastSaid+'»':'',
      p.reflections?.[0]?'Opinión: '+p.reflections[0].slice(0,48):'',
      p.secret?'Secreto: '+p.secret.slice(0,44):'',
      'Recuerdo: '+memory.slice(0,56)].filter(Boolean).join(' · ').slice(0,420)
  })}
}
export function batch(w){
  const list=w.people.filter(p=>awake(w,p))
  const start=(w.offset||0)%Math.max(1,list.length)
  return list.slice(start).concat(list.slice(0,start)).slice(0,12)
}
export function accept(w,group,results){
  const until=w.time+30
  w.dialogues=[]
  results.forEach((result,j)=>{
    if(!result)return
    const {plans,dialogue}=result
    const part=group.slice(j*6,j*6+6)
    plans.forEach(([action,party,line],i)=>{
      const p=part[i]
      if(!p||!awake(w,p))return
      p.lastScene=w.time
      p.agenda={action:action===4&&!w.current?0:action,until,pending:true}
      p.party=party;p.idea=line;p.plan=null
      record(w,p,'«'+line+'»')
    })
    if(!dialogue)return
    const a=part[dialogue.a],b=part[dialogue.b]
    if(!awake(w,a)||!awake(w,b))return
    w.dialogues.push({a:a.id,b:b.id,node:a.node,subject:dialogue.question,answer:dialogue.answer,until,
      ...(dialogue.followup?{reply:dialogue.followup}:{}),
      ...(dialogue.tone?{tone:dialogue.tone}:{})})
    // Después del plan individual, se buscan en un punto común.
    a.meet=b.meet=until
  })
  w.offset=(w.offset||0)+group.length
  w.geminiRounds=(w.geminiRounds||0)+1
  w.lastGemini=w.time
}
export function forgetPlans(w){
  w.dialogues=[]
  for(const p of w.people){
    if(p.agenda)p.idea=''
    delete p.agenda;delete p.meet
  }
}
