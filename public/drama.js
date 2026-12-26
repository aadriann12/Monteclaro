import {memoryOf,remember,acceptsPeace,nextConflict,socialMemory,cooling,pairKey} from './convivencia.js'
import {barrios,barrio,points,local} from './calles.js'
import {active,awake,adult,resident,moveIn,news,record} from './sociedad.js'
import {profileOf,addGrudge} from './realismo.js'

const cap=n=>Math.max(0,Math.min(100,n))
const tones=['warm','tension','gossip','flirt','scheme','reconcile']
const dramaCap=w=>w.drama?.intensity==='calm'?2:w.drama?.intensity==='chaos'?5:3
const beatGap=w=>w.drama?.intensity==='calm'?75:w.drama?.intensity==='chaos'?20:40
const clashChance=w=>w.drama?.intensity==='chaos'?.45:w.drama?.intensity==='calm'?.12:.26

export const dramaLabels={
  confront:'Careo',gossip:'Chisme',flirt:'Coqueteo',
  campaign:'Complot',reconcile:'Tregua',avoid:'Tensión'
}
export const dramaIcons={
  confront:'⚡',gossip:'👁',flirt:'♥',campaign:'⚡',reconcile:'🤝',avoid:'💢'
}
export const toneIcons={
  warm:'',tension:'🔥',gossip:'👁',flirt:'♥',scheme:'⚡',reconcile:'🤝'
}

export function initDrama(w){
  w.drama??={
    seed:((w.seed||5102)^0x9e3779b9)>>>0,
    recent:[],plots:[],gossip:[],nextId:1,
    nextBeat:(w.time||0)+45,intensity:'normal'
  }
  w.drama.recent??=[]
  w.drama.plots??=[]
  w.drama.bonds??=[]
  w.drama.stories??=[]
  w.drama.gossip??=[]
  w.drama.nextId??=1
  w.drama.intensity??='normal'
  return w.drama
}

export function clearDrama(p){
  delete p.drama
  delete p.flirt
  delete p.flirtUntil
  delete p.avoid
  delete p.avoidUntil
}

export function droll(w){
  initDrama(w)
  return (w.drama.seed=(Math.imul(w.drama.seed,1664525)+1013904223)>>>0)/4294967296
}

export function dpick(w,arr){
  return arr[Math.floor(droll(w)*arr.length)]
}

function pushUnique(list,item,max){
  const idx=list.indexOf(item)
  if(idx>=0)list.splice(idx,1)
  list.unshift(item)
  if(list.length>max)list.length=max
}

export function pickFresh(w,p,q,bucket,variants){
  initDrama(w)
  if(!variants.length)return null
  const recent=w.drama.recent
  const pRec=p?.recentLines||[]
  const qRec=q?.recentLines||[]
  const scored=variants.map((v,idx)=>{
    const key=bucket+':'+idx
    const gi=recent.indexOf(key)
    const pi=pRec.indexOf(key)
    const qi=qRec.indexOf(key)
    const penalty=(gi>=0?20+(32-gi):0)+(pi>=0?15+(10-pi):0)+(qi>=0?10+(10-qi):0)
    return {v,key,penalty}
  })
  const best=Math.min(...scored.map(s=>s.penalty))
  const pool=scored.filter(s=>s.penalty===best)
  const chosen=pool[Math.floor(droll(w)*pool.length)]
  pushUnique(recent,chosen.key,32)
  if(p){p.recentLines??=[];pushUnique(p.recentLines,chosen.key,8)}
  if(q){q.recentLines??=[];pushUnique(q.recentLines,chosen.key,8)}
  return typeof chosen.v==='function'?chosen.v():chosen.v
}

function logStory(w,plot,ending=false,context=''){
  const story={time:w.time,plot:plot.id,kind:plot.kind,title:plot.title,text:plot.summary,
    cast:[...plot.cast],heat:plot.heat,ending,context}
  w.drama.stories.unshift(story)
  w.drama.stories.length=Math.min(80,w.drama.stories.length)
}
export function upsertPlot(w,{kind,title,summary,cast,heat=35}){
  initDrama(w)
  const ids=[...new Set(cast.filter(id=>id!=null&&w.people[id]))]
  const existing=w.drama.plots.find(pl=>!pl.resolved&&pl.kind===kind&&(kind==='politics'?pl.cast.at(-1)===ids.at(-1):ids.length>=2?pairKey(...pl.cast)===pairKey(...ids):pl.cast[0]===ids[0]))
  if(existing){
    existing.heat=Math.max(15,Math.min(100,Math.round(heat)))
    if(title)existing.title=title
    if(summary)existing.summary=summary
    existing.cast=ids.slice(0,5)
    existing.updated=w.time
    logStory(w,existing)
    return existing
  }
  const plot={
    id:w.drama.nextId++,kind,title,summary,cast:ids.slice(0,5),
    heat:Math.max(15,Math.min(100,Math.round(heat))),
    started:w.time,updated:w.time
  }
  logStory(w,plot)
  w.drama.plots.unshift(plot)
  w.drama.plots.sort((a,b)=>Number(!!a.resolved)-Number(!!b.resolved)||b.heat-a.heat||b.updated-a.updated)
  if(w.drama.plots.length>6)w.drama.plots.length=6
  return plot
}

export function resolvePlot(w,kind,castIds,resolutionText,context=''){
  initDrama(w)
  const pl=w.drama.plots.find(x=>!x.resolved&&x.kind===kind&&pairKey(...x.cast)===pairKey(...castIds))
  if(!pl)return null
  pl.resolved=w.time
  pl.heat=0
  pl.summary=resolutionText
  logStory(w,pl,true,context)
  pl.updated=w.time
  return pl
}

export function addGossip(w,{kind,about,other=null,text,knower}){
  initDrama(w)
  const dup=w.drama.gossip.find(g=>g.kind===kind&&g.about===about&&g.other===other&&w.time-g.time<720)
  if(dup){
    if(knower!=null&&!dup.knownBy.includes(knower))dup.knownBy.push(knower)
    return dup
  }
  const entry={
    id:w.drama.nextId++,kind,about,other,text,
    knownBy:knower!=null?[knower]:[],
    toldToAffected:false,time:w.time
  }
  w.drama.gossip.unshift(entry)
  if(w.drama.gossip.length>16)w.drama.gossip.length=16
  return entry
}

export function assignMission(w,p,mission,force=false){
  initDrama(w)
  if(!awake(w,p))return false
  const target=w.people[mission.target]
  if(!target||target.id===p.id||!awake(w,target))return false
  if(mission.kind==='gossip'){
    const g=w.drama.gossip.find(x=>x.id===mission.gossipId)
    if(!g||!g.knownBy.includes(p.id)||g.knownBy.includes(target.id)||g.toldToAffected)return false
  }
  if(!force){
    if(['confront','flirt'].includes(mission.kind)&&!mission.betrayal&&cooling(w,p.id,target.id))return false
    if(p.drama?.until>w.time)return false
    const activeCount=w.people.filter(q=>awake(w,q)&&q.drama?.until>w.time).length
    if(activeCount>=dramaCap(w))return false
  }
  const {duration=95,...rest}=mission
  p.drama={...rest,until:w.time+duration}
  return true
}

const nameOf=(w,id)=>w.people[id]?.name||'alguien'
const styleTag=p=>['cálido','directo','práctico','soñador'][((p.trait||0)%4+4)%4]

function housemateFriction(w,p){
  const h=w.homes[p.address]
  if(!h)return null
  const mates=h.occupants.map(id=>w.people[id]).filter(q=>q&&q.id!==p.id&&adult(q))
  if(!mates.length)return null
  const debtor=mates.find(q=>q.arrears>0)
  if(debtor&&(h.owner===p.id||!p.arrears))return {mate:debtor,reason:'arrears'}
  const enemy=mates.find(q=>p.grudges?.[q.id]||q.grudges?.[p.id])
  if(enemy)return {mate:enemy,reason:'grudge'}
  if(!h.heat)return {mate:mates[0],reason:'cold'}
  return null
}

// Pensamiento puro para misiones dramáticas activas (no muta w ni p).
export function thoughtFor(w,p){
  const d=p.drama
  if(!d||!(d.until>w.time))return null
  const tName=nameOf(w,d.target)
  const aName=d.about!=null?nameOf(w,d.about):tName
  const idx=(Math.floor(w.time/7)+p.id*13+(p.trait||0)*5+(p.book?.length||0)*3)>>>0
  const pick=arr=>arr[idx%arr.length]
  if(d.kind==='confront')return {label:'Careo',thought:pick([
    'Voy a buscar a '+tName+' para aclararlo cara a cara.',
    'Ya me cansé de callar: '+tName+' me va a oír hoy.',
    'Esto no se queda así. Necesito ver a '+tName+' ya.',
    'O '+tName+' da la cara ahora o se entera todo el pueblo.',
    'No pienso mirar hacia otro lado cuando vea a '+tName+'.'
  ])}
  if(d.kind==='gossip')return {label:'Chisme',thought:pick([
    'Tengo que contarle a '+tName+' lo de '+aName+'.',
    'En cuanto pille a '+tName+', suelto lo que sé de '+aName+'.',
    'Esto va a correr por la plaza: voy a ver a '+tName+'.',
    'No me lo puedo guardar, '+tName+' tiene que enterarse.',
    'Si '+tName+' supiera lo que anda haciendo '+aName+'…'
  ])}
  if(d.kind==='flirt')return {label:'Coqueteo',thought:pick([
    'Me apetece cruzarme «por casualidad» con '+tName+'.',
    'Qué ganas de arrancarle una sonrisa a '+tName+'.',
    'A ver si '+tName+' me sigue el juego hoy…',
    'Con este día, un rato a solas con '+tName+' no vendría mal.',
    'Me cuesta dejar de pensar en '+tName+' últimamente.'
  ])}
  if(d.kind==='campaign')return {label:'Complot',thought:pick([
    'Voy a tantear a '+tName+': hace falta cambiar el rumbo del concejo.',
    'Si convenzo a '+tName+', la alcaldía empieza a tambalearse.',
    'La plaza necesita oír otra versión; voy a hablar con '+tName+'.',
    'Es buen momento para sumar a '+tName+' a mi bando.',
    'No todos tragan con el alcalde. Seguro que '+tName+' opina igual.'
  ])}
  if(d.kind==='reconcile'&&d.mediator!=null)return {label:'Mediación',thought:nameOf(w,d.mediator)+' nos conoce a los dos. Voy a intentar hablar con '+tName+'.'}
  if(d.kind==='reconcile')return {label:'Tregua',thought:pick([
    'Quizá me pasé con '+tName+'. Voy a intentar hacer las paces.',
    'No quiero cargar más con el enfado con '+tName+'.',
    'Voy a buscar a '+tName+' y ver si cerramos esta herida.',
    'Si '+tName+' me escucha un minuto, podemos volver a hablarnos.',
    'Ya toca dejar el orgullo a un lado con '+tName+'.'
  ])}
  if(d.kind==='avoid')return {label:'Tensión',thought:pick([
    'Prefiero cambiar de calle antes que cruzarme con '+tName+'.',
    'Hoy no tengo cuerpo para aguantar a '+tName+'.',
    'Mejor doy un rodeo largo y evito a '+tName+'.',
    'Si veo a '+tName+' de lejos, me doy media vuelta.'
  ])}
  return null
}

