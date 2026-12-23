import {local,nearest,path,points} from './calles.js'
import {temperature} from './invierno.js'
import {active,awake,adult,population,news,record} from './sociedad.js'
import {activeSite,shifts,progress} from './vega.js'

const dayNames=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado']
const cap=n=>Math.max(0,Math.min(100,n))
const archetypes=[
  {kind:'merchant',name:'Néstor el Buhonero',role:'Mercader itinerante',avatar:12},
  {kind:'chronicler',name:'Clara de Valdoria',role:'Cronista viajera',avatar:10},
  {kind:'bard',name:'Mateo del Puente',role:'Trovador itinerante',avatar:15}
]

export const weekday=w=>(((w.calendarStart||0)+Math.floor(w.time/1440))%7+7)%7

export function festival(w){
  const wd=weekday(w),minute=((w.time%1440)+1440)%1440,dayNum=1+Math.floor(w.time/1440)
  if(wd===6)return {id:'market',name:'Mercado de sábado',desc:'Mayor movimiento en los puestos y +2 de ánimo en cada compra.',active:minute>=540&&minute<1140,dayName:'Sábado'}
  if(wd===0)return {id:'sunday',name:'Domingo en La Vega',desc:'Merienda comunitaria a las 17:30 y mejor ánimo en encuentros.',active:minute>=660&&minute<1200,dayName:'Domingo'}
  if(wd===3)return {id:'craft',name:'Día de oficios',desc:'Doble experiencia de oficio al completar turnos de trabajo y en La Vega.',active:minute>=600&&minute<1080,dayName:'Miércoles'}
  if(dayNum%14===0)return {id:'feast',name:'Fiesta de la plaza',desc:'Celebración vecinal al anochecer con +8 de ánimo general.',active:minute>=1080&&minute<1320,dayName:'Celebración'}
  return {id:null,name:'Jornada habitual',desc:'Próxima cita: Mercado de sábado, Día de oficios (miércoles) o Domingo en La Vega.',active:false,dayName:dayNames[wd]}
}

export function refreshBoard(w){
  const d=Math.floor(w.time/1440)
  const pool=[]
  const unheated=w.homes.some(h=>h.occupants.length>0&&!h.heat)
  if(w.wood<70||unheated)pool.push({kind:'wood',title:'Reunir leña para las estufas',target:12})
  if(w.vega&&progress(w,2)===shifts&&w.vega.tools<5)pool.push({kind:'tools',title:'Fabricar herramientas en el taller',target:2})
  if(w.current||activeSite(w))pool.push({kind:'build',title:'Impulsar los turnos de obra',target:2})
  pool.push({kind:'food',title:'Abastecer la despensa común',target:16})
  pool.push({kind:'social',title:'Fomentar encuentros en la plaza',target:3})
  pool.push({kind:'trade',title:'Activar el comercio local',target:3})
  if(w.wood>=70&&!unheated)pool.push({kind:'wood',title:'Reforzar reservas de madera',target:12})

  const tasks=[],used=new Set()
  for(const item of pool){
    if(tasks.length>=3)break
    if(used.has(item.kind))continue
    used.add(item.kind)
    tasks.push({id:d+'-'+item.kind,kind:item.kind,title:item.title,progress:0,target:item.target,done:false})
  }
  w.board.day=d
  w.board.tasks=tasks
  if(!tasks.some(t=>t.id===w.board.priority&&!t.done))w.board.priority=null
  return tasks
}

export function prioritizeTask(w,id){
  if(!w.board)return null
  w.board.priority=w.board.tasks.some(t=>t.id===id&&!t.done)?id:null
  return w.board.priority
}

export function advanceBoard(w,kind,amount=1){
  if(!w.board||!amount)return
  for(const t of w.board.tasks){
    if(t.done||t.kind!==kind)continue
    t.progress=Math.min(t.target,t.progress+amount)
    if(t.progress>=t.target){
      t.done=true
      w.board.completed=(w.board.completed||0)+1
      for(const p of w.people)if(awake(w,p))p.mood=cap(p.mood+5)
      if(w.board.priority===t.id)w.board.priority=null
      news(w,12,'Encargo vecinal cumplido: '+t.title,null,'board')
    }
  }
}

export function boardBoost(w,p){
  const task=w.board?.priority&&w.board.tasks.find(t=>t.id===w.board.priority&&!t.done)
  if(!task)return null
  if(task.kind==='wood'&&p.job===2)return 0
  if(task.kind==='food'&&[0,1,3].includes(p.job))return 0
  if(task.kind==='social')return 3
  if(task.kind==='build'&&w.current)return 4
  if(task.kind==='trade')return 5
  return null
}

export function rankOf(p){
  const xp=p.xp||0
  if(xp>=15)return {level:2,name:'Maestro',next:null}
  if(xp>=5)return {level:1,name:'Oficial',next:15}
  return {level:0,name:'Aprendiz',next:5}
}

