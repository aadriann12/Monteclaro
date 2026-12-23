import {profileOf} from './realismo.js'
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
  if(p.bed){label='En descanso';thought='Mañana será otro día.'}
  else if(p.jail>t){label='En prisión';thought='Cuento los días para volver a casa.'}
  else if(p.age<18){
    if(p.action===5&&(p.route.length||p.node!==p.home)){label='Jugando';thought='¡Qué divertido pasear por la plaza!'}
    else{label='En familia';thought='¿Cuándo iremos a la plaza?'}
  }
  else if(p.full<=22){label='Hambre';thought='Tengo que comer algo cuanto antes.';need=1}
  else if(p.sickUntil>t){label='Resfriado';thought='He pillado un resfriado. Mejor me quedo al calor.';need=2}
  else if(p.cold>=65){label='Mucho frío';thought=w.homes[p.address]?.heat?'Necesito volver a casa y sentarme junto al fuego.':'Voy a refugiarme en casa. Nos falta leña.';need=2}
  else if(p.careFor!=null&&w.people[p.careFor]){label='Cuidando';thought='Voy a llevarle caldo caliente a '+w.people[p.careFor].name+'.'}
  else if(p.energy<=18){label='Agotamiento';thought='Necesito recuperar fuerzas.';need=2}
  else if(fear>48){label='Miedo';thought='Después de lo que ha pasado, prefiero estar en casa.';need=2}
  else if(grief>20){label='Tristeza';thought='Echo de menos a '+p.lost+'. Me vendría bien hablar.';need=3}
  else if(jealousy>25){label='Celos';thought='¿Qué pasa entre '+partner.name+' y '+rival.name+'? Quiero hablarlo.';need=3}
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
  else if(stress>=45){label='Preocupación';thought=p.arrears?'Debo '+p.arrears+' monedas de alquiler. Necesito trabajar.':'Voy a guardar el sueldo de hoy.';need=0}
  else if(loneliness>=65){label='Soledad';thought=partner?'Llevo demasiado tiempo sin ver a '+partner.name+'.':'Hace horas que no hablo con nadie. ¿Quién andará por la plaza?';need=3}
  else if(warmth>20){label='Alegría';thought='La charla con '+p.companion+' me ha sentado bien.'}
  else if(ambition>=70){label='Ambición';thought=goals[p.goal]}
  else if(p.mood<40){label='Desánimo';thought='Voy a despejarme un poco.';need=5}
  else if(p.cold>=40){label='Con frío';thought='Menos mal que he traído la bufanda.'}
  else if(p.job===2&&w.wood<24)thought='Voy a cortar más leña para el barrio.'
  else if(p.courting!=null&&w.people[p.courting]&&!p.idea&&p.wait>8)thought='Ojalá me cruce hoy con '+w.people[p.courting].name+'.'
  else if(!p.idea&&p.wait>10)thought=goals[p.goal]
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
  const a=mind(w,p),b=mind(w,q)
  if(a.fear>30)return ['¿Has oído algo del caso? Me cuesta salir.','Si quieres, te acompaño de vuelta.']
  if(a.grief>20)return ['Hoy me he acordado mucho de '+p.lost+'.','Cuéntame algo que os hiciera reír.']
  if(a.jealousy&&p.partner===q.id)return ['Vi que hablabas con '+w.people[p.rival].name+'. ¿Va todo bien?','Sí, vamos a dar una vuelta y te lo cuento.']
  if(p.grudges?.[q.id])return ['Todavía no olvido lo que pasó.','Quizá algún día podamos hablarlo con calma.']
  if(p.favors?.[q.id])return ['No olvido que me ayudaste cuando iba justo.','Para eso estamos los vecinos.']
  if(p.sickUntil>w.time||q.sickUntil>w.time)return ['Menudo resfriado ronda por la villa…','Descansa junto a la estufa, te vendrá bien un caldo.']
  if(p.courting===q.id)return ['Me alegra coincidir contigo hoy, '+q.name+'.','A mí también. ¿Damos una vuelta luego?']
  if(w.playerMarks?.[0]&&w.time-w.playerMarks[0].time<720&&(Math.floor(w.time/13)+p.id)%4===0)return ['¿Te enteraste de que '+w.playerMarks[0].text+'?','Sí, todo el barrio lo comenta hoy.']
  if(a.label==='Preocupación')return [a.thought,'En el mercado a veces necesitan ayuda.']
  if(p.rumor||q.rumor)return ['¿Qué se comenta en la plaza?','Dicen que '+(p.rumor||q.rumor)+'.']
  if(a.loneliness>=65)return ['¡'+q.name+'! Qué ganas tenía de verte.','Vamos a sentarnos un rato. ¿Cómo estás?']
  if(b.need===1||p.action===1)return ['¿Compartimos mesa, '+q.name+'?','Sí, yo me siento junto a la ventana.']
  if(p.partner===q.id)return ['¿Cenamos juntos esta noche?','Te espero en casa después del trabajo.']
  if(p.reflections?.length&&(Math.floor(w.time/11)+p.id)%5===0)return ['Últimamente pienso mucho en el pueblo.',p.reflections[0]]
  const choices=[
    ['¿Nos vemos en el árbol al anochecer?','¡Sí! Llevaré chocolate caliente.'],
    ['Esta noche va a helar. ¿Te queda leña?',w.homes[q.address]?.heat?'Sí, en casa ya está encendida la estufa.':'Me hace falta. ¿Vamos a buscar un poco?'],
    ['¿Quién hizo las guirnaldas de la plaza?','Las colgamos entre todos al salir del mercado.'],
    ['¿Qué harías con el dinero del ayuntamiento?',q.party===2?'Bajaría el precio de las viviendas.':'Mejoraría la plaza para todos.'],
    ['¿Qué te gustaría conseguir este año?',goals[q.goal]],
    [w.current?'¿Te vienes a ayudar en la obra?':'¿Vamos a ver el río?',q.energy<40?'Luego, que necesito descansar.':'¡Claro! Te espero junto al árbol.'],
    ['¿Cómo llevas el día, '+q.name+'?',b.thought],
    ['Esta tarde me paso por el mercado. ¿Te apuntas?','Si termino a tiempo, allí estaré.'],
    ['¿Has probado el pan de hoy?','¡Sí! Aún estaba caliente cuando lo compré.']
  ]
  return choices[(Math.floor(w.time/7)+p.id*3+q.id)%choices.length]
}