// Pensamientos variados y puros por estado emocional (inyecta nombres reales).
export function variedThought(w,p,label,ctx={}){
  const idx=(Math.floor(w.time/6)+p.id*11+(p.trait||0)*7+(p.mood||0)+(p.book?.length||0)*3)>>>0
  const pick=arr=>arr[idx%arr.length]
  const prof=profileOf(p)
  const grudgeId=p.grudges&&Object.keys(p.grudges)[0]
  const grudgeName=grudgeId!=null?nameOf(w,Number(grudgeId)):null
  const flirtName=p.flirt!=null&&p.flirtUntil>w.time?nameOf(w,p.flirt):null
  const secretKnown=p.known?.[0]
  const mayor=w.people[w.mayor]
  const houseIssue=housemateFriction(w,p)
  const partnerName=ctx.partner?.name
  const rivalName=ctx.rival?.name

  if(label==='Hambre')return pick([
    'Con este estómago vacío no aguanto ni una broma.',
    'O consigo algo caliente o me pongo de muy mal humor.',
    'Todo el mundo habla y nadie se acuerda de comer.',
    'Voy a pasar por '+prof.favSpot+' después de llenar el plato.',
    'Me ruge la tripa más que las discusiones de la plaza.'
  ])
  if(label==='Resfriado')return pick([
    'Me pesa la cabeza… que nadie me traiga dramas hoy.',
    'Con este resfriado no salgo de la estufa ni loco.',
    'A ver si algún amigo se acuerda de mí y trae caldo.',
    'Entre el frío y el catarro, hoy solo miro desde la ventana.'
  ])
  if(label==='Mucho frío')return pick([
    w.homes[p.address]?.heat?'Me urge volver al fuego antes de quedarme tieso.':'Si sigue sin haber leña en casa, alguien va a oírme.',
    'Me tiemblan hasta las ideas con esta helada.',
    'Ni una discusión me saca al frío ahora mismo.',
    'Necesito calor de verdad, no promesas del ayuntamiento.'
  ])
  if(label==='Agotamiento')return pick([
    'No doy más de mí. Me toca desconectar un rato.',
    'Hoy se me acaba la paciencia con cualquier tontería.',
    'Necesito cerrar los ojos y olvidarme del ruido del pueblo.',
    'Ya seguiré mañana con los líos de la villa.'
  ])
  if(label==='Miedo')return pick([
    'No me fío ni de mi sombra después de lo del caso.',
    'Prefiero encerrarme en casa hasta que se aclare el asunto.',
    'En este pueblo cualquiera puede estar mirando desde una ventana.',
    '¿Quién será el próximo? Ojalá la guardia espabile.'
  ])
  if(label==='Tristeza')return pick([
    'Echo mucho de menos a '+p.lost+'. La plaza se siente vacía.',
    'Me cuesta sonreír hoy acordándome de '+p.lost+'.',
    'Ojalá pudiera contarle a '+p.lost+' todo lo que está pasando.',
    'Me vendría bien alguien que escuche sin chismorrear.'
  ])
  if(label==='Celos'&&partnerName&&rivalName)return pick([
    'No me trago esa «charla inocente» entre '+partnerName+' y '+rivalName+'.',
    '¿De qué se reían '+partnerName+' y '+rivalName+' tan juntos?',
    'Si '+rivalName+' sigue rondando a '+partnerName+', voy a saltar.',
    'Necesito que '+partnerName+' me mire a los ojos y me diga la verdad.',
    'Media plaza ya debe de haber visto a '+partnerName+' con '+rivalName+'.'
  ])
  if(label==='Preocupación')return pick([
    p.arrears?'Debo '+p.arrears+' monedas y no quiero caras largas en casa.':'Me aprietan las cuentas; toca trabajar sin despistes.',
    'No quiero que me señalen como el moroso del barrio.',
    'Como suba el alquiler otra vez, monto un escándalo.',
    'Tengo que reunir monedas antes de que me echen en cara nada.'
  ])
  if(label==='Soledad')return pick([
    partnerName?'Echo de menos un rato de verdad con '+partnerName+'.':'Necesito saber qué se cuece hoy por la plaza.',
    'Tanto silencio me pone la cabeza a dar vueltas.',
    '¿Qué estarán tramando los demás sin mí?',
    'Me acerco a '+prof.favSpot+', seguro que alguien suelta algo interesante.'
  ])
  if(label==='Alegría')return pick([
    'Qué gusto charlar con '+(p.companion||'alguien')+' sin tanto veneno.',
    'Después de ver a '+(p.companion||'mi gente')+', veo el día con otros ojos.',
    'Al menos en este pueblo aún queda gente con quien reírse.',
    'Hoy me siento en mi salsa por la plaza.'
  ])
  if(label==='Ambición')return pick([
    'No voy a quedarme mirando mientras otros mandan en la villa.',
    'Si juego bien mis cartas, muy pronto van a depender de mí.',
    'En Monteclaro el que calla pierde. Toca mover ficha.',
    'Tengo un plan claro y no pienso esperar permiso.'
  ])
  if(label==='Desánimo')return pick([
    'Hoy el pueblo se me hace cuesta arriba.',
    'Entre unos y otros me quitan las ganas de salir.',
    'Voy a dar una vuelta larga para cambiar de aires.',
    'A veces siento que nadie escucha de verdad aquí.'
  ])
  if(label==='Con frío')return pick([
    'Menos mal que llevo la bufanda, porque vaya rasca.',
    'Con este tiempo solo apetece fuego y un buen cotilleo.',
    'Se hiela hasta el río, pero yo sigo a lo mío.'
  ])
  // En calma: prioridad a contexto vivo (rencor, amor secreto, secreto ajeno, casa, política)
  const ambient=[]
  if(grudgeName)ambient.push('No se me olvida lo de '+grudgeName+'. Qué cara dura.', 'Si '+grudgeName+' se me acerca hoy, no respondo.')
  if(flirtName)ambient.push('A ver si coincido un rato a solas con '+flirtName+'…', 'Me pregunto si '+flirtName+' habrá notado cómo le miro.')
  if(secretKnown&&secretKnown.about!==p.id)ambient.push('Sé algo de '+nameOf(w,secretKnown.about)+' que daría que hablar…', 'Qué tentación soltar lo que sé de '+nameOf(w,secretKnown.about)+'.')
  if(houseIssue?.reason==='arrears')ambient.push('En casa no se paga ni un duro: '+houseIssue.mate.name+' se está aprovechando.')
  if(houseIssue?.reason==='cold')ambient.push('Nuestra casa está helada y nadie mueve un dedo por la leña.')
  if(mayor&&mayor.id!==p.id&&mayor.trust<45)ambient.push('Lo de '+mayor.name+' en el ayuntamiento ya huele mal.')
  if(p.courting!=null&&w.people[p.courting])ambient.push('Qué nervioso me pongo cuando aparece '+nameOf(w,p.courting)+'.')
  ambient.push(
    'Un buen paseo por '+prof.favSpot+' y me entero de todo.',
    'Se nota ambiente cargado hoy en '+barrios[barrio(p.x,p.y)][0]+'.',
    'Todos sonríen en la plaza, pero cada uno va a lo suyo.',
    'Toca hacer el turno con estilo '+styleTag(p)+' y observar.',
    'Si alguien piensa que no me entero de lo que hablan, se equivoca.'
  )
  return pick(ambient)
}

function activeGossipBetween(w,p,q){
  if(!q)return null
  const list=w.drama?.gossip||[]
  if(p.drama?.kind!=='gossip')return null
  return list.find(g=>!g.toldToAffected&&g.id===p.drama?.gossipId&&p.drama.target===q.id&&g.knownBy.includes(p.id)&&!g.knownBy.includes(q.id))
}

function topic(reason){
  if(/alquiler|deuda|moneda|robó/i.test(reason))return 'el dinero'
  if(/coquete|tonte|celos|pareja|infidel/i.test(reason))return 'los celos'
  if(/leña|helada|frío/i.test(reason))return 'el frío en casa'
  if(/secreto|rumor|chisme/i.test(reason))return 'los rumores'
  if(/polític|alcald|voto/i.test(reason))return 'la política'
  return 'lo que pasó'
}