export function gainXp(w,p,jobs=null,amount=1){
  const mult=festival(w).id==='craft'&&festival(w).active?2:1
  const before=rankOf(p).level
  p.xp=(p.xp||0)+amount*mult
  const after=rankOf(p)
  if(after.level>before){
    const label=jobs?.[p.job]||'su oficio'
    record(w,p,'Alcancé el grado de '+after.name+' en '+label+'.')
    news(w,7,p.name+' alcanzó el grado de '+after.name+' en '+label+'.',p.id)
  }
  return after
}

export function childStep(w,p){
  p.energy=90;p.full=75
  const minute=((w.time%1440)+1440)%1440
  if(minute<540||minute>=1140){
    p.action=2
    if(p.node!==p.home&&!p.route.length)p.route=path(p.node,p.home)
    return
  }
  if(p.route.length)return
  p.wait=(p.wait||1)-1
  if(p.wait>0)return
  const seed=w.time+p.id*7
  const parents=p.parents.map(id=>w.people[id]).filter(q=>q&&awake(w,q)&&q.x<1586)
  const plaza=local[1]
  const dest=(seed%2===0&&parents.length)?parents[seed%parents.length].node:plaza[seed%plaza.length]
  p.action=5
  p.route=dest!==p.node?path(p.node,dest):[]
  p.wait=18+(p.id*5)%15
}

export function reflect(w,jobs){
  const mayor=w.people[w.mayor]
  for(const p of w.people){
    if(!adult(p))continue
    const out=[]
    const add=s=>{if(s&&!out.includes(s)&&out.length<3)out.push(s)}
    const topId=Object.keys(p.friends).sort((a,b)=>p.friends[b]-p.friends[a])[0]
    if(topId!=null&&p.friends[topId]>=50&&w.people[topId]&&!w.people[topId].dead){
      add('Confía mucho en '+w.people[topId].name+'.')
    }
    const partner=w.people[p.partner]
    if(partner&&!partner.dead)add('Valora su vida junto a '+partner.name+'.')
    const rival=w.people[p.rival]
    if(rival&&!rival.dead)add('Recela de '+rival.name+'.')
    if(p.arrears>0||p.coins<15)add('Le preocupa llegar justo a fin de mes.')
    else if(p.coins>=180)add('Se siente seguro con sus ahorros.')
    if(mayor&&mayor.trust<35&&p.id!==w.mayor){
      add('Desconfía de la gestión municipal.')
      if(p.party===w.policy)p.party=(w.policy+1+p.id%3)%4
    }
    if((p.xp||0)>=15)add('Se enorgullece de ser maestro en '+(jobs?.[p.job]||'su oficio')+'.')
    if((p.lessons||0)>=2||(p.fishing||0)>=3)add('Disfruta cruzando el puente hacia La Vega.')
    p.reflections=out
  }
}

export function walkVisitor(w,steps=1){
  const v=w.visitor
  if(!v||!v.route?.length)return
  let remaining=steps*v.pace
  while(v.route.length&&remaining>0){
    const [x,y]=points[v.route[0]]
    const dx=x-v.x,dy=y-v.y,d=Math.hypot(dx,dy)
    v.walking+=Math.min(d,remaining)
    if(d<=remaining){
      v.node=v.route.shift();v.x=x;v.y=y;remaining-=d
    }else{
      v.x+=dx*remaining/d;v.y+=dy*remaining/d;break
    }
  }
}

export function visitorTick(w){
  const minute=((w.time%1440)+1440)%1440,d=Math.floor(w.time/1440)
  const v=w.visitor
  if(v){
    if(w.time>=v.until){
      news(w,8,v.name+' se despide y cruza el puente de regreso.',null,'paper')
      w.visitor=null
      return
    }
    if(!v.route.length&&!v.doneEvent&&w.time>=v.arrived+45){
      v.doneEvent=true
      if(v.kind==='merchant'){
        if(w.food>=population(w)*8+30){
          w.food-=30;w.wood+=18;w.gold+=35
          v.note='Intercambió 30 raciones excedentes por 18 de madera y 35 monedas.'
          news(w,9,v.name+' cambió excedentes de comida por madera y oro.',null,'visitor')
        }else{
          v.note='Ofrece trueque de madera, oro y raciones en la plaza.'
        }
      }else if(v.kind==='chronicler'){
        const target=w.people[w.mayor]&&awake(w,w.people[w.mayor])?w.people[w.mayor]:w.people.find(q=>awake(w,q))
        for(const q of w.people)if(awake(w,q)&&Math.hypot(q.x-v.x,q.y-v.y)<180)q.mood=cap(q.mood+4)
        if(target){
          v.note='Entrevistó a '+target.name+' para su crónica del valle.'
          news(w,12,v.name+' entrevistó a '+target.name+' en la plaza.',target.id,'visitor')
        }else{
          v.note='Recorrió la plaza tomando notas de la vida diaria.'
        }
      }else{
        for(const q of w.people)if(awake(w,q))q.mood=cap(q.mood+6)
        v.note='Ofreció un recital en la Plaza Mayor que animó a los vecinos.'
        news(w,5,v.name+' tocó en la Plaza Mayor ante los vecinos.',null,'visitor')
      }
    }
    return
  }
  if(minute===570&&(d%2===0||weekday(w)===6)){
    const base=archetypes[d%3]
    const start=nearest(1486,532),dest=nearest(794,421)
    w.visitor={
      kind:base.kind,name:base.name,role:base.role,avatar:base.avatar,
      node:start,x:points[start][0],y:points[start][1],
      route:path(start,dest),pace:4.2,walking:0,
      arrived:w.time,until:w.time+540,trades:0,doneEvent:false,note:''
    }
    news(w,8,base.name+' ('+base.role+') cruza el puente rumbo a la Plaza Mayor.',null,'visitor')
  }
}

