import {initVega,excursion,finishTrip,tripStatus} from './vega.js'
import {initVida,vidaTick,walkVisitor,boardBoost,advanceBoard,gainXp,rankOf,childStep,festival} from './vida.js'
import {initRealismo,realismoTick,socialExchange,deliverCare,weather} from './realismo.js'
import {initDrama,dramaTick,dramaGoal,resolveDramaEncounter,clearDrama} from './drama.js'
import {prepare,winterMinute,needWarmth,storm,soup} from './invierno.js'
import {mind} from './mente.js'
import {resting,syncMadrid} from './reloj.js'
import {upgrade,settle,active,awake,resident,population,chat,buy,wage,destination,openProject,council,encounter,societyTick,news,record} from './sociedad.js'
import {barrios,barrio,points,path,links,local,nearest,distance} from './calles.js'

export const jobs=['Agricultura','Panadería','Carpintería','Pesca','Comercio','Albañilería','Herrería','Música']
export const traits=['Solidaridad','Ambición','Pragmatismo','Idealismo']
export const actions=['Trabajando','Comiendo','Descansando','Conversando','Construyendo','De paseo']
export const moving=['Camino del trabajo','Buscando comida','Volviendo a casa','Buscando compañía','Camino de la obra','De paseo']
export const policies=[
  ['Comedores públicos','Cada ración sacia más y la ciudad paga una moneda por comida.',3],
  ['Comercio libre','El comercio aporta tres monedas adicionales por jornada de trabajo.',9],
  ['Vivienda asequible','El coste de las nuevas obras baja un 25 % en oro y madera.',11],
  ['Jardines abiertos','Los paseos recuperan 12 puntos más de ánimo.',5]
]
export const structures=[
  ['Granero','Produce 24 raciones cada mañana.',130,52],
  ['Aserradero','Produce 20 de madera cada mañana.',155,40],
  ['Puesto de fruta','Abre un comercio que vive de sus ventas.',115,50],
  ['Casa vecinal','Ofrece espacio para familias y nuevos vecinos.',185,65],
  ['Pabellón','Mejora el ánimo de los vecinos cada mañana.',160,43]
]
export const sites=[
  [614,777],[316,297],[1022,228],[1065,936],[516,163],[1310,257]
].map(([x,y])=>({x,y,node:nearest(x,y),district:barrio(x,y)}))
const names=['Alba Vera Luna Sara Lucía Nerea Clara Alma Iria Maia Noa Ada','Leo Hugo Bruno Iván Joel Mateo Nico Lucas Saúl Pablo Teo Biel',
'Inés Rosa Julia Abril Lola Eva Lara Cora Ana Diana Olga Lía','Darío Eric Martín Alex Simón Diego Iago Lino Fabio Gael Abel Manu',
'Tomás Mateo Abel Blas Pedro Julián Enzo René Félix David Roque Eloy','Olivia Elia Alma Irene Eva Lara Mar Abril Mía Nuria Ariadna Aurora',
'Zoe Sara Carla Lia Vega Vera Alba Yara Lupe Amaya Emma Luz','Nil Kai Luca Marco Luis Pol Marc Raúl Álex Alex Max Elías',
'Violeta Flavia Emma Lila Irene Sofía Bea Julia Candela Ana Mía Leire','Jaime Nico Dani Jorge Hugo Izan Ariel Juan Gael Axel Otto Jan',
'Celeste Valeria Mara Ruth Berta Rocío Elia Alicia Irene Julia Amelia Elena','Óscar Borja Félix César Pau Mario Antón Alonso Álvaro Ismael Bruno Víctor',
'Merlín Arán León Darío César Simón Leo Isidro Félix Juan Blas Alejo','Mila Ona Frida Rosa Luna Nora Adela Lía Rita Diana Iris Elisa',
'Elena Amira Gala Inés Alba Eva Nora Noemí Noa Carlota Ada Elisa','Dani Abel Félix Mario Luis Raúl Isaac Sergio Jon Iván Héctor Álvaro'].map(s=>s.split(' '))
const families='Vega Robles Pardo Ríos León Prado Sanz Vela Mora Peña Rey Sierra Ramos Cano Gil Valle Lobo Vidal Soler Torres Rivera Castro Marín Santos'.split(' ')
const limit=n=>Math.max(0,Math.min(100,n))
export const day=w=>1+Math.floor(w.time/1440)
export const clock=t=>[Math.floor(t/60)%24,t%60].map(n=>String(n).padStart(2,'0')).join(':')
export const now=p=>p.bed==='asleep'?'Durmiendo en casa':p.bed?'De vuelta para dormir':p.trip?tripStatus(p):p.action===2&&p.cold>=35?(p.route.length?'Buscando refugio':'Entrando en calor'):p.action===0&&p.job===2&&p.firewood?'Preparando leña':p.route.length ? moving[p.action] : actions[p.action]
const rand=w=>(w.seed=(Math.imul(w.seed,1664525)+1013904223)>>>0)/4294967296
const pick=(w,a)=>a[Math.floor(rand(w)*a.length)]
export function peopleAt(w,b) {return w.people.filter(p=>resident(p)&&barrio(p.x,p.y)===b)}
function log(w,icon,text,who=null,amount=0) {
  w.events.unshift({time:w.time,icon,text,who,amount})
  if(w.events.length>100) w.events.pop()
}
function memory(w,p,text) {
  p.memories.unshift([w.time,text])
  p.memories.length=Math.min(12,p.memories.length)
}
function citizen(w,homeDistrict,home) {
  const id=w.people.length, avatar=(id*7)%16
  const name=names[avatar][Math.floor(id/16)%12]
  let familyIndex=id*5+Math.floor(id/16)
  let last=families[familyIndex%families.length]
  while(w.people.some(p=>p.name===name&&p.last===last)) last=families[++familyIndex%families.length]
  const job=(avatar===5?1:avatar===2?0:avatar===3?6:avatar===11?2:Math.floor(rand(w)*8))
  const node=home??pick(w,local[homeDistrict])
  const p={id,name,last,avatar,job,trait:Math.floor(rand(w)*4),home:node,node,
    x:points[node][0],y:points[node][1],side:rand(w)*7-3.5,pace:3.5+rand(w)*2.8,
    full:Math.floor(43+rand(w)*57),energy:Math.floor(48+rand(w)*52),mood:Math.floor(56+rand(w)*44),
    party:Math.floor(rand(w)*4),friends:{},memories:[],action:5,route:[],wait:0,walking:0,plan:null,idea:'',planTime:-1}
  w.people.push(p)
  return p
}
export function newWorld(seed=5102,minute=590) {
  const w={version:5,seed,time:minute,food:280,wood:174,gold:1240,people:[],events:[],history:[],
    policy:4,mayor:0,projects:[],current:null,lastVote:-1440,modelPlans:0,executed:0,debates:[]}
  for(let n=0;n<3;n++) for(let b=0;b<4;b++) {
    const p=citizen(w,b)
    p.route=[pick(w,links[p.node])]
    p.wait=1+p.id%3
  }
  w.mayor=8
  upgrade(w)
  startProject(w)
  prepare(w)
  alignSleep(w)
  for(const p of w.people)if(!p.bed&&p.id%3!==0)decide(w,p)
  encounter(w)
  initVega(w)
  initVida(w)
  initRealismo(w)
  initDrama(w)
  return w
}
export function createCitizen(w,{area=1,addr,name,last,avatar,job,trait,age,coins,goal,honesty,temper,party,story,secret}={}){
  if(population(w)>=60||w.people.length>=300||!local[area])return
  const h=addr==null?w.homes.find(h=>barrio(h.x)===area&&h.occupants.length<9):w.homes[addr]
  if(!h||h.occupants.length>=9)return
  const p=settle(w,citizen(w,area),area,h.id)
  const clean=(s,max)=>String(s||'').replace(/[<>&"{}\\]/g,'').trim().slice(0,max)
  if(name){p.name=clean(name,18)||p.name;p.last=clean(last,20)||p.last}
  for(const [k,max] of Object.entries({avatar:15,job:7,trait:3,age:90,coins:9999,goal:4,honesty:100,temper:100,party:3})){
    const val=({avatar,job,trait,age,coins,goal,honesty,temper,party})[k]
    if(Number.isInteger(val)&&val>=0&&val<=max)p[k]=val
  }
  p.node=p.home;[p.x,p.y]=points[p.home]
  p.story=clean(story,170);p.secret=clean(secret,90)
  sleepRoutine(w,p,true)
  prepare(w)
  record(w,p,'Llegué a Monteclaro.')
  if(name)news(w,0,p.name+' se instaló en la ciudad.',p.id)
  return p
}
export function cloudInput(w,list=w.people) {
  return {city:[day(w),Math.floor(w.time/60)%24,...[w.food,w.wood,w.gold].map(v=>Math.min(v,999999)),population(w),w.policy,+!!w.current],
    people:list.map(p=>[p.job,p.trait,p.full,p.energy,p.mood,p.party,p.action])}
}
export function applyCloud(w,plans,ids,model,idea) {
  if(!Array.isArray(plans)||plans.length!==ids.length) return
  plans.forEach(([action,party],i)=>{
    const p=w.people[ids[i]]
    if(!p||!awake(w,p)||p.agenda?.pending&&p.agenda.until>w.time)return
    p.plan=action
    if(!(p.agenda?.until>w.time))p.party=party
    p.planTime=w.time
    p.model=model
    if(i===0 && idea) {p.idea=idea;memory(w,p,'«'+idea+'»')}
  })
  w.modelPlans+=ids.length
}

function near(w,p) {
  const choices=local[barrio(p.x,p.y)].filter(i=>i!==p.node&&distance(i,p.node)<175)
  return pick(w,choices.length?choices:links[p.node])
}
function decide(w,p) {
  let a=p.plan
  if(w.time-p.planTime>=210) a=null
  const intent=p.agenda?.until>w.time?p.agenda:null
  if(intent?.pending&&intent.action===4&&!w.current)intent.action=0
  if(intent&&intent.pending){a=intent.action;p.model='Gemini 3.5 Flash-Lite'}
  const joining=p.meet>w.time&&!intent?.pending&&w.dialogues?.some(d=>[d.a,d.b].includes(p.id))
  if(joining){a=3;p.model='Gemini 3.5 Flash-Lite'}
  const proposal=a
  p.plan=null
  const emotion=mind(w,p)
  const minute=w.time%1440
  const lunch=minute>=840&&minute<930,dinner=minute>=1230&&minute<1320
  let careDest=null
  // Emergency needs and impossible actions override model suggestions.
  if(p.full<=22 && w.food) a=1
  else if(p.sickUntil>w.time) a=2
  else if(p.energy<=18||needWarmth(p)) a=2
  else if(p.job===2&&w.wood<24&&p.energy>=35)a=0
  else if((lunch||dinner)&&p.full<60&&w.food)a=1
  else if(!p.drama&&!intent?.pending&&a!==3&&excursion(w,p))return
  else if(emotion.need!=null&&p.action!==emotion.need)a=emotion.need
  else if(a===null&&emotion.ambition>=70&&p.action!==0)a=0
  else if(a===null) {
    const nudge=boardBoost(w,p)
    if(nudge!=null&&rand(w)<.55) a=nudge
    else if(p.full<46 && w.food) a=1
    else if(w.current && (p.job===5 || rand(w)<.045)) a=4
    else a=pick(w,[0,0,0,3,5,p.mood<65?3:5])
  }
  if(p.energy>=40&&p.full>=40&&!(p.sickUntil>w.time)&&!needWarmth(p)&&emotion.fear<=48&&!joining){
    const sick=[p.partner,...Object.keys(p.friends).filter(id=>p.friends[id]>=45).map(Number)]
      .map(id=>w.people[id]).find(q=>q&&!q.dead&&q.sickUntil>w.time&&!q.bed&&q.node===q.home)
    if(sick){p.careFor=sick.id;a=3;careDest=sick.home}
    else delete p.careFor
  }else delete p.careFor
  const dm=!intent?.pending&&!joining&&p.full>22&&p.energy>18&&!(p.sickUntil>w.time)&&!needWarmth(p)&&emotion.fear<=48&&careDest==null?dramaGoal(w,p):null
  if(dm)a=dm.action
  if(a===4 && !w.current || a===1 && !w.food) a=0
  if(a===2&&p.energy>=80&&emotion.fear<=48&&!needWarmth(p)&&!(p.sickUntil>w.time))a=5
  if(a===5&&!dm&&((storm(w.time)&&p.cold>=35)||(weather(w).bad&&p.cold>=25)))a=2
  p.source=!dm&&a===proposal?p.model:null
  if(p.source){
    if(joining)delete p.meet
    w.executed++
    if(intent?.pending){
      intent.pending=false
      w.geminiActions=(w.geminiActions||0)+1
    }
  }
  p.firewood=a===0&&p.job===2&&w.wood<24
  p.action=a
  let dest=near(w,p)
  if(a===2) dest=p.home
  if(a===4) {p.site=w.current.site;dest=sites[p.site].node}
  if(a===0 && rand(w)<.35) dest=pick(w,local[[0,1,0,3,2,1,2,1][p.job]])
  if(a===3 || a===1) {
    // Prefer a nearby shared meal or conversation over an empty destination.
    const options=w.people.filter(q=>q!==p && awake(w,q) && q.action===a && distance(p.node,q.node)<110)
    const other=pick(w,options)
    if(other) {
      const meeting=other.route.at(-1)??other.node
      if(distance(p.node,meeting)<155) dest=meeting
    }
  }
  dest=dm?.dest??careDest??destination(w,p,a,dest)
  if(a===3&&careDest==null&&!dm&&!joining&&emotion.need===3){
    const friend=w.people[p.partner]??w.people.find(q=>q!==p&&awake(w,q)&&!q.route.length)
    if(friend&&awake(w,friend))dest=friend.route.at(-1)??friend.node
  }
  if(a===5&&p.together!=null){
    const buddy=w.people[p.together]
    if(buddy&&awake(w,buddy)&&buddy.action===5&&buddy.route.length&&Math.hypot(p.x-buddy.x,p.y-buddy.y)<120){
      dest=buddy.route.at(-1)
    }else delete p.together
  }else if(a!==5)delete p.together
  p.route=path(p.node,dest)
  p.wait=dm?dm.wait:joining&&a===3?5:careDest!=null?6:a===2?45:a===5?1:a===3?3:a===1?12:20+Math.floor(rand(w)*20)
}
function eat(w,p,onRoad=false) {
  const subsidy=w.policy===0&&w.gold>0
  if(subsidy) w.gold--
  if(onRoad||!buy(w,p))w.food--
  else{
    advanceBoard(w,'trade',1)
    if(festival(w).id==='market'&&festival(w).active)p.mood=limit(p.mood+2)
  }
  p.full=limit(p.full+(subsidy?72:54))
  memory(w,p,(onRoad?'Tomé una ración de viaje en ':'Comí en ')+barrios[barrio(p.x,p.y)][0]+'.')
}
function bond(w,p) {
  const meeting=w.dialogues?.find(d=>d.until>w.time&&[d.a,d.b].includes(p.id))
  const reach=p.drama?.target!=null?42:28
  const candidates=w.people.filter(q=>q!==p&&awake(w,q)&&!q.route.length&&Math.hypot(p.x-q.x,p.y-q.y)<(q.drama?.target===p.id?42:reach))
  const other=candidates.find(q=>p.drama?.target===q.id)??candidates.find(q=>q.drama?.target===p.id)
    ??candidates.find(q=>meeting&&[meeting.a,meeting.b].includes(q.id))??candidates[0]
  if(!other) return
  const meal=p.action===1&&other.action===1&&w.food>0&&!other.served
  if(meal) {eat(w,other);other.served=true}
  // Quien inició el encuentro habla primero, aunque llegue antes al destino.
  const scene=p.drama?.target!==other.id&&other.drama?.target!==p.id&&meeting&&[meeting.a,meeting.b].includes(other.id)?meeting:null
  const reverse=scene?scene.a===other.id:other.drama?.target===p.id&&p.drama?.target!==other.id
  const [speaker,listener]=reverse?[other,p]:[p,other]
  chat(w,speaker,listener)
  const outcome=resolveDramaEncounter(w,speaker,listener,meal,scene?.tone)
  const res=reverse?{tone:outcome.tone,deltaP:outcome.deltaQ,deltaQ:outcome.deltaP,
    moodP:outcome.moodQ,moodQ:outcome.moodP}:outcome
  p.friends[other.id]=limit((p.friends[other.id]||0)+res.deltaP)
  other.friends[p.id]=limit((other.friends[p.id]||0)+res.deltaQ)
  const sundayBonus=festival(w).id==='sunday'&&festival(w).active?4:0
  p.mood=limit(p.mood+res.moodP+sundayBonus)
  other.mood=limit(other.mood+res.moodQ+sundayBonus)
  if(res.tone==='warm'||res.tone==='reconcile')socialExchange(w,p,other)
  const changed=res.tone==='warm'&&rand(w)<.32 && p.party!==other.party
  if(changed) {
    p.party=other.party
    const area=barrios[barrio(p.x,p.y)][0]
    const line=[
      'Con '+w.food+' raciones, deberíamos poner una mesa común en '+area+'.',
      'Que el mercado de '+area+' aporte más al tesoro. Solo tenemos '+w.gold+' monedas.',
      'Ya somos '+population(w)+'. Hace falta construir más barato en '+area+'.',
      'Quiero un lugar donde charlar y descansar en '+area+'.'
    ][other.party]
    w.debates??=[]
    w.debates.unshift({time:w.time,from:other.id,to:p.id,line,party:p.party})
    w.debates.length=Math.min(12,w.debates.length)
    memory(w,p,other.name+' me convenció de apoyar «'+policies[p.party][0]+'».')
  }
  const verb=res.tone==='tension'?'discutieron en la calle.':res.tone==='gossip'?'cuchichearon en un rincón.':res.tone==='flirt'?'coquetearon.':res.tone==='scheme'?'conspiraron sobre la plaza.':res.tone==='reconcile'?'hicieron las paces.':meal?'compartieron mesa.':changed?'debatieron en la calle.':'charlaron un rato.'
  memory(w,other,(meal?'Compartí mesa con ':res.tone==='tension'?'Discutí con ':'Hablé con ')+p.name+'.')
  memory(w,p,(meal?'Compartí mesa con ':res.tone==='tension'?'Discutí con ':'Hablé con ')+other.name+'.')
  if(w.time-w.events[0]?.time>=2) log(w,meal?3:res.tone==='tension'?12:changed?12:5,p.name+' y '+other.name+' '+verb,p.id)
}
function finish(w,p) {
  if(p.trip){finishTrip(w,p);decide(w,p);return}
  if(p.careFor!=null){
    const sick=w.people[p.careFor]
    if(sick&&!sick.dead&&sick.sickUntil>w.time&&p.node===sick.home){deliverCare(w,p,sick);decide(w,p);return}
    delete p.careFor
  }
  const name=p.name
  switch(p.action) {
    case 0:{
      const portions=w.drought>w.time?1:w.food<population(w)*3?7:4
      const pay=[0,1,3].includes(p.job) ? ['food',portions,3,'consiguió '+portions+' raciones.'] :
        p.job===2 ? ['wood',4,4,'cortó 4 de madera.'] :
        ['gold',p.job===4&&w.policy===1?6:3,2,p.job===7?'tocó en la calle.':p.job===6?'forjó herramientas.':'terminó su jornada.']
      gainXp(w,p,jobs,1)
      const rank=rankOf(p).level
      const bonus=rank>=2?1:rank===1&&((p.xp||0)%2===0)?1:0
      pay[1]+=bonus
      if(pay[0]==='food')pay[3]='consiguió '+pay[1]+' raciones.'
      else if(pay[0]==='wood')pay[3]='cortó '+pay[1]+' de madera.'
      w[pay[0]]+=pay[1]
      advanceBoard(w,pay[0]==='wood'?'wood':pay[0]==='food'?'food':'trade',pay[1])
      wage(w,p)
      p.energy=limit(p.energy-5)
      memory(w,p,'Aporté '+pay[1]+({food:' raciones',wood:' de madera',gold:' monedas'})[pay[0]]+'.')
      if(rand(w)<.17 && w.time-(w.events[0]?.time||0)>=4) log(w,pay[2],name+' '+pay[3],p.id)
      break
    }
    case 1:
      if(p.served) p.served=false
      else if(w.food) {
        eat(w,p)
        bond(w,p)
      } else p.mood=limit(p.mood-8)
      break
    case 2:p.energy=limit(p.energy+62);memory(w,p,'Descansé en casa.');break
    case 3:p.mood=limit(p.mood+6);bond(w,p);advanceBoard(w,'social',1);break
    case 4:
      if(w.current&&w.current.site===p.site&&p.node===sites[p.site].node&&!(w.current.nextShift>w.time)){
        w.current.work++
        w.current.nextShift=w.time+45
        advanceBoard(w,'build',1)
        memory(w,p,'Ayudé en la obra de '+structures[w.current.type][0]+'.')
        if(w.current.work>=w.current.need) complete(w)
      }
      break
    case 5:
      if(buy(w,p)){
        advanceBoard(w,'trade',1)
        if(festival(w).id==='market'&&festival(w).active)p.mood=limit(p.mood+2)
      }
      p.mood=limit(p.mood+(w.policy===3?15:3));break
  }
  decide(w,p)
}

export function startProject(w) {
  if(w.current || w.projects.length>=sites.length) return
  const site=w.projects.length
  const votes=tally(w)
  const demand=votes.indexOf(Math.max(...votes))
  const type=w.food<population(w)*2?0:w.wood<95?1:w.gold<290?2:
    w.projects.length===0?3:pick(w,[[0,2,3,4][demand],[0,2,3,4][w.policy]??1])
  const rate=w.policy===2?.75:1, cost=structures[type]
  const gold=Math.round(cost[2]*rate), wood=Math.round(cost[3]*rate)
  if(w.wood<wood+w.homes.filter(h=>h.occupants.length).length||w.gold<gold) return
  w.wood-=wood;w.gold-=gold
  w.current={type,site,work:0,need:12,started:w.time}
  log(w,7,'Nueva obra en '+barrios[sites[site].district][0]+' · '+cost[0])
}
function complete(w) {
  const {site,type}=w.current
  w.projects.push({...w.current,...sites[site],end:w.time})
  w.current=null
  openProject(w,w.projects.at(-1))
  news(w,11,'Abre '+structures[type][0]+' en '+barrios[sites[site].district][0]+'.',null,'works')

}

export function tally(w) {
  const votes=[0,0,0,0]
  for(const p of w.people) if(active(w,p))votes[p.party]++
  return votes
}
export function vote(w) {
  if(w.time-w.lastVote<360) return
  const counts=tally(w)
  const winner=counts.indexOf(Math.max(...counts))
  const candidates=w.people.filter(p=>active(w,p)&&p.party===winner)
  if(!candidates.length)return
  const reputation=p=>p.mood+Object.keys(p.friends).length*6+p.energy*.1+p.trust*.5+(p.goal===2?14:0)
  const leader=candidates.sort((a,b)=>reputation(b)-reputation(a))[0]
  w.policy=winner;w.mayor=leader.id;w.lastVote=w.time
  w.history.unshift({time:w.time,counts,winner,leader:leader.id})
  w.history.length=Math.min(20,w.history.length)
  council(w)
  for(const p of w.people) {
    if(!active(w,p))continue
    p.mood=limit(p.mood+(p.party===winner?7:-2))
    if(p.party===winner && rand(w)<.4) p.party=p.trait
  }
}

function sleepRoutine(w,p,instant=false){
  if(!resident(p)||p.jail>w.time)return false
  if(!resting(p,w.time%1440)){
    if(p.bed){
      delete p.bed
      p.energy=100
      p.wait=0
      if(active(w,p))decide(w,p)
      return true
    }
    return false
  }
  if(!p.bed){
    delete p.trip
    p.bed='return'
    p.plan=p.source=p.shop=null;p.idea='';p.served=false
    delete p.meet;delete p.agenda;delete p.careFor;delete p.together
    clearDrama(p)
    w.dialogues=w.dialogues?.filter(d=>d.a!==p.id&&d.b!==p.id)
    p.action=2;p.wait=0
    const [x,y]=points[p.node]
    p.route=path(p.node,p.home)
    if(x!==p.x||y!==p.y)p.route.unshift(p.node)
  }
  if(instant||!p.route.length){
    p.bed='asleep'
    p.route=[];p.node=p.home;[p.x,p.y]=points[p.home]
  }
  return true
}
function alignSleep(w){
  for(const p of w.people)sleepRoutine(w,p,true)
}
export function syncTime(w,ms=Date.now(),simulate=true){
  prepare(w)
  return syncMadrid(w,ms,simulate,tick,alignSleep)
}

// El paso de los vecinos es independiente de los minutos del reloj.
export function walk(w,steps=1){
  walkVisitor(w,steps)
  for(const p of w.people){
    if(!resident(p)||p.jail>w.time||!p.route.length)continue
    let remaining=steps*p.pace
    while(p.route.length&&remaining>0){
      const [x,y]=points[p.route[0]]
      const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)
      p.walking+=Math.min(d,remaining)
      if(d<=remaining){
        p.node=p.route.shift();p.x=x;p.y=y;remaining-=d
      }else{
        p.x+=dx*remaining/d;p.y+=dy*remaining/d;break
      }
    }
    if(!p.route.length&&p.bed)p.bed='asleep'
    if(!p.route.length&&p.action===5&&p.age>=18&&p.shop==null&&p.wait>0){
      // Un paseo sigue de cruce en cruce sin generar ingresos adicionales.
      p.route=path(p.node,near(w,p))
    }
  }
}
export function tick(w,visible=false) {
  initVega(w)
  if(!visible)walk(w,210)
  w.time++
  const minute=w.time%1440
  societyTick(w,parent=>createCitizen(w,{addr:parent.address,area:barrio(parent.x)}))
  winterMinute(w,news)
  vidaTick(w,jobs)
  realismoTick(w)
  dramaTick(w)
  if(minute===1230&&w.food>=population(w)*3)soup(w,news)
  if(minute===1350)log(w,15,'Son las 22:30. Los vecinos empiezan a volver a casa.')
  if(minute===360)log(w,1,'Son las 06:00. Los primeros vecinos se despiertan.')
  if(minute===720) vote(w)
  if(minute===420) {
    for(const {type} of w.projects) {
      if(type===0) w.food+=24
      if(type===1) w.wood+=20

      if(type===4) for(const p of w.people) p.mood=limit(p.mood+3)
    }
    log(w,1,'Amanece en Monteclaro. Día '+day(w)+'.')
  }
  if(w.time%180===0) startProject(w)
  for(const p of w.people) {
    if(!resident(p))continue
    p.arrival??=w.time
    if(sleepRoutine(w,p)){
      if(p.bed==='asleep'&&w.time%4===0)p.energy=limit(p.energy+1)
      continue
    }
    if(!active(w,p)){
      if(p.age<18&&!(p.jail>w.time)){childStep(w,p);continue}
      p.action=2;p.energy=90;p.full=75
      continue
    }
    if((w.time+p.id)%10===0) {
      p.full=limit(p.full-1)
      if(p.full<=12 && w.food && p.action!==1) eat(w,p,true)
      if(p.action!==2) p.energy=limit(p.energy-1)
      if(p.full<20||p.energy<15) p.mood=limit(p.mood-1)
      if(p.full===0) p.party=0
    }
    if(!p.route.length){
      if(--p.wait<=0)finish(w,p)
    }else if(p.action===5&&p.shop==null)p.wait--
  }
  if(minute>=360&&minute<1380)encounter(w)
}

// Conserva las calles y los habitantes de las partidas previas al añadir La Vega.
export function updateTown(w){
  initVega(w)
  initVida(w)
  initRealismo(w)
  initDrama(w)
  for(const entry of [...w.events,...w.news]){
    entry.text=entry.text.replace(/^Abre el mercado de [A-Z][a-z]+\./,'Abre el mercado de Monteclaro.').replace(/^Amanece en [A-Z][a-z]+\./,'Amanece en Monteclaro.')
  }
  for(const p of w.people){
    for(const entry of p.book)if(/^Llegué a [A-Z][a-z]+\.$/.test(entry[1]))entry[1]='Llegué a Monteclaro.'
  }
  return w
}