export function dramaticDialogue(w,p,q,minds={}){
  initDrama(w)
  const a=minds.a||{fear:0,grief:0,jealousy:0,loneliness:0,label:'En calma',thought:''}
  const b=minds.b||{need:null,thought:''}
  const pPartner=w.people[p.partner],qPartner=w.people[q.partner]
  const pRival=w.people[p.rival]
  const mayor=w.people[w.mayor]
  const h=w.homes[p.address]
  const sameHome=h&&p.address===q.address
  const gossip=activeGossipBetween(w,p,q)

  // 1) Miedo por un caso abierto (cada subject DEBE incluir "caso")
  if(a.fear>30&&p.drama?.target!==q.id&&q.drama?.target!==p.id){
    return pickFresh(w,p,q,'fear',[
      {subject:'¿Has oído algo nuevo del caso? No me fío de nadie hoy.',answer:'Ni yo. Todos ponen buena cara, pero alguien sabe más.',reply:'Si ves algo raro, dímelo antes que a la guardia.',tone:'tension',tag:'Inquietud'},
      {subject:'Desde lo del caso no pego ojo mirando la ventana.',answer:'Te entiendo, yo cierro la puerta con doble vuelta.',reply:'Qué tensión se respira en toda la plaza.',tone:'tension',tag:'Inquietud'},
      {subject:'¿Crees que el caso quedará en nada como siempre?',answer:'Como no espabilen, acabaremos señalándonos entre vecinos.',reply:'Eso es justo lo que más miedo me da.',tone:'tension',tag:'Inquietud'},
      {subject:'Alguien en el barrio está callando cosas sobre el caso.',answer:'Cuidado con acusar en voz alta que las paredes oyen.',reply:'Pues a mí me tiembla el pulso solo de pensarlo.',tone:'tension',tag:'Inquietud'},
      {subject:'¿Te atreves a volver solo con este caso sin resolver?',answer:'Mejor caminamos juntos y nos cubrimos las espaldas.',reply:'De acuerdo, pero no te separes mucho.',tone:'tension',tag:'Inquietud'}
    ])
  }

  // 2) Careo directo en vivo
  if((p.drama?.kind==='confront'&&p.drama.target===q.id)||(q.drama?.kind==='confront'&&q.drama.target===p.id)){
    const reason=(p.drama?.target===q.id&&p.drama.reason)||(q.drama?.target===p.id&&q.drama.reason)||p.grudges?.[q.id]||q.grudges?.[p.id]||'lo que hiciste'
    return pickFresh(w,p,q,'confront',[
      {subject:'Ven aquí, '+q.name+'. Ya basta de excusas por '+topic(reason),answer:'¿Ahora me vienes con dramas delante de todo el pueblo?',reply:'¡Si no te gusta oírlo, no lo hubieras hecho!',closing:'Esto no ha terminado, '+p.name+'.',tone:'tension',tag:'Careo'},
      {subject:'Te estaba buscando. ¿Pensabas que no me iba a enterar?',answer:'No tienes ni idea de lo que hablas, baja la voz.',reply:'Que se entere la plaza entera si hace falta.',closing:'Muy bien, pues a partir de ahora no me hables.',tone:'tension',tag:'Careo'},
      {subject:'Mírame a la cara y repíteme que fue sin mala intención.',answer:'No te debo explicaciones de mi vida, '+p.name+'.',reply:'Pues sí que las debes después de dejarme así.',closing:'Saca tus propias conclusiones, me da igual.',tone:'tension',tag:'Careo'},
      {subject:'Me parece increíble tu cara dura después de todo.',answer:'¿Y tú eres un santo? Anda ya, deja de señalar.',reply:'Yo al menos voy de frente, no por la espalda.',closing:'No pienso perder un minuto más contigo.',tone:'tension',tag:'Careo'},
      {subject:'¿Sabes lo que duele que hablen de '+topic(reason)+'?',answer:'No exageres las cosas para hacerte la víctima.',reply:'¡No exagero nada, te has lucido!',closing:'Habla cuando se te pase el sofoco.',tone:'tension',tag:'Careo'},
      {subject:'Tenemos una cuenta pendiente y se salda hoy mismo.',answer:'Si vienes a buscar pelea, la vas a encontrar.',reply:'No te tengo ningún miedo, '+q.name+'.',closing:'Ya veremos quién ríe el último en este barrio.',tone:'tension',tag:'Careo'}
    ])
  }

  // 3) Entrega de chisme o secreto en cuchicheo
  if(gossip){
    if(gossip.kind==='rumor'&&q.honesty>=65&&(q.friends[p.id]||0)<35){
      return {subject:'Oye, ¿has oído esto? '+gossip.text+'.',answer:'¿Lo viste tú? No voy a repetirlo sin pruebas.',reply:'A mí también me lo contaron.',tone:'tension',tag:'Dudas'}
    }
    const aboutName=nameOf(w,gossip.about)
    const rumorText=gossip.text
    if(gossip.about===q.id){
      return pickFresh(w,p,q,'gossip_self',[
        {subject:'Oye, '+q.name+'… te aviso porque no soporto las falsedades: '+rumorText+'.',answer:'¿Qué? ¿Quién ha tenido el valor de soltar eso?',reply:'Mejor no te digo quién empezó, pero todos murmuran.',tone:'gossip',tag:'Chivatazo'},
        {subject:'Prefiero que lo oigas de mí antes que en la plaza: '+rumorText+'.',answer:'¡Qué gente más mala hay aquí! Me va a oír.',reply:'Te digo yo que esto va a traer cola.',tone:'gossip',tag:'Chivatazo'}
      ])
    }
    return pickFresh(w,p,q,'gossip',[
      {subject:'Acércate, '+q.name+'… no te vas a creer lo que sé de '+aboutName+'.',answer:'Cuenta, cuenta, que no se lo digo a nadie.',reply:'Pues '+rumorText+'. Y no es lo único.',closing:'Madre mía… y luego se las da de inocente.',tone:'gossip',tag:'Cuchicheo'},
      {subject:'¿Te fijaste en '+aboutName+' hoy? '+rumorText+'.',answer:'¿En serio? Yo sabía que algo raro se cocía.',reply:'Baja la voz que si nos oyen se lía.',tone:'gossip',tag:'Cuchicheo'},
      {subject:'Esto queda entre tú y yo: '+rumorText+'.',answer:'Conmigo está a salvo… aunque menudo escándalo.',reply:'Si te preguntan, tú no sabes nada de mi boca.',tone:'gossip',tag:'Cuchicheo'},
      {subject:'El pueblo está dormido, pero '+aboutName+' ya la ha liado.',answer:'No me dejes así, suelta todo.',reply:'Según cuentan, '+rumorText+'.',closing:'Aquí el que no corre, vuela.',tone:'gossip',tag:'Cuchicheo'},
      {subject:'Yo no soy de hablar mal, pero lo de '+aboutName+' canta.',answer:'Cuando dices eso es que hay tomate.',reply:'Te lo resumo: '+rumorText+'.',tone:'gossip',tag:'Cuchicheo'},
      {subject:'¿Apostamos a que '+aboutName+' niega esto en cuanto lo sepa?',answer:'¿El qué? Me tienes en ascuas.',reply:'Que '+rumorText+'. Lo he oído claro.',tone:'gossip',tag:'Cuchicheo'}
    ])
  }

  // 4) Coqueteo (más picante si hay pareja de por medio)
  if(p.drama?.kind==='flirt'&&p.drama.target===q.id||!p.drama&&!p.grudges?.[q.id]&&!q.grudges?.[p.id]&&(p.flirt===q.id&&p.flirtUntil>w.time||q.flirt===p.id&&q.flirtUntil>w.time)){
    const forbidden=!!(pPartner||qPartner)
    if(forbidden){
      return pickFresh(w,p,q,'flirt_secret',[
        {subject:'Qué suerte encontrarte sin miradas cerca, '+q.name+'.',answer:'Shh, si nos ven juntos se arma un revuelo.',reply:'Precisamente eso lo hace menos aburrido…',tone:'flirt',tag:'Tensión'},
        {subject:'En mi casa nadie se fija en cómo me río contigo.',answer:'Pues ten cuidado, que en este pueblo todo se sabe.',reply:'Solo si alguien quiere mirar.',tone:'flirt',tag:'Coqueteo'},
        {subject:'¿De verdad no te da curiosidad escapar un rato de la rutina?',answer:'Me pones en un aprieto, '+p.name+'…',reply:'Solo digo que contigo se me pasa la hora volando.',tone:'flirt',tag:'Coqueteo'},
        {subject:'Últimamente busco cualquier excusa para cruzarme contigo.',answer:'Se te nota un poco demasiado, y me halaga.',reply:'Pues no pienso disimular tanto.',tone:'flirt',tag:'Coqueteo'}
      ])
    }
    return pickFresh(w,p,q,'flirt',[
      {subject:'Vaya, '+q.name+'… ¿vienes a alegrarme la tarde otra vez?',answer:'Depende de lo bien que te portes conmigo.',reply:'Puedo esforzarme si te quedas un rato más.',tone:'flirt',tag:'Coqueteo'},
      {subject:'Entre tanta charla aburrida, hablar contigo da gusto.',answer:'Qué labia tienes cuando quieres, '+p.name+'.',reply:'Contigo me sale sin pensarlo.',tone:'flirt',tag:'Coqueteo'},
      {subject:'Me encanta cuando te pones así de serio y luego sonríes.',answer:'No te creas tan listo, que me haces poner colorado.',reply:'¿Damos una vuelta antes de que anochezca?',tone:'flirt',tag:'Coqueteo'},
      {subject:'Todo el pueblo se mira de reojo, pero yo solo te miro a ti.',answer:'Cuidado con prometer demasiado en Monteclaro.',reply:'Te lo demuestro cuando quieras.',tone:'flirt',tag:'Coqueteo'}
    ])
  }

  // 5) Complot / campaña contra la alcaldía
  if(p.drama?.kind==='campaign'&&p.drama.target===q.id){
    const mName=mayor?mayor.name:'la alcaldía'
    return pickFresh(w,p,q,'campaign',[
      {subject:'Seamos claros, '+q.name+': con '+mName+' esto no avanza.',answer:'Bueno, tampoco hay mucha gente dando la cara.',reply:'Por eso te busco a ti. Hace falta un cambio.',tone:'scheme',tag:'Complot'},
      {subject:'¿Tú estás contento con cómo manda '+mName+'?',answer:'La verdad es que se oyen quejas en todas las calles.',reply:'Pues si juntamos apoyos, en la próxima votación cae.',tone:'scheme',tag:'Complot'},
      {subject:'Te hablo en confianza: '+mName+' ya ha perdido el norte.',answer:'¿Y qué propones si cambiamos de bando?',reply:'Más voz para nosotros y menos favoritismos.',tone:'scheme',tag:'Complot'},
      {subject:'O movemos ficha ahora o nos comemos otro mandato igual.',answer:'Me lo voy a pensar… pero tienes razón en varias cosas.',reply:'Cuenta conmigo si te decides a votar distinto.',tone:'scheme',tag:'Complot'},
      {subject:'En la plaza todos callan, pero nadie aguanta ya a '+mName+'.',answer:'Cuidado que luego te acusan de agitar el barrio.',reply:'Prefiero decirlo claro que tragar en silencio.',tone:'scheme',tag:'Complot'}
    ])
  }

  // 6) Tregua / reconciliación
  if(p.drama?.kind==='reconcile'&&p.drama.target===q.id){
    if(!acceptsPeace(w,p,q))return {subject:'¿Me dejas explicarte por qué salté así?',answer:'Hoy no. Todavía me duele lo que dijiste.',reply:'Entiendo. Te voy a dejar espacio.',tone:'tension',tag:'Disculpa rechazada'}
    if(p.drama.mediator!=null)return {subject:nameOf(w,p.drama.mediator)+' nos vio discutir. Me pasé contigo.',answer:'Yo tampoco quiero que nuestros amigos tengan que elegir.',reply:'Vamos a dejarlo aquí. Lo siento.',tone:'reconcile',tag:'Mediación'}
    return pickFresh(w,p,q,'reconcile',[
      {subject:'Mira, '+q.name+', quizá fui injusto contigo. ¿Hacemos tregua?',answer:'No sé yo… me dolió bastante lo del otro día.',reply:'Lo reconozco. No quiero seguir en guerra en el barrio.',tone:'reconcile',tag:'Tregua'},
      {subject:'¿De verdad vamos a pasarnos la vida cruzándonos la cara?',answer:'Yo no empecé esto, pero tampoco me gusta la tensión.',reply:'Entonces dejémoslo atrás y empecemos de cero.',tone:'reconcile',tag:'Tregua'},
      {subject:'Vengo sin ganas de discutir. Quiero pedirte disculpas.',answer:'Al menos tienes valor para dar el paso.',reply:'Prefiero tu amistad a tener otro enemigo aquí.',tone:'reconcile',tag:'Tregua'},
      {subject:'He estado dándole vueltas y no quiero perder tu confianza.',answer:'Me va a costar un poco, pero acepto hablarlo.',reply:'Con eso ya me basta por hoy.',tone:'reconcile',tag:'Tregua'},
      {subject:'¿Fumamos la pipa de la paz antes de que se entere medio pueblo?',answer:'Mientras no vuelva a repetirse, por mí bien.',reply:'Hecho. Gracias por escucharme.',tone:'reconcile',tag:'Tregua'}
    ])
  }

  // 7) Celos (con la pareja o contra el rival)
  if(a.jealousy>0&&p.partner===q.id&&pRival){
    return pickFresh(w,p,q,'jealous_partner',[
      {subject:'Vi que hablabas muy cerca de '+pRival.name+'. ¿Me tomas por tonto?',answer:'¡Qué dices! Solo cruzamos cuatro palabras en la plaza.',reply:'Cuatro palabras y demasiadas sonrisas, me pareció.',tone:'tension',tag:'Celos'},
      {subject:'¿Por qué '+pRival.name+' siempre aparece cuando tú estás?',answer:'No puedo controlar por dónde camina todo el pueblo.',reply:'Pues a mí me está sentando fatal tanta coincidencia.',tone:'tension',tag:'Celos'},
      {subject:'No me mientas: ¿qué se trae '+pRival.name+' contigo?',answer:'Nada, de verdad. Vamos a hablarlo en calma.',reply:'Más te vale, porque los rumores vuelan aquí.',tone:'tension',tag:'Celos'},
      {subject:'A todos les haces gracia, pero a '+pRival.name+' un poco de más.',answer:'Estás viendo fantasmas donde no los hay.',reply:'Ojalá tengas razón y me equivoque.',tone:'tension',tag:'Celos'}
    ])
  }
  if((p.rival===q.id&&p.jealousUntil>w.time)||(q.rival===p.id&&q.jealousUntil>w.time)){
    return pickFresh(w,p,q,'jealous_rival',[
      {subject:'¿No tienes suficiente gente con quien hablar que tienes que buscar lío?',answer:'La plaza es de todos, '+p.name+'. Relájate.',reply:'Te lo aviso una vez: mantén las distancias.',tone:'tension',tag:'Rivalidad'},
      {subject:'Qué casualidad verte siempre rondando donde no te llaman.',answer:'Si tienes inseguridades, resuélvelas en tu casa.',reply:'¡Conmigo no te hagas el gracioso!',tone:'tension',tag:'Rivalidad'},
      {subject:'Sé perfectamente a qué estás jugando, '+q.name+'.',answer:'Pues me temo que tú te lo estás inventando todo.',reply:'Ya veremos quién sale mal parado.',tone:'tension',tag:'Rivalidad'}
    ])
  }

  // 8) Rencor activo
  if(p.grudges?.[q.id]||q.grudges?.[p.id]){
    const why=p.grudges?.[q.id]||q.grudges?.[p.id]
    return pickFresh(w,p,q,'grudge',[
      {subject:'No me pongas buena cara después de esto: '+why,answer:'¿Hasta cuándo me vas a estar echando lo mismo en cara?',reply:'Hasta que pidas perdón de verdad.',tone:'tension',tag:'Rencor'},
      {subject:'Cada vez que te cruzas conmigo me acuerdo de lo mismo.',answer:'Pues si tanto te molesta, dame la vuelta.',reply:'Qué cómoda tu conciencia, '+q.name+'.',tone:'tension',tag:'Rencor'},
      {subject:'Otros olvidan rápido en la villa, pero yo tengo memoria.',answer:'Yo también tengo memoria de tus desplantes.',reply:'Genial, entonces nos entendemos sin fingir.',tone:'tension',tag:'Rencor'},
      {subject:'¿En serio me hablas como si no hubiera pasado nada?',answer:'No quiero dar espectáculo ahora mismo.',reply:'Claro, delante de todos te gusta quedar bien.',tone:'tension',tag:'Rencor'},
      {subject:'A mí no me vengas con sonrisitas falsas.',answer:'¡Déjame en paz de una vez!',reply:'Encantado, cuanto más lejos mejor.',tone:'tension',tag:'Rencor'},
      {subject:'Sigue así y verás con quién te quedas en el barrio.',answer:'No te creas tan importante, '+p.name+'.',reply:'Ya lo comprobaremos.',tone:'tension',tag:'Rencor'}
    ])
  }

  // 9) Fricciones de convivencia en la misma casa
  if(sameHome&&(p.arrears||q.arrears||!h.heat||h.owner===p.id&&p.coins<40)){
    const cold=!h.heat
    return pickFresh(w,p,q,'house',[
      cold
        ? {subject:'En casa nos pelamos de frío y nadie mueve un dedo por la estufa.',answer:'¿Y yo qué culpa tengo si no nos llega la madera?',reply:'Que siempre acabamos pagando los mismos.',tone:'tension',tag:'Convivencia'}
        : {subject:'Ya toca hablar del alquiler en casa, '+q.name+'.',answer:'Lo sé, voy justo este mes. No me agobies.',reply:'Llevas diciendo eso días y a mí no me salen las cuentas.',tone:'tension',tag:'Convivencia'},
      {subject:'Si vamos a vivir bajo el mismo techo, hace falta arrimar el hombro.',answer:'Yo hago lo que puedo, no me des sermones.',reply:'Pues a partir de mañana repartimos las cargas claro.',tone:'tension',tag:'Convivencia'},
      {subject:'Me cansa llegar a casa y encontrar siempre el mismo problema.',answer:'Si tan incómodo estás, la puerta está abierta.',reply:'Ah, encima chulería. Lo que faltaba.',tone:'tension',tag:'Convivencia'},
      {subject:'Entre las cuentas y el frío, nuestra casa parece un campo de batalla.',answer:'La verdad es que los nervios nos pueden a todos.',reply:'Vamos a intentar no tirarnos los trastos antes de cenar.',tone:'tension',tag:'Convivencia'},
      {subject:'¿Quién dejó la casa hecha un desastre antes de salir?',answer:'No me mires a mí, que yo salí pronto.',reply:'Nunca es nadie, qué curioso.',tone:'tension',tag:'Convivencia'}
    ])
  }

  // 10) Corrillo / hablar de un tercero o trama activa
  const hotPlot=w.drama.plots.find(pl=>!pl.resolved&&!pl.cast.includes(p.id)&&!pl.cast.includes(q.id))
  if(hotPlot&&hotPlot.kind!=='triangle'&&w.time-hotPlot.updated<240&&p.lastCorrillo!==hotPlot.id&&droll(w)<.14){
    p.lastCorrillo=hotPlot.id
    return pickFresh(w,p,q,'backbite',[
      {subject:'¿Has seguido el lío de «'+hotPlot.title+'»?',answer:'¡Qué fuerte! No se habla de otra cosa en el mercado.',reply:'A este paso la plaza va a arder esta semana.',tone:'gossip',tag:'Corrillo'},
      {subject:'Me apuesto algo a que lo de '+hotPlot.title+' acaba en bronca gorda.',answer:'Yo no digo nada, pero me siento en primera fila.',reply:'Y que luego digan que en Monteclaro no pasa nada.',tone:'gossip',tag:'Corrillo'},
      {subject:'¿Tú de qué lado estás con lo de '+hotPlot.title+'?',answer:'Uf, mejor no mojarse todavía, que cambia cada hora.',reply:'Pues alguien va a tener que dar la cara pronto.',tone:'gossip',tag:'Corrillo'},
      {subject:'Ojo con lo que se comenta hoy: '+hotPlot.summary,answer:'No me digas… ¿y quién salió peor parado?',reply:'De momento nadie se habla en condiciones.',tone:'gossip',tag:'Corrillo'}
    ])
  }

  // 11) Estados específicos (duelo, favores, enfermedad, cortejo, jugador, estrés, soledad)
  if(a.grief>20){
    return pickFresh(w,p,q,'grief',[
      {subject:'Hoy me he acordado demasiado de '+p.lost+'.',answer:'Cuéntame alguna anécdota bonita suya.',reply:'Gracias por quedarte a escucharme un rato.',tone:'warm',tag:'Recuerdo'},
      {subject:'Me cuesta pasar por la plaza sin ver a '+p.lost+'.',answer:'No tienes por qué llevarlo solo, aquí estoy.',reply:'Se agradece de verdad en un día así.',tone:'warm',tag:'Recuerdo'},
      {subject:'Ojalá '+p.lost+' viera cómo está cambiando el pueblo.',answer:'Seguro que se habría reído de la mitad de los líos.',reply:'Sí… eso mismo pienso yo.',tone:'warm',tag:'Recuerdo'}
    ])
  }
  if(p.favors?.[q.id]){
    return pickFresh(w,p,q,'favor',[
      {subject:'No olvido que me salvaste con aquellas monedas, '+q.name+'.',answer:'Para eso están los amigos de verdad en el pueblo.',reply:'En cuanto me recupere te lo devuelvo sin falta.',tone:'warm',tag:'Favor'},
      {subject:'Aún me acuerdo del favor que me hiciste cuando iba ahogado.',answer:'Tranquilo, hoy por ti y mañana por mí.',reply:'Pocos se mojan como tú aquí.',tone:'warm',tag:'Favor'}
    ])
  }
  if(p.sickUntil>w.time||q.sickUntil>w.time){
    return pickFresh(w,p,q,'sick',[
      {subject:'Menudo trancazo ronda por la villa…',answer:'Descansa junto al fuego, que con este frío no se juega.',reply:'Un caldo caliente y paciencia.',tone:'warm',tag:'Salud'},
      {subject:'Estoy hecho polvo con este resfriado.',answer:'No salgas mucho a la calle que el viento corta.',reply:'Solo vine a tomar un poco el aire.',tone:'warm',tag:'Salud'}
    ])
  }
  if(p.courting===q.id||q.courting===p.id){
    return pickFresh(w,p,q,'courting',[
      {subject:'Me alegra el día encontrarte justo aquí, '+q.name+'.',answer:'A mí también… ¿damos una vuelta luego?',reply:'Me encantaría, aunque murmuren los de la plaza.',tone:'flirt',tag:'Cortejo'},
      {subject:'Cada vez busco más excusas para coincidir contigo.',answer:'Pues no hace falta excusa, '+p.name+'.',reply:'Entonces te guardo un hueco esta tarde.',tone:'flirt',tag:'Cortejo'},
      {subject:'¿Nos escapamos un rato hacia el puente después?',answer:'Trato hecho, que allí no hay tantos curiosos.',reply:'Qué ganas tenía de oírte decir eso.',tone:'flirt',tag:'Cortejo'}
    ])
  }
  if(w.playerMarks?.[0]&&w.time-w.playerMarks[0].time<720&&droll(w)<.35){
    return pickFresh(w,p,q,'mark',[
      {subject:'¿Te enteraste de que '+w.playerMarks[0].text+'?',answer:'Sí, ha sido la comidilla de todo el barrio hoy.',reply:'Nunca se sabe qué decisión viene después.',tone:'gossip',tag:'Villa'},
      {subject:'Menudo giro con eso de que '+w.playerMarks[0].text+'.',answer:'Unos aplauden y otros ya se están quejando.',reply:'Como siempre en Monteclaro.',tone:'gossip',tag:'Villa'}
    ])
  }
  if(a.label==='Preocupación'){
    return pickFresh(w,p,q,'stress',[
      {subject:a.thought,answer:'El mercado está duro últimamente, pero siempre sale algún turno.',reply:'Ojalá mejore antes del próximo alquiler.',tone:'warm',tag:'Cuentas'},
      {subject:'No paro de echar números y no me cuadra el mes.',answer:'Si me entero de un encargo extra te aviso.',reply:'Me vendría de lujo ahora mismo.',tone:'warm',tag:'Cuentas'}
    ])
  }
  if(a.loneliness>=65){
    return pickFresh(w,p,q,'lonely',[
      {subject:'¡'+q.name+'! Qué falta me hacía hablar con alguien de carne y hueso.',answer:'Pues siéntate conmigo, que yo también tenía ganas de charlar.',reply:'Cuéntame qué ha pasado mientras no miraba.',tone:'warm',tag:'Charla'},
      {subject:'Llevo horas callado y ya me estaba subiendo por las paredes.',answer:'Aquí tienes público, suéltalo todo.',reply:'Qué alivio verte por aquí.',tone:'warm',tag:'Charla'}
    ])
  }
  if(b.need===1||p.action===1){
    return pickFresh(w,p,q,'meal',[
      {subject:'¿Compartimos mesa, '+q.name+'? Así nos enteramos de las novedades.',answer:'Hecho, que comer solo aburre demasiado.',reply:'Pasa el pan y me cuentas quién discutió hoy.',tone:'warm',tag:'Mesa'},
      {subject:'Qué olor sale hoy de la cocina, ¿te sientas?',answer:'Sin pensarlo. Me hacía falta una pausa.',reply:'Pues a reponer fuerzas para lo que queda de tarde.',tone:'warm',tag:'Mesa'},
      {subject:'Al menos en la mesa no hay que aguantar sermones del concejo.',answer:'¡No los invoques que aparecen!',reply:'Jajaja, eso es verdad.',tone:'warm',tag:'Mesa'}
    ])
  }
  if(p.partner===q.id){
    return pickFresh(w,p,q,'partner',[
      {subject:'¿Cómo te trataron hoy por la plaza?',answer:'Ya sabes cómo son aquí, mucho ruido y pocas nueces.',reply:'Pues esta noche en casa desconectamos del mundo.',tone:'warm',tag:'Pareja'},
      {subject:'¿Cenamos juntos en calma esta noche, '+q.name+'?',answer:'Por supuesto, nos hace falta un rato para nosotros.',reply:'Prometo no hablar de alquileres ni de política.',tone:'warm',tag:'Pareja'},
      {subject:'Cuando vuelvo a casa contigo se me pasa el cansancio.',answer:'Pues ven un poco más pronto hoy.',reply:'En cuanto termine el turno me tienes allí.',tone:'warm',tag:'Pareja'}
    ])
  }

  // 12) Charla cotidiana con sabor de pueblo y variedad anti-repetición
  const area=barrios[barrio(p.x,p.y)][0]
  return pickFresh(w,p,q,'everyday',[
    {subject:'En '+area+' hoy la gente camina con la mosca detrás de la oreja.',answer:'Normal, cada semana aparece un lío nuevo.',reply:'A ver cuánto dura la calma esta vez.',tone:'warm',tag:'Plaza'},
    {subject:'¿Tú te fías de todos los que sonríen en el mercado?',answer:'De la mitad ni para dejarles la llave de casa.',reply:'Ya pensaba que era cosa mía.',tone:'warm',tag:'Plaza'},
    {subject:'Si pudieras cambiar una norma de la villa hoy, ¿cuál sería?',answer:q.party===2?'Pondría el alquiler por los suelos.':'Más fiestas y menos caras largas.',reply:'Eso sí que lo votaría medio pueblo.',tone:'warm',tag:'Debate'},
    {subject:'Me encanta mirar quién habla con quién desde la esquina.',answer:'Tienes alma de cronista, '+p.name+'.',reply:'Nunca subestimes lo que se ve sin hacer ruido.',tone:'warm',tag:'Plaza'},
    {subject:'Con el frío que hace, ¿quién tiene la casa más acogedora?',answer:w.homes[q.address]?.heat?'En la nuestra al menos la estufa no falla.':'Ahora mismo envidio hasta al panadero junto al horno.',reply:'El invierno aquí pone a prueba la paciencia.',tone:'warm',tag:'Invierno'},
    {subject:'¿Alguien ha dicho algo raro de mí o voy tranquilo?',answer:'Hoy estabas a salvo… de momento.',reply:'Me quedo más tranquilo, creo.',tone:'warm',tag:'Plaza'},
    {subject:'¿Te apuntas luego a dar una vuelta hacia La Vega?',answer:q.energy<40?'Hoy estoy sin pilas, mejor otro día.':'Vale, que allá arriba se respira mejor.',reply:'Avisamos a alguno más si nos apetece.',tone:'warm',tag:'Planes'},
    {subject:'¿Cómo llevas el día, '+q.name+'? Te veo pensativo.',answer:b.thought||'Dándole vueltas a mis planes de la semana.',reply:'Bueno, ya verás cómo todo cae en su sitio.',tone:'warm',tag:'Charla'},
    {subject:'Lo de esta villa da para escribir una novela entera.',answer:'Y el capítulo de hoy todavía no ha acabado.',reply:'Avísame si te enteras del final.',tone:'warm',tag:'Plaza'},
    {subject:'Qué ganas de un domingo tranquilo sin política ni cuentas.',answer:'Ojalá nos toque música en la plaza y buen ánimo.',reply:'Con eso firmo ahora mismo.',tone:'warm',tag:'Planes'}
  ])
}