export function tradeVisitor(w,offer){
  const v=w.visitor
  if(!v||v.kind!=='merchant')return {ok:false,msg:'No hay mercader en la plaza.'}
  if(v.trades>=2)return {ok:false,msg:'Ya se agotaron los trueques de esta visita.'}
  let msg
  if(offer==='wood'){
    if(w.food<25)return {ok:false,msg:'Necesitas al menos 25 raciones.'}
    w.food-=25;w.wood+=15;msg='Trueque: 25 raciones por 15 de madera.'
  }else if(offer==='gold'){
    if(w.food<25)return {ok:false,msg:'Necesitas al menos 25 raciones.'}
    w.food-=25;w.gold+=30;msg='Trueque: 25 raciones por 30 monedas.'
  }else if(offer==='buyWood'){
    if(w.gold<30)return {ok:false,msg:'Necesitas al menos 30 monedas.'}
    w.gold-=30;w.wood+=18;msg='Trueque: 30 monedas por 18 de madera.'
  }else return {ok:false,msg:'Oferta no válida.'}
  v.trades++
  advanceBoard(w,'trade',1)
  news(w,9,v.name+' · '+msg,null,'visitor')
  return {ok:true,msg}
}

export function snapshotDay(w){
  const d=1+Math.floor(w.time/1440)
  const entry={
    day:d,pop:population(w),gold:w.gold,food:w.food,wood:w.wood,
    minTemp:temperature((d-1)*1440+300),mayor:w.mayor,policy:w.policy,works:w.projects.length
  }
  w.chronicle??=[]
  const idx=w.chronicle.findIndex(e=>e.day===d)
  if(idx>=0)w.chronicle[idx]=entry
  else w.chronicle.push(entry)
  if(w.chronicle.length>30)w.chronicle.splice(0,w.chronicle.length-30)
  return entry
}

export function initVida(w){
  w.board??={day:-1,priority:null,tasks:[],completed:0}
  w.chronicle??=[]
  if(!('visitor' in w))w.visitor=null
  if(!w.board.tasks.length)refreshBoard(w)
  if(!w.chronicle.length)snapshotDay(w)
}

export function vidaTick(w,jobs){
  initVida(w)
  const minute=((w.time%1440)+1440)%1440
  if(minute===375)refreshBoard(w)
  if(minute===540){
    const f=festival(w)
    if(f.id)news(w,5,'Hoy se celebra: '+f.name+'.',null,'paper')
  }
  if(minute===1050&&weekday(w)===0&&w.food>=population(w)*2){
    for(const p of w.people)if(awake(w,p)){p.mood=cap(p.mood+6);p.full=cap(p.full+15)}
    news(w,3,'Merienda dominical en la plaza.',null,'vega')
  }
  if(minute===1260&&festival(w).id==='feast'){
    for(const p of w.people)if(awake(w,p))p.mood=cap(p.mood+8)
    news(w,5,'La fiesta de la plaza ilumina la noche.',null,'paper')
  }
  if(minute===1335)reflect(w,jobs)
  if(minute===1435)snapshotDay(w)
  visitorTick(w)
}

export function buildRecap(w,sinceTime,minutes,before=null){
  const seen=new Set()
  const recent=w.news.filter(e=>e.time>sinceTime)
  const source=recent.length?recent:w.news.slice(0,6)
  const highlights=[]
  for(const e of source){
    if(seen.has(e.text))continue
    seen.add(e.text)
    highlights.push({time:e.time,icon:e.icon,text:e.text,who:e.who,link:e.link})
    if(highlights.length>=8)break
  }
  const deltas=before?{
    pop:population(w)-before.pop,
    gold:w.gold-before.gold,
    food:w.food-before.food,
    wood:w.wood-before.wood
  }:null
  return {
    minutes,highlights,deltas,
    temp:temperature(w.time),
    festival:festival(w),
    visitor:w.visitor?{name:w.visitor.name,role:w.visitor.role}:null,
    boardDone:w.board?.tasks.filter(t=>t.done).length||0
  }
}
