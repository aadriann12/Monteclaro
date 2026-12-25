import {profileOf} from './realismo.js'
import {thoughtFor,variedThought,dramaticDialogue} from './drama.js'
const clamp=n=>Math.min(100,Math.max(0,Math.round(n)))
const remaining=(until,time,duration)=>clamp(((until||0)-time)*100/duration)
const goals=[
  'Quiero llegar a fin de mes con algo ahorrado.',
  'Estoy buscando un buen local para mi tienda.',
  '¿Quién apoyaría mi candidatura en la plaza?',
  'Me gustaría que más vecinos contaran conmigo.',
  'Me gustaría pasar más tiempo en familia.'
]
const intentions=[
  'Voy a terminar el turno antes de descansar.',
  '¿Qué habrá hoy para comer?',
  'Necesito un rato de calma en casa.',
  'Voy a buscar a alguien para charlar.',
  'Si nos ponemos todos, terminamos la obra.',
  'Me apetece cruzar el puente y ver el río.'
]
// Las sensaciones dependen de acontecimientos fechados. Consultarlas nunca
// altera la simulación ni consume números aleatorios.
export function mind(w,p){
  const t=w.time
  const gap=Math.max(0,t-(p.lastCompany??p.arrival??t))
  const partner=w.people[p.partner]
  const rival=w.people[p.rival]
  const prof=profileOf(p)
  const lonelyDiv=prof.social==='introvert'?8:prof.social==='extrovert'?4:6
  const loneliness=clamp(gap/lonelyDiv+(p.goal===4&&!partner?12:0))
  const fear=remaining(p.scaredUntil,t,720)
  const grief=remaining(p.lossUntil,t,2880)
  const jealousy=partner&&rival&&!rival.dead?remaining(p.jealousUntil,t,360):0
  const stress=clamp((p.arrears?55:0)+Math.max(0,26-p.coins)*2+Math.max(0,40-p.energy)+fear*.55)
  const ambition=clamp(20+(p.trait===1?30:0)+(p.goal===1||p.goal===2?24:0)+p.energy*.2)
  const warmth=remaining(p.supportUntil,t,180)
  let label='En calma',thought=p.idea||intentions[p.action],need=null
  const dramaThought=thoughtFor(w,p)
  const hasAgenda=p.agenda?.until>t&&p.idea
  if(p.bed){label='En descanso';thought='Mañana será otro día.'}
  else if(p.jail>t){label='En prisión';thought='Cuento los días para volver a casa.'}
  else if(p.age<18){
    if(p.action===5&&(p.route.length||p.node!==p.home)){label='Jugando';thought='¡Qué divertido pasear por la plaza!'}
    else{label='En familia';thought='¿Cuándo iremos a la plaza?'}
  }
  else if(p.full<=22){label='Hambre';thought=variedThought(w,p,label);need=1}
  else if(p.sickUntil>t){label='Resfriado';thought=variedThought(w,p,label);need=2}
  else if(p.cold>=65){label='Mucho frío';thought=variedThought(w,p,label);need=2}
  else if(p.careFor!=null&&w.people[p.careFor]){label='Cuidando';thought='Voy a llevarle caldo caliente a '+w.people[p.careFor].name+'.'}
  else if(p.energy<=18){label='Agotamiento';thought=variedThought(w,p,label);need=2}
  else if(fear>48){label='Miedo';thought=variedThought(w,p,label);need=2}
  else if(dramaThought){label=dramaThought.label;thought=dramaThought.thought}
  else if(grief>20){label='Tristeza';thought=variedThought(w,p,label);need=3}
  else if(jealousy>25){label='Celos';thought=variedThought(w,p,label,{partner,rival});need=3}
  else if(p.trip){
    label=p.trip.build?'En la cuadrilla':'En La Vega'
    thought=p.trip.build?'Hoy me toca ayudar con la obra de La Vega.':[
      'Desde la orilla se ven los peces entre los juncos.',
      'Traeré leña para las estufas y moras para el camino.',
      'Quiero aprender a hacer mis propias herramientas.',
      'Voy a ver cómo van las hortalizas.',
      '¿Quién se apuntará a tocar conmigo?'
    ][p.trip.id]
  }
  else if(stress>=45){label='Preocupación';thought=variedThought(w,p,label);need=0}
  else if(loneliness>=65){label='Soledad';thought=variedThought(w,p,label,{partner});need=3}
  else if(warmth>20){label='Alegría';thought=hasAgenda?p.idea:variedThought(w,p,label)}
  else if(ambition>=70){label='Ambición';thought=hasAgenda?p.idea:variedThought(w,p,label)}
  else if(p.mood<40){label='Desánimo';thought=hasAgenda?p.idea:variedThought(w,p,label);need=5}
  else if(p.cold>=40){label='Con frío';thought=hasAgenda?p.idea:variedThought(w,p,label)}
  else if(p.job===2&&w.wood<24)thought='Voy a cortar más leña para el barrio.'
  else if(hasAgenda)thought=p.idea
  else thought=variedThought(w,p,'En calma',{partner,rival})
  return {label,thought,loneliness,stress,fear,grief,jealousy,ambition,need}
}
export function contact(w,p,q){
  for(const [a,b] of [[p,q],[q,p]]){
    a.lastCompany=w.time
    a.companion=b.name
    a.supportUntil=w.time+180
    if(a.scaredUntil>w.time)a.scaredUntil=Math.max(w.time,a.scaredUntil-90)
    if(a.lossUntil>w.time)a.lossUntil=Math.max(w.time,a.lossUntil-60)
    if(a.partner===b.id){a.jealousUntil=0;delete a.rival;continue}
    const partner=w.people[a.partner]
    if(partner&&!partner.dead&&!partner.bed&&!(partner.jail>w.time)&&!a.parents.includes(b.id)&&
       !a.children.includes(b.id)&&a.friends[b.id]>=30&&partner.temper>=45&&
       Math.hypot(partner.x-a.x,partner.y-a.y)<150){
      if(!(partner.jealousUntil>w.time))partner.mood=clamp(partner.mood-8)
      partner.rival=b.id;partner.jealousUntil=w.time+360
    }
  }
}

export function conversation(w,p,q){
  const d=dramaticDialogue(w,p,q,{a:mind(w,p),b:mind(w,q)})
  return [d.subject,d.answer]
}