function maybeBreakup(w,p,q,reason){
  if(p.partner!==q.id)return
  remember(w,p,q,'breakup',reason)
  delete p.partner;delete q.partner;delete p.marriedAt;delete q.marriedAt
  addGrudge(p,q.id,reason,24)
  addGrudge(q,p.id,'Nos separamos tras una fuerte discusión.',18)
  record(w,p,'Rompí con '+q.name+': '+reason)
  record(w,q,'Rompí con '+p.name+': '+reason)
  let moved=false
  if(p.address===q.address){
    const other=w.homes.find(h=>h.id!==p.address&&h.occupants.length<7)
    if(other){moveIn(w,q,other.id);moved=true;record(w,q,'Me mudé tras la ruptura con '+p.name+'.')}
  }
  upsertPlot(w,{kind:'breakup',title:'Ruptura de '+p.name+' y '+q.name,summary:(moved?q.name+' se mudó tras la ruptura.':topic(reason)==='lo que pasó'?'La discusión acabó con la relación.':'La discusión por '+topic(reason)+' acabó con la relación.'),cast:[p.id,q.id],heat:78})
  news(w,5,p.name+' y '+q.name+' rompieron tras una bronca en '+barrios[barrio(p.x,p.y)][0]+'.',p.id,'drama')
}

export function resolveDramaEncounter(w,p,q,meal=false,tone){
  initDrama(w)
  const hasConflict=!!(p.grudges?.[q.id]||q.grudges?.[p.id]||p.rival===q.id||q.rival===p.id)
  // Solo al encontrarse se aplica la sugerencia de Gemini. El motor local
  // exige un conflicto real y conserva las decisiones de los implicados.
  const proposal=hasConflict&&!cooling(w,p.id,q.id)&&p.drama?.target!==q.id&&q.drama?.target!==p.id?tone:null
  const isConfront=proposal==='tension'||(p.drama?.kind==='confront'&&p.drama.target===q.id)||(q.drama?.kind==='confront'&&q.drama.target===p.id)
  const isGossip=p.drama?.kind==='gossip'&&p.drama.target===q.id
  const isFlirt=p.drama?.kind==='flirt'&&p.drama.target===q.id
  const isCampaign=p.drama?.kind==='campaign'&&p.drama.target===q.id
  const isReconcile=proposal==='reconcile'||p.drama?.kind==='reconcile'&&p.drama.target===q.id

  if(tone==='tension'&&!isConfront)return {deltaP:-2,deltaQ:-2,moodP:-2,moodQ:-2,tone}
  // Salvaguarda: una comida compartida neutra sigue dando exactamente +10/+10.
  if(meal&&!hasConflict&&!isConfront&&!isGossip&&!isFlirt&&!isCampaign&&!isReconcile){
    return {deltaP:10,deltaQ:10,moodP:9,moodQ:7,tone:'warm'}
  }

  // 1) Careo / bronca pública
  if(isConfront){
    const reason=(p.drama?.target===q.id&&p.drama.reason)||(q.drama?.target===p.id&&q.drama.reason)||p.grudges?.[q.id]||'una discusión fuerte'
    const betrayal=p.drama?.target===q.id&&p.drama.betrayal||q.drama?.target===p.id&&q.drama.betrayal
    const trust=((p.friends[q.id]||0)+(q.friends[p.id]||0))/2
    const witnesses=w.people.filter(x=>awake(w,x)&&x.id!==p.id&&x.id!==q.id&&Math.hypot(x.x-p.x,x.y-p.y)<160)
    const memory=remember(w,p,q,'fight',reason,witnesses)
    const ally=w.people[memory.ally],mediator=w.people[memory.mediator]
    const consequence=ally?ally.name+' se puso de parte de '+nameOf(w,memory.backs)+'.':
      mediator?mediator.name+' quiere que hagan las paces.':'Los dos se guardan rencor.'
    upsertPlot(w,{
      kind:betrayal&&p.partner===q.id?'triangle':'clash',
      title:'Bronca entre '+p.name+' y '+q.name,
      summary:(topic(reason)==='lo que pasó'?'':'Discutieron por '+topic(reason)+'. ')+consequence,
      cast:[p.id,q.id,memory.ally??memory.mediator],heat:Math.min(92,57+memory.fights*8)
    })
    if(ally)record(w,ally,'Defendí a '+nameOf(w,memory.backs)+' en una discusión.')
    if(mediator)record(w,mediator,'Quiero que '+p.name+' y '+q.name+' hagan las paces.')
    addGrudge(p,q.id,reason,14)
    addGrudge(q,p.id,'Me montó un careo en público.',12)
    // Solo los presentes conocen el incidente de primera mano.
    if(witnesses.length){
      const g=addGossip(w,{kind:'fight',about:p.id,other:q.id,text:p.name+' y '+q.name+' se gritaron por '+topic(reason),knower:witnesses[0].id})
      g.knownBy=[...new Set([...g.knownBy,p.id,q.id,...witnesses.map(t=>t.id)])]
      if(!mediator&&!ally)assignMission(w,witnesses[0],{kind:'gossip',target:(w.people.find(x=>awake(w,x)&&!g.knownBy.includes(x.id))?.id??q.id),about:p.id,gossipId:g.id})
    }
    news(w,12,p.name+' encaró a '+q.name+' en '+barrios[barrio(p.x,p.y)][0]+'.',p.id,'drama')
    record(w,p,'Encaré a '+q.name+' por '+topic(reason)+'.')
    record(w,q,p.name+' me montó una escena en público.')
    // Una sospecha de celos por sí sola no deshace la pareja. Un vínculo
    // estrecho puede sobrevivir a un primer coqueteo presenciado.
    if(p.partner===q.id&&betrayal&&(memory.fights>1||trust<35+p.temper*.35)){
      maybeBreakup(w,p,q,reason)
    }
    if(p.drama?.kind==='confront'&&p.drama.target===q.id)delete p.drama
    if(q.drama?.kind==='confront'&&q.drama.target===p.id)delete q.drama
    return {deltaP:-14,deltaQ:-12,moodP:-10,moodQ:-8,tone:'tension'}
  }

  // 2) Entrega de chisme
  if(isGossip){
    const g=activeGossipBetween(w,p,q)
    delete p.drama
    if(!g)return {deltaP:0,deltaQ:0,moodP:0,moodQ:0,tone:'neutral'}
    g.knownBy.push(q.id)
    if(g.kind==='rumor'&&q.honesty>=65&&(q.friends[p.id]||0)<35){
      record(w,q,'No me fié del rumor de '+p.name+'.')
      record(w,p,q.name+' me pidió pruebas del rumor.')
      upsertPlot(w,{kind:'doubt',title:q.name+' pide pruebas a '+p.name,summary:'El rumor sobre '+nameOf(w,g.about)+' no convenció a '+q.name+'.',cast:[q.id,p.id,g.about],heat:47})
      return {deltaP:0,deltaQ:-8,moodP:-3,moodQ:0,tone:'tension'}
    }
    const about=w.people[g.about]
    const isAffected=g.about===q.id||(about&&about.partner===q.id)
    if(isAffected){
      g.toldToAffected=true
      const isPartnerBetrayal=g.kind==='affair'&&about&&about.partner===q.id
      if(isPartnerBetrayal&&g.other!=null&&w.people[g.other]){
        q.rival=g.other
        q.jealousUntil=w.time+720
      }
      const culprit=isPartnerBetrayal?about:(g.other!=null&&w.people[g.other]?w.people[g.other]:about)
      if(culprit&&culprit.id!==q.id){
        addGrudge(q,culprit.id,g.text,18)
        assignMission(w,q,{kind:'confront',target:culprit.id,reason:g.text,betrayal:g.kind==='affair'})
      }
      upsertPlot(w,{kind:g.kind==='affair'?'triangle':'clash',title:'Estalla el rumor sobre '+(about?.name||'la plaza'),summary:p.name+' le contó a '+q.name+': '+g.text+'.',cast:[p.id,q.id,g.about,g.other].filter(x=>x!=null),heat:72})
      news(w,12,p.name+' le soltó a '+q.name+': «'+g.text+'».',p.id,'drama')
      return {deltaP:4,deltaQ:2,moodP:2,moodQ:-12,tone:'gossip'}
    }
    if(about&&(q.friends[about.id]||0)>=55){
      record(w,q,p.name+' habló mal a espaldas de '+about.name+'.')
      if(awake(w,about))assignMission(w,q,{kind:'gossip',target:about.id,about:about.id,gossipId:g.id})
      return {deltaP:2,deltaQ:-10,moodP:0,moodQ:-4,tone:'gossip'}
    }
    if(about)q.friends[about.id]=Math.max(0,(q.friends[about.id]||0)-8)
    record(w,q,'Me contaron un rumor: '+g.text+'.')
    return {deltaP:6,deltaQ:6,moodP:4,moodQ:3,tone:'gossip'}
  }

  // 3) Coqueteo con posibles testigos y triángulos amorosos
  if(isFlirt){
    delete p.drama
    p.flirt=q.id;p.flirtUntil=w.time+720
    q.flirt=p.id;q.flirtUntil=w.time+720
    const anyPartnered=p.partner!=null||q.partner!=null
    if(anyPartnered){
      const witnesses=w.people.filter(x=>awake(w,x)&&x.id!==p.id&&x.id!==q.id&&Math.hypot(x.x-p.x,x.y-p.y)<170)
      const directPartner=witnesses.find(x=>x.id===p.partner||x.id===q.partner)
      if(directPartner){
        const cheater=directPartner.id===p.partner?p:q
        const other=cheater===p?q:p
        directPartner.rival=other.id
        directPartner.jealousUntil=w.time+720
        addGrudge(directPartner,cheater.id,'Le vi coquetear con '+other.name+'.',22)
        upsertPlot(w,{kind:'triangle',title:'Triángulo entre '+directPartner.name+', '+cheater.name+' y '+other.name,summary:directPartner.name+' pilló a '+cheater.name+' coqueteando con '+other.name+'.',cast:[directPartner.id,cheater.id,other.id],heat:75})
        assignMission(w,directPartner,{kind:'confront',target:cheater.id,reason:'coquetear con '+other.name,betrayal:true})
        news(w,5,'¡Escándalo! '+directPartner.name+' pilló a '+cheater.name+' con '+other.name+'.',directPartner.id,'drama')
      }else if(witnesses.length){
        const wt=witnesses[0]
        const partnered=p.partner!=null?p:q
        const other=partnered===p?q:p
        const g=addGossip(w,{kind:'affair',about:partnered.id,other:other.id,text:'Vieron a '+partnered.name+' coqueteando a escondidas con '+other.name,knower:wt.id})
        upsertPlot(w,{kind:'triangle',title:'Sospechas sobre '+partnered.name+' y '+other.name,summary:wt.name+' vio el tonteo entre '+partnered.name+' y '+other.name+'.',cast:[partnered.id,other.id,partnered.partner],heat:48})
        if(partnered.partner!=null&&awake(w,w.people[partnered.partner])){
          assignMission(w,wt,{kind:'gossip',target:partnered.partner,about:partnered.id,gossipId:g.id})
        }
      }
    }
    return {deltaP:8,deltaQ:8,moodP:9,moodQ:8,tone:'flirt'}
  }

  // 4) Campaña / complot político
  if(isCampaign){
    delete p.drama
    const mayor=w.people[w.mayor]
    if(mayor&&mayor.id!==p.id){
      mayor.trust=cap(mayor.trust-4)
      const influence=(q.friends[p.id]||0)-(q.friends[mayor.id]||0)+(q.favors?.[p.id]?20:0)
      const converted=q.id!==mayor.id&&q.party!==p.party&&!q.grudges?.[p.id]&&
        droll(w)<Math.max(.05,Math.min(.9,.4+influence/120))
      if(converted)q.party=p.party
      const outcome=converted?q.name+' cambió de bando tras hablar con '+p.name+'.':
        q.party===p.party?p.name+' y '+q.name+' unen fuerzas.':q.name+' rechazó la propuesta de '+p.name+'.'
      upsertPlot(w,{kind:'politics',title:'Pulso a la alcaldía de '+mayor.name,summary:outcome,cast:[p.id,q.id,mayor.id],heat:Math.min(90,38+(100-mayor.trust)*.45)})
      if(mayor.trust<40)news(w,6,p.name+' agita la plaza contra la gestión de '+mayor.name+'.',p.id,'drama')
    }
    return {deltaP:7,deltaQ:5,moodP:4,moodQ:0,tone:'scheme'}
  }

  // 5) Reconciliación / tregua
  if(isReconcile){
    delete p.drama
    if(acceptsPeace(w,p,q)){
      const prior=memoryOf(w,p.id,q.id)
      const context=w.people[prior?.mediator]?nameOf(w,prior.mediator)+' les animó a hablar.':
        topic(prior?.reason)==='lo que pasó'?'':'Habían discutido por '+topic(prior.reason)+'.'
      remember(w,p,q,'peace')
      if(q.drama?.target===p.id)delete q.drama
      for(const g of w.drama.gossip)if(g.kind==='fight'&&pairKey(g.about,g.other)===pairKey(p.id,q.id))g.toldToAffected=true
      if(p.grudges)delete p.grudges[q.id]
      if(q.grudges)delete q.grudges[p.id]
      if(p.rival===q.id)delete p.rival
      if(q.rival===p.id)delete q.rival
      const peace=p.name+' y '+q.name+' hicieron las paces.'
      const solved=['house','triangle','clash'].map(kind=>resolvePlot(w,kind,[p.id,q.id],peace,context))
      if(!solved.some(Boolean)){
        logStory(w,{id:w.drama.nextId++,kind:'clash',title:peace,summary:peace,cast:[p.id,q.id],heat:0},true,context)
      }
      record(w,p,'Hice las paces con '+q.name+'.')
      record(w,q,'Acepté las disculpas de '+p.name+'.')
      news(w,5,p.name+' y '+q.name+' firmaron la paz en '+barrios[barrio(p.x,p.y)][0]+'.',p.id,'drama')
      return {deltaP:14,deltaQ:12,moodP:10,moodQ:10,tone:'reconcile'}
    }
    remember(w,p,q,'rejected')
    upsertPlot(w,{kind:'clash',title:'Tregua fallida entre '+p.name+' y '+q.name,summary:q.name+' rechazó las disculpas de '+p.name+'.',cast:[p.id,q.id],heat:68})
    return {deltaP:-4,deltaQ:-6,moodP:-6,moodQ:-8,tone:'tension'}
  }

  // 6) Choque espontáneo por rencor existente o temperamento/política
  if(hasConflict){
    return {deltaP:-6,deltaQ:-4,moodP:-5,moodQ:-5,tone:'tension'}
  }
  if(!cooling(w,p.id,q.id)&&p.party!==q.party&&(p.temper+q.temper)>=115&&droll(w)<clashChance(w)){
    if((p.friends[q.id]||0)<22)addGrudge(p,q.id,'Discusión acalorada en la plaza.',8)
    upsertPlot(w,{kind:'clash',title:'Pique entre '+p.name+' y '+q.name,summary:p.name+' y '+q.name+' chocaron por diferencias en la plaza.',cast:[p.id,q.id],heat:40})
    news(w,12,'Tensión entre '+p.name+' y '+q.name+' en '+barrios[barrio(p.x,p.y)][0]+'.',p.id,'drama')
    return {deltaP:-7,deltaQ:-4,moodP:-5,moodQ:-4,tone:'tension'}
  }

  // Charla amistosa normal (ligeramente asimétrica)
  return {deltaP:9,deltaQ:8,moodP:8,moodQ:7,tone:'warm'}
}

export function dramaGoal(w,p){
  const d=p.drama
  if(!d||!(d.until>w.time))return null
  const target=w.people[d.target]
  if(!target||!awake(w,target)||target.id===p.id)return null
  if(d.kind==='avoid'){
    if(Math.hypot(p.x-target.x,p.y-target.y)>=155)return null
    const targetArea=barrio(target.x,target.y)
    const otherArea=[0,1,2,3].find(b=>b!==targetArea)||0
    const nodes=local[otherArea]
    const dest=nodes[(p.id*7+Math.floor(w.time/13))%nodes.length]
    return {action:5,dest,wait:6}
  }
  return {action:3,dest:target.route.at(-1)??target.node,wait:4}
}

export const boycottsShop=(p,s)=>!!(p.grudges?.[s.owner])

export function dramaTick(w){
  initDrama(w)
  const minute=((w.time%1440)+1440)%1440
  // Limpieza de estados caducados
  for(const p of w.people){
    if(p.drama&&(w.time>=p.drama.until||p.drama.kind==='gossip'&&!activeGossipBetween(w,p,w.people[p.drama.target])))delete p.drama
    if(p.jealousUntil&&w.time>=p.jealousUntil){delete p.rival;delete p.jealousUntil}
    if(p.flirtUntil&&w.time>=p.flirtUntil){delete p.flirt;delete p.flirtUntil}
    if(p.avoidUntil&&w.time>=p.avoidUntil){delete p.avoid;delete p.avoidUntil}
  }
  if(minute===210){
    w.drama.gossip=w.drama.gossip.filter(g=>w.time-g.time<2880)
    for(const pl of w.drama.plots){
      if(!pl.resolved){
        pl.heat=Math.max(10,pl.heat-8)
        if(w.time-pl.updated>2880){pl.resolved=w.time;pl.heat=0}
      }
    }
  }
  // Fricciones de convivencia en casas compartidas (dos veces al día)
  if(minute===495||minute===1185){
    for(const h of w.homes){
      const adults=h.occupants.map(id=>w.people[id]).filter(p=>awake(w,p))
      if(adults.length<2)continue
      const debtor=adults.find(p=>p.arrears>0)
      const owner=w.people[h.owner]
      if(debtor&&owner&&owner.id!==debtor.id&&awake(w,owner)&&!cooling(w,owner.id,debtor.id)){
        addGrudge(owner,debtor.id,'Debe '+debtor.arrears+' monedas de alquiler.',10)
        upsertPlot(w,{kind:'house',title:'Guerra fría en Casa '+(h.id+1),summary:owner.name+' reclama el alquiler atrasado a '+debtor.name+'.',cast:[owner.id,debtor.id],heat:52})
        assignMission(w,owner,{kind:'confront',target:debtor.id,reason:'el alquiler atrasado en Casa '+(h.id+1)})
        if(debtor.arrears>=8){
          const free=w.homes.find(o=>o.id!==h.id&&o.occupants.length<7)
          if(free){
            moveIn(w,debtor,free.id)
            news(w,11,debtor.name+' se mudó de Casa '+(h.id+1)+' por deudas con '+owner.name+'.',debtor.id,'drama')
          }
        }
        break
      }
      if(!h.heat){
        const [a,b]=adults
        if(cooling(w,a.id,b.id))continue
        addGrudge(a,b.id,'Nunca hay leña en nuestra casa.',6)
        upsertPlot(w,{kind:'house',title:'Casa '+(h.id+1)+' sin leña',summary:a.name+' y '+b.name+' discuten por el frío en casa.',cast:[a.id,b.id],heat:38})
        assignMission(w,a,{kind:'confront',target:b.id,reason:'la casa helada sin leña'})
        break
      }
    }
  }

  // Pulso periódico de tramas diurnas
  if(minute<480||minute>1260||w.time<w.drama.nextBeat)return
  w.drama.nextBeat=w.time+beatGap(w)
  const pool=w.people.filter(p=>awake(w,p)&&!p.drama&&!p.trip&&!(p.sickUntil>w.time)&&!(p.meet>w.time)&&!(p.agenda?.pending&&p.agenda.until>w.time))
  const start=Math.floor(w.time/beatGap(w))%Math.max(1,pool.length)
  pool.push(...pool.splice(0,start))
  if(pool.length<2)return

  const roll=droll(w)
  // 1) Chisme sin entregar
  const canTell=(p,g)=>g.knownBy.includes(p.id)&&!(p.honesty>=65&&g.kind==='rumor')
  const hotGossip=w.drama.gossip.find(g=>!g.toldToAffected&&pool.some(p=>canTell(p,g))&&pool.some(p=>!g.knownBy.includes(p.id)))
  if(hotGossip&&roll<.34){
    const teller=pool.find(p=>canTell(p,hotGossip))
    const target=pool.find(p=>p.id!==teller.id&&!hotGossip.knownBy.includes(p.id))
    if(teller&&target){
      assignMission(w,teller,{kind:'gossip',target:target.id,about:hotGossip.about,gossipId:hotGossip.id})
      return
    }
  }
  // 2) Rencor pendiente: careo, evitación o tregua
  const conflict=nextConflict(w,pool)
  if(conflict&&(conflict.mediator!=null||roll<.58)){
    const {p,q,kind,reason,mediator}=conflict
    if(assignMission(w,p,{kind,target:q.id,reason,mediator})&&kind==='avoid'){
      const r=w.drama.bonds.find(b=>b.pair===pairKey(p.id,q.id))
      if(r)r.until=w.time+360
    }
    return
  }
  // 3) Tentación romántica / triángulo
  const openToFlirt=p=>p.partner==null||p.honesty<55||p.grudges?.[p.partner]||p.mood<42
  const bold=pool.find(p=>openToFlirt(p)&&(p.mood<52||p.honesty<55||p.temper>=50)&&!p.careFor)
  if(bold&&roll<.78){
    const candidates=pool.filter(q=>openToFlirt(q)&&q.id!==bold.id&&q.id!==bold.partner&&!bold.parents.includes(q.id)&&!bold.children.includes(q.id)&&!q.parents.some(id=>bold.parents.includes(id))&&
      !bold.grudges?.[q.id]&&!q.grudges?.[bold.id]&&!cooling(w,bold.id,q.id))
    if(candidates.length){
      const crush=dpick(w,candidates)
      assignMission(w,bold,{kind:'flirt',target:crush.id})
      return
    }
  }
  // 4) Bulo fabricado por alguien poco honesto
  const schemer=pool.find(p=>p.honesty<45)
  if(schemer&&roll<.9){
    const target=pool.find(q=>q.id!==schemer.id&&schemer.grudges?.[q.id])||dpick(w,pool.filter(q=>q.id!==schemer.id))
    const listener=dpick(w,pool.filter(q=>q.id!==schemer.id&&q.id!==target.id))
    if(target&&listener){
      const claim=target.id===w.mayor?'quiere subir los impuestos a escondidas':
        w.shops.some(s=>s.owner===target.id)?'guarda lo mejor para sus amistades':
        target.arrears?'se gastó el alquiler en una fiesta':
        target.partner!=null?'recibe cartas de un amor secreto':'esconde leña mientras otros pasan frío'
      const g=addGossip(w,{kind:'rumor',about:target.id,text:'Dicen que '+target.name+' '+claim,knower:schemer.id})
      assignMission(w,schemer,{kind:'gossip',target:listener.id,about:target.id,gossipId:g.id})
      return
    }
  }
  // 5) Complot contra el alcalde
  const mayor=w.people[w.mayor]
  const rivalPol=pool.find(p=>mayor&&p.id!==mayor.id&&(p.goal===2||p.trait===1||mayor.trust<50))
  if(rivalPol&&mayor){
    const ally=pool.find(q=>q.id!==rivalPol.id&&q.id!==mayor.id)
    if(ally)assignMission(w,rivalPol,{kind:'campaign',target:ally.id})
  }
}

// Confesionario puro (primera persona, sin filtros).
export function confessionFor(w,p){
  if(p.dead)return 'Su historia ya quedó escrita en la memoria de Monteclaro.'
  const personal=socialMemory(w,p)
  if(personal)return personal
  const grudgeId=p.grudges&&Object.keys(p.grudges)[0]
  if(grudgeId!=null&&w.people[grudgeId]){
    return 'En la plaza pongo buena cara, pero a '+nameOf(w,Number(grudgeId))+' no se lo perdono ('+p.grudges[grudgeId]+').'
  }
  if(p.flirt!=null&&p.flirtUntil>w.time&&w.people[p.flirt]){
    return p.partner!=null
      ? 'No debería decir esto en voz alta… pero me tiene loco '+nameOf(w,p.flirt)+' más que nadie ahora mismo.'
      : 'Disimulo todo lo que puedo, pero cuando aparece '+nameOf(w,p.flirt)+' se me nota a la legua.'
  }
  if(p.rival!=null&&p.jealousUntil>w.time&&w.people[p.rival]){
    return 'Como vuelva a ver a '+nameOf(w,p.rival)+' rondando lo mío, la plaza entera se va a enterar.'
  }
  const secret=p.known?.find(k=>k.about!==p.id)
  if(secret){
    return 'Sé algo muy jugoso de '+nameOf(w,secret.about)+' y me quema en la lengua. Solo espero el momento exacto.'
  }
  const hi=housemateFriction(w,p)
  if(hi?.reason==='arrears'){
    return 'Me estoy mordiendo la lengua en casa, pero '+hi.mate.name+' no suelta un duro del alquiler.'
  }
  if(hi?.reason==='cold'){
    return 'Vivir en una casa helada saca lo peor de uno. Alguien va a tener que dar explicaciones.'
  }
  const mayor=w.people[w.mayor]
  if(mayor&&mayor.id!==p.id&&mayor.trust<50){
    return 'Todos aplauden a '+mayor.name+', pero por detrás la mitad ya quiere darle la vuelta al concejo.'
  }
  const fallback=[
    'Aquí todos hablan de comunidad, pero en cuanto te despistas te quitan el sitio.',
    'Yo parezco tranquilo, pero llevo la cuenta de quién me falló y quién me ayudó.',
    'Si supieran lo que de verdad pienso en las asambleas, se caería más de una careta.',
    'A mí me gusta observar en silencio: siempre se entera uno de todo antes.'
  ]
  return fallback[(p.id*5+(p.trait||0))%fallback.length]
}

export function activePlots(w){
  return (w.drama?.plots||[]).filter(pl=>!pl.resolved).sort((a,b)=>b.heat-a.heat||b.updated-a.updated).slice(0,6)
}

export function factionsOf(w){
  const adults=w.people.filter(adult)
  const byParty=[[],[],[],[]]
  for(const p of adults)byParty[p.party%4].push(p)
  const names=['Los de la Plaza','Los del Mercado','Los del Barrio','Los Libres']
  const groups=byParty.map((members,i)=>({i,name:names[i],members}))
    .filter(g=>g.members.length>0)
    .sort((a,b)=>b.members.length-a.members.length)
    .slice(0,3)
  return groups.map((g,idx)=>({
    name:g.name,
    members:g.members.map(p=>p.id),
    leader:[...g.members].sort((a,b)=>Object.keys(b.friends||{}).length-Object.keys(a.friends||{}).length)[0]?.id,
    rivalGroup:groups[(idx+1)%groups.length]?.name||null
  }))
}

export function dramaSummary(w){
  const pl=activePlots(w)[0]
  if(!pl)return ''
  return ('Trama: '+pl.title+' ('+pl.heat+'%)').slice(0,90)
}

export function dramaTargets(w){
  const ids=new Set()
  for(const p of w.people)if(awake(w,p)&&p.drama?.until>w.time)ids.add(p.id)
  for(const t of (w.talks||[]).slice(0,4)){
    if(['tension','gossip','flirt','scheme'].includes(t.tone)){
      if(awake(w,w.people[t.a]))ids.add(t.a)
      if(awake(w,w.people[t.b]))ids.add(t.b)
    }
  }
  for(const pl of activePlots(w).slice(0,2)){
    for(const id of pl.cast)if(awake(w,w.people[id]))ids.add(id)
  }
  return [...ids]
}

// Acciones de «El Súper»
export function sparkRumor(w){
  initDrama(w)
  const pool=w.people.filter(p=>awake(w,p))
  if(pool.length<2)return {ok:false,msg:'Se necesitan al menos dos vecinos despiertos.'}
  const secretOwner=w.people.find(p=>resident(p)&&p.secret&&!p.secretRevealed)
  const about=secretOwner||dpick(w,pool)
  const teller=pool.find(p=>p.id!==about.id&&p.honesty<60)||pool.find(p=>p.id!==about.id)
  const target=pool.find(p=>p.id!==teller.id&&p.id!==about.id)||about
  const text=secretOwner?'Se filtró el secreto de '+about.name+': «'+about.secret+'»':'Dicen que '+about.name+' trama un cambio secreto en la plaza'
  if(secretOwner)secretOwner.secretRevealed=w.time
  const g=addGossip(w,{kind:secretOwner?'secret':'rumor',about:about.id,text,knower:teller.id})
  upsertPlot(w,{kind:'rumor',title:'Rumor sobre '+about.name,summary:text,cast:[about.id,teller.id],heat:62})
  assignMission(w,teller,{kind:'gossip',target:target.id,about:about.id,gossipId:g.id},true)
  news(w,12,'¡Chispa en la plaza! '+text+'.',about.id,'drama')
  return {ok:true,msg:'Rumor lanzado sobre '+about.name+'.',focusId:teller.id}
}

export function hostConfessionNight(w){
  initDrama(w)
  const pool=w.people.filter(p=>awake(w,p)).slice(0,6)
  if(pool.length<2)return {ok:false,msg:'No hay vecinos despiertos suficientes.'}
  const plaza=local[1]
  pool.forEach((p,i)=>{
    p.action=3;p.wait=5
    p.route=[]
    const dest=plaza[i%plaza.length]
    p.node=dest;[p.x,p.y]=points[dest]
  })
  const [a,b]=pool
  const reason='verdades incómodas de la noche de confesiones'
  addGrudge(a,b.id,reason,10)
  upsertPlot(w,{kind:'clash',title:'Noche de confesiones',summary:'Salieron verdades entre '+a.name+' y '+b.name+' en plena plaza.',cast:pool.slice(0,4).map(p=>p.id),heat:78})
  assignMission(w,a,{kind:'confront',target:b.id,reason},true)
  if(pool[2]&&pool[3]){
    const g=addGossip(w,{kind:'confession',about:pool[3].id,text:pool[3].name+' soltó un comentario picante en la asamblea',knower:pool[2].id})
    assignMission(w,pool[2],{kind:'gossip',target:a.id,about:pool[3].id,gossipId:g.id},true)
  }
  news(w,5,'¡Noche de confesiones en la Plaza Mayor! La tensión sube.',a.id,'drama')
  return {ok:true,msg:'Noche de confesiones convocada en la Plaza Mayor.',focusId:a.id}
}

export function provokeRivalry(w){
  initDrama(w)
  const pool=w.people.filter(p=>awake(w,p))
  if(pool.length<2)return {ok:false,msg:'Se necesitan al menos dos vecinos despiertos.'}
  let a=pool.find(p=>p.partner!=null||p.rival!=null||p.grudges&&Object.keys(p.grudges).length)
  if(!a)a=dpick(w,pool)
  const b=pool.find(q=>q.id!==a.id&&(q.address===a.address||q.party!==a.party))||pool.find(q=>q.id!==a.id)
  const reason='una provocación que encendió la plaza'
  addGrudge(a,b.id,reason,16)
  addGrudge(b,a.id,'Me buscó las cosquillas delante de todos.',12)
  upsertPlot(w,{kind:'clash',title:'Pique entre '+a.name+' y '+b.name,summary:a.name+' y '+b.name+' están a punto de estallar.',cast:[a.id,b.id],heat:70})
  assignMission(w,a,{kind:'confront',target:b.id,reason},true)
  news(w,12,'¡Choque inminente! '+a.name+' va directo a encarar a '+b.name+'.',a.id,'drama')
  return {ok:true,msg:a.name+' va a encarar a '+b.name+'.',focusId:a.id}
}

export function relocateResident(w,personId,homeId){
  initDrama(w)
  const p=w.people[personId],h=w.homes[homeId]
  if(!p||p.dead||!h)return {ok:false,msg:'Vecino o vivienda no válidos.'}
  if(p.address===homeId)return {ok:false,msg:p.name+' ya vive en esa casa.'}
  if(!moveIn(w,p,homeId))return {ok:false,msg:'Esa vivienda está llena.'}
  const rivalMate=h.occupants.map(id=>w.people[id]).find(q=>q&&q.id!==p.id&&(p.grudges?.[q.id]||q.grudges?.[p.id]||p.rival===q.id||q.rival===p.id))
  if(rivalMate){
    upsertPlot(w,{kind:'house',title:'Convivencia explosiva en Casa '+(h.id+1),summary:p.name+' se mudó bajo el mismo techo que '+rivalMate.name+'.',cast:[p.id,rivalMate.id],heat:68})
    news(w,11,'¡Bombazo vecinal! '+p.name+' se muda con '+rivalMate.name+' en Casa '+(h.id+1)+'.',p.id,'drama')
  }else{
    news(w,11,p.name+' se mudó a Casa '+(h.id+1)+'.',p.id,'home:'+h.id)
  }
  record(w,p,'Me mudaron a Casa '+(h.id+1)+'.')
  return {ok:true,msg:p.name+' ahora vive en Casa '+(h.id+1)+'.'}
}
