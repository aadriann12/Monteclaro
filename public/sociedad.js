import {archiveHeadline} from './resumen.js'
import {cooling,remember} from './convivencia.js'
import {mind,contact} from './mente.js'
import {dramaticDialogue,clearDrama,boycottsShop} from './drama.js'
import {nearest,points,barrio,barrios,local} from './calles.js'

export const goals=['Vivir al día','Tener una tienda','Ganar la alcaldía','Ser popular','Formar una familia']
export const parties=['Mesa Común','Liga Mercantil','Techo y Barrio','Jardines Libres']
export const modes=['Pacífica','Realista','Caótica']
export const resident=p=>!p.dead
export const adult=p=>resident(p)&&p.age>=18
export const active=(w,p)=>adult(p)&&!(p.jail>w.time)
export const awake=(w,p)=>active(w,p)&&!p.bed
export const population=w=>w.people.filter(resident).length
export const currentDay=w=>1+Math.floor(w.time/1440)
export const district=p=>barrios[barrio(p.x,p.y)][0]
const roll=w=>(w.storySeed=(Math.imul(w.storySeed,1664525)+1013904223)>>>0)/4294967296
const pick=(w,a)=>a[Math.floor(roll(w)*a.length)]
const cap=x=>Math.min(100,Math.max(0,x))
const label=p=>p.name+' '+p.last
export function record(w,p,text){
  p.book.unshift([w.time,text])
  if(p.book.length>16)p.book.pop()
}
export function news(w,icon,text,who=null,link=null,cast){
  const e={time:w.time,icon,text,who,link,...(cast?{cast}:{})}
  archiveHeadline(w,e)
  w.events.unshift(e)
  w.events.length=Math.min(100,w.events.length)
  w.news.unshift(e)
  w.news.length=Math.min(70,w.news.length)
}
const storefronts=[
  ['Horno de Alba','Pan',453,310,1],['La cesta roja','Fruta',1064,465,4],
  ['El puente','Pescado',1194,474,3],['El molino','Trigo',192,180,0],
  ['La fragua','Utensilios',1123,319,6]
]
export function establish(w,name,product,x,y,owner,price=3){
  const s={id:w.shops.length,name,product,x,y,node:nearest(x,y+80),owner,price,stock:24,
    cash:45,sales:0,opened:true,staff:[],goods:['Herramientas','Utensilios'].includes(product)}
  w.shops.push(s)
  return s
}
const addresses=[[350,508],[465,756],[925,829],[1154,716],[1265,323],[1527,368],[1455,115],[803,285]]
export function addHome(w,x,y,owner=null){
  const id=w.homes.length
  w.homes.push({id,x,y,node:nearest(x,y+30),owner,rent:1+id%4,occupants:[]})
  return id
}
export function moveIn(w,p,id){
  const h=w.homes[id]
  if(!h||h.occupants.length>=9||p.address===id)return false
  const old=w.homes[p.address]
  if(old)old.occupants=old.occupants.filter(i=>i!==p.id)
  h.occupants.push(p.id);p.address=id;p.home=h.node
  if(p.bed){p.route=[];p.node=p.home;[p.x,p.y]=points[p.home];p.bed='asleep'}
  return true
}
export function settle(w,p,area,addr){
  Object.assign(p,{arrival:w.time,book:[],coins:30+Math.floor(roll(w)*145),age:19+Math.floor(roll(w)*42),
    goal:Math.floor(roll(w)*5),honesty:Math.floor(roll(w)*71)+30,temper:Math.floor(roll(w)*80),
    children:[],parents:[],trust:50,arrears:0})
  const h=w.homes[addr]??w.homes.filter(h=>barrio(h.x)===area&&h.occupants.length<9)
    .sort((a,b)=>a.occupants.length-b.occupants.length)[0]??w.homes.find(h=>h.occupants.length<9)
  if(h){
    moveIn(w,p,h.id)
    if(h.owner==null&&p.age>=18)h.owner=p.id
  }
  return p
}
// Oficio, carácter, aspiración, edad, historia y secreto del reparto inicial.
const founders=[
  [1,0,4,32,'Aprendí a hornear con mi abuela. Quiero reunir a todo el barrio los domingos.','Guardo un pan cada día para alguien que no puede pagar.'],
  [5,0,3,28,'Crecí en una habitación alquilada. Sueño con levantar una casa para cada familia.','Prometí a dos vecinos el mismo piso.'],
  [7,3,3,39,'Toco en la fuente y convierto los rumores del mercado en canciones.','Escribí la copla que enfadó al ayuntamiento.'],
  [3,1,1,34,'Salgo a pescar al alba. Algún día abriré una taberna junto al puente.','Sé dónde está la barca perdida del molino.'],
  [2,2,0,51,'Reparo puertas y bancos. Prefiero escuchar antes que opinar.','Escondí una carta bajo una tabla del puente.'],
  [6,1,2,42,'Dirijo la fragua y quiero que los artesanos tengan voz en el concejo.','Hice una copia de la llave de la alcaldía.'],
  [4,3,1,30,'Mi familia vende fruta desde hace años. Quiero organizar una feria nocturna.','Debo dinero a la panadería.'],
  [0,2,0,48,'Llevo el molino. Si la cosecha falla, soy quien tiene que dar la noticia.','Reservé semillas para la próxima sequía.'],
  [5,3,2,26,'Dibujo planos de día y preparo discursos para la asamblea por la noche.','A veces ensayo mis discursos frente a las gallinas.'],
  [0,0,4,29,'Cuido el huerto comunitario y busco con quién compartir mi casa.','Dejo flores en la puerta de mi amor en secreto.'],
  [6,3,3,24,'Quiero usar el metal que sobra en la fragua para hacer un reloj de plaza.','El primer prototipo funciona al revés.'],
  [4,1,1,37,'Conozco todos los precios del mercado. Ahorro para montar una librería.','Anoto en un cuaderno quién fía y quién paga.']
]
export function upgrade(w){
  if(w.society)return w
  Object.assign(w,{society:1,storySeed:w.seed,security:1,news:[],cases:[],shops:[],homes:[],talks:[],
    taxes:1,ordinances:[],drought:0})
  for(const [x,y] of addresses)addHome(w,x,y)
  w.people.forEach(p=>{
    settle(w,p,barrio(...points[p.home]))
    const [job,trait,goal,age,story,secret]=founders[p.id]
    Object.assign(p,{job,trait,goal,age,story,secret})
  })
  for(const [name,item,x,y,job] of storefronts){
    const owner=w.people.find(p=>p.job===job&&!w.shops.some(s=>s.owner===p.id))
    const s=establish(w,name,item,x,y,owner?.id??0)
    s.staff=w.people.filter(p=>p.job===job&&p.id!==s.owner&&!w.shops.some(t=>t.staff.includes(p.id))).slice(0,2).map(p=>p.id)
  }
  for(const q of w.projects)openProject(w,q)
  news(w,10,'Abre el mercado de Monteclaro. Ya hay '+w.shops.length+' negocios. ',null,'stores')
  return w
}
export const isOpen=(w,s)=>s.opened&&s.stock>0&&w.time%1440>=360&&w.time%1440<1320&&
  [s.owner,...s.staff].some(id=>w.people[id]&&awake(w,w.people[id]))
export function openProject(w,q){
  const {x,y}=q
  if(x==null)return
  if(q.type===3)return addHome(w,x,y)
  if(q.type===2){
    const owner=w.people.filter(p=>active(w,p)&&!w.shops.some(s=>s.owner===p.id)).sort((a,b)=>
      (b.goal===1)-(a.goal===1)||b.coins-a.coins)[0]
    if(owner)establish(w,'Frutería de '+owner.name,'Fruta',x,y-14,owner.id)
  }
}
function chooseShop(w,p,goods){
  const open=w.shops.filter(s=>s.goods===goods&&isOpen(w,s)&&s.price<=p.coins)
  const allowed=open.filter(s=>!boycottsShop(p,s))
  const list=allowed.length?allowed:(p.full<25?open:[])
  return list.sort((a,b)=>score(a)-score(b))[0]
  function score(s){return Math.hypot(s.x-p.x,s.y-p.y)+s.price*13-(p.regular===s.id?38:0)}
}
export function destination(w,p,a,dest){
  p.shop=null
  if(a===0){
    const employer=w.shops.find(s=>s.opened&&(s.owner===p.id||s.staff.includes(p.id)))
    if(employer)return employer.node
  }
  if(a===1||a===5&&p.coins>50&&roll(w)<.14){
    const s=chooseShop(w,p,a===5)
    if(s&&Math.hypot(s.x-p.x,s.y-p.y)<480){p.shop=s.id;return s.node}
  }
  if(a===3){
    const meeting=w.dialogues?.find(d=>d.until>w.time&&[d.a,d.b].includes(p.id))
    if(meeting)return meeting.node
    const friend=w.people[p.partner??Object.keys(p.friends).sort((a,b)=>p.friends[b]-p.friends[a])[0]]
    if(friend&&awake(w,friend)&&roll(w)<.35)return friend.route.at(-1)??friend.node
  }
  return dest
}
export function buy(w,p){
  const s=w.shops[p.shop]
  if(!s||s.node!==p.node||!isOpen(w,s)||s.price>p.coins)return false
  s.stock--;s.sales++;p.coins-=s.price;p.regular=s.id
  const tax=Math.min(s.price,w.taxes)
  w.gold+=tax;s.cash+=s.price-tax
  if(s.goods)p.mood=cap(p.mood+7)
  p.memories.unshift([w.time,'Compré '+s.product.toLowerCase()+' en '+s.name+' por '+s.price+' monedas.'])
  p.memories.length=Math.min(12,p.memories.length)
  if(s.sales===1)news(w,9,p.name+' estrenó la caja de '+s.name+'.',p.id,'shop:'+s.id)
  return true
}
export function wage(w,p){
  const s=w.shops.find(s=>s.opened&&s.staff.includes(p.id))
  const pay=s?Math.min(Math.max(0,s.cash-12),6):Math.min(w.gold,2)
  if(s)s.cash-=pay
  else w.gold-=pay
  p.coins+=pay
}
function dailyAccounts(w){
  for(const s of w.shops){
    if(!s.opened)continue
    const owner=w.people[s.owner]
    const stock=s.goods?'wood':'food'
    const qty=Math.max(0,Math.min(30-s.stock,s.cash,Math.floor(w[stock]/8)))
    w[stock]-=qty;s.stock+=qty;w.gold+=qty;s.cash-=qty
    const payment=Math.max(0,s.cash-45)
    if(owner&&!owner.dead){s.cash-=payment;owner.coins+=payment}
    if(!s.stock&&!s.cash){
      s.opened=false;news(w,9,s.name+' cerró por falta de fondos.',s.owner,'shop:'+s.id)
    }
  }
  for(const h of w.homes){
    const owner=w.people[h.owner]
    for(const id of h.occupants){
      const p=w.people[id]
      if(id===h.owner||!adult(p))continue
      const owed=h.rent+p.arrears,paid=Math.min(p.coins,owed)
      p.arrears=owed-paid;p.coins-=paid
      if(owner&&!owner.dead)owner.coins+=paid
      else w.gold+=paid
      if(p.arrears){p.party=2;p.mood=cap(p.mood-6)}
    }
  }
}
export function chat(w,p,q){
  if(!awake(w,p)||!awake(w,q))return
  const directed=p.drama?.target===q.id||q.drama?.target===p.id
  const dialogue=!directed&&w.dialogues?.find(d=>d.until>w.time&&((d.a===p.id&&d.b===q.id)||(d.b===p.id&&d.a===q.id)))
  if(dialogue){
    w.dialogues=w.dialogues.filter(d=>d!==dialogue)
    w.talks.unshift({...dialogue,time:w.time})
    w.talks.length=Math.min(40,w.talks.length)
    record(w,w.people[dialogue.a],w.people[dialogue.b].name+' me respondió «'+dialogue.answer+'»')
    record(w,w.people[dialogue.b],w.people[dialogue.a].name+' me dijo «'+dialogue.subject+'»')
    news(w,5,w.people[dialogue.a].name+' y '+w.people[dialogue.b].name+' hablaron en '+district(p)+'.',dialogue.a,'paper')
  }else{
    const d=dramaticDialogue(w,p,q,{a:mind(w,p),b:mind(w,q)})
    w.talks.unshift({time:w.time,a:p.id,b:q.id,subject:d.subject,answer:d.answer,
      ...(d.reply?{reply:d.reply}:{}),...(d.closing?{closing:d.closing}:{}),
      ...(d.tone?{tone:d.tone}:{}),...(d.tag?{tag:d.tag}:{})})
    w.talks.length=Math.min(40,w.talks.length)
    const rumor=p.rumor||q.rumor
    if(rumor)p.rumor=q.rumor=rumor
  }
  const tense=p.grudges?.[q.id]||q.grudges?.[p.id]||p.rival===q.id||q.rival===p.id||
    directed||(['tension','gossip','scheme'].includes(w.talks[0]?.tone)&&w.talks[0]?.tag!=='Inquietud')
  if(tense){p.lastCompany=q.lastCompany=w.time;return}
  contact(w,p,q)
  if(cooling(w,p.id,q.id))return
  if(p.partner==null&&q.partner==null&&p.friends[q.id]>=20&&roll(w)<(p.goal===4?.65:.16)&&
    !p.parents.includes(q.id)&&!q.parents.includes(p.id)&&!p.parents.some(id=>q.parents.includes(id))){
    if(p.courting===q.id||q.courting===p.id||p.friends[q.id]>=35){
      p.partner=q.id;q.partner=p.id
      delete p.courting;delete q.courting
      record(w,p,'Empecé una relación con '+label(q)+'.');record(w,q,'Empecé una relación con '+label(p)+'.')
      news(w,5,p.name+' y '+q.name+' son pareja.',p.id,null,[p.id,q.id])
    }else{
      p.courting=q.id;q.courting=p.id
      record(w,p,'Siento algo especial por '+label(q)+'.');record(w,q,'Siento algo especial por '+label(p)+'.')
      news(w,5,p.name+' y '+q.name+' empiezan a cortejarse.',p.id)
    }
  }
}
function family(w,birth){
  for(const p of w.people){
    if(!resident(p))continue
    if(currentDay(w)%12===0){
      p.age++
      if(p.age>85&&roll(w)<.22){death(w,p);continue}
    }
    const q=w.people[p.partner]
    if(!q||q.id<=p.id||!active(w,p)||!active(w,q))continue
    if(p.grudges?.[q.id]||q.grudges?.[p.id])continue
    if(roll(w)<.02){
      remember(w,p,q,'breakup')
      delete p.partner;delete q.partner;delete p.marriedAt;delete q.marriedAt
      record(w,p,'Terminó mi relación con '+q.name+'.');record(w,q,'Terminó mi relación con '+p.name+'.')
      news(w,5,p.name+' y '+q.name+' se separaron.',p.id,null,[p.id,q.id])
    }else if(!p.marriedAt&&!q.marriedAt){
      p.marriedAt=q.marriedAt=w.time
      moveIn(w,q,p.address)
      news(w,5,p.name+' y '+q.name+' se casaron.',q.id,null,[p.id,q.id])
    }else if(p.children.length<2&&q.children.length<2&&Math.min(q.age,p.age)<49&&population(w)<60&&w.people.length<300&&
      w.homes[p.address]?.occupants.length<9&&roll(w)<.09){
      const baby=birth(p)
      if(!baby)continue
      baby.age=0;baby.last=p.last;baby.coins=0;baby.parents=[p.id,q.id]
      p.children.push(baby.id);q.children.push(baby.id)
      record(w,p,'Nació '+baby.name+'.');record(w,q,'Nació '+baby.name+'.')
      news(w,5,'Nació '+label(baby)+' en '+district(baby)+'.',baby.id)
    }
  }
  if(currentDay(w)%12===0){
    const living=w.people.filter(resident)
    if(living.length){
      const bday=living[currentDay(w)%living.length]
      bday.mood=cap(bday.mood+10)
      const home=w.homes[bday.address]
      if(home)for(const id of home.occupants)if(id!==bday.id&&w.people[id]&&!w.people[id].dead)w.people[id].mood=cap(w.people[id].mood+5)
      if(bday.partner!=null&&w.people[bday.partner]&&!w.people[bday.partner].dead)w.people[bday.partner].mood=cap(w.people[bday.partner].mood+5)
      record(w,bday,'Celebré mi cumpleaños n.º '+bday.age+'.')
      news(w,5,'Hoy cumple '+bday.age+' años '+bday.name+'.',bday.id)
    }
  }
}
function death(w,p){
  delete p.trip
  p.dead=w.time
  for(const id of new Set([p.partner,...p.children,...p.parents,...Object.keys(p.friends).filter(id=>p.friends[id]>=50).map(Number)])){
    const relative=w.people[id]
    if(relative&&!relative.dead){relative.lost=p.name;relative.lossUntil=w.time+2880}
  }
  const topFriends=Object.keys(p.friends).sort((a,b)=>p.friends[b]-p.friends[a]).map(Number)
  const heir=[p.partner,...p.children,...topFriends].map(i=>w.people[i]).find(q=>q&&!q.dead)
  const adultHeir=[p.partner,...p.children,...topFriends].map(i=>w.people[i]).find(q=>q&&adult(q))
  const partner=w.people[p.partner]
  if(partner){delete partner.partner;delete partner.marriedAt;partner.mood=cap(partner.mood-35);record(w,partner,'Perdí a '+p.name+'.')}
  if(heir){heir.coins+=p.coins;record(w,heir,'Heredé '+p.coins+' monedas de '+p.name+'.')}
  else w.gold+=p.coins
  p.coins=0
  for(const q of w.people)delete q.friends[p.id]
  p.plan=null;p.source=null;p.shop=null
  delete p.bed;delete p.agenda;delete p.meet;delete p.courting;delete p.careFor;delete p.together;delete p.sickUntil
  clearDrama(p)
  w.dialogues=w.dialogues?.filter(d=>d.a!==p.id&&d.b!==p.id)
  for(const h of w.homes){
    h.occupants=h.occupants.filter(id=>id!==p.id)
    if(h.owner===p.id)h.owner=heir?.id??null
  }
  for(const s of w.shops) {
    s.staff=s.staff.filter(i=>i!==p.id)
    if(s.owner===p.id){
      s.owner=adultHeir?.id??s.staff[0]??w.people.find(q=>active(w,q))?.id
      s.staff=s.staff.filter(i=>i!==s.owner)
    }
  }
  if(p.id===w.mayor)w.mayor=w.people.find(q=>active(w,q))?.id??0
  news(w,12,'Ha fallecido '+label(p)+'.',p.id)
}

// El culpable se fija en el momento del incidente. Las tres pistas se conservan
// aunque después los sospechosos cambien de domicilio, empleo o situación.
export function incident(w,kind='Robo'){
  const group=w.people.filter(p=>awake(w,p))
  if(w.security===0||group.length<6)return
  const anger=p=>p.temper+(100-p.honesty)+(100-p.mood)+Math.min(15,p.arrears)
  const culprit=pick(w,group.sort((a,b)=>anger(b)-anger(a)).slice(0,5))
  const nearby=group.filter(q=>q!==culprit).sort((a,b)=>Math.hypot(a.x-culprit.x,a.y-culprit.y)-Math.hypot(b.x-culprit.x,b.y-culprit.y))
  const [victim,witness]=nearby
  const suspects=[culprit,nearby[2],nearby[3]]
  const turn=Math.floor(roll(w)*3)
  suspects.push(...suspects.splice(0,turn))
  const crime={id:(w.cases[0]?.id||0)+1,time:w.time,area:district(victim),x:victim.x,y:victim.y,
    kind,culprit:culprit.id,victim:victim.id,witness:witness.id,suspects:suspects.map(p=>p.id),clues:[],
    facts:['Declaración de '+label(witness)+'. Reconoció a alguien de '+barrios[barrio(...points[culprit.home])][0]+'.',
      'La ronda confirma que '+label(nearby[2])+' tenía coartada.',
      'Un recibo firmado sitúa a '+label(culprit)+' en el lugar a la hora del suceso.'],status:'Abierto'}
  if(kind==='Asesinato')death(w,victim)
  else {
    crime.loss=Math.min(15,victim.coins);victim.coins-=crime.loss;culprit.coins+=crime.loss
    victim.mood=cap(victim.mood-22);record(w,victim,'Me robaron '+crime.loss+' monedas.')
  }
  if(!victim.dead)victim.scaredUntil=w.time+720
  witness.scaredUntil=w.time+480
  witness.rumor='hubo un '+kind.toLowerCase()+' en '+crime.area
  record(w,witness,'Declaré en el caso '+crime.id+'.')
  w.cases.unshift(crime)
  w.cases.length=Math.min(40,w.cases.length)
  news(w,12,kind+' en '+crime.area+' · Caso '+crime.id,witness.id,'case:'+crime.id)
  return crime
}
export function investigate(w,c,i){
  if(!c||c.status!=='Abierto'||![0,1,2].includes(i)||c.clues.includes(i))return
  c.clues.push(i)
}
export function judge(w,c,id){
  if(!c||c.status!=='Abierto'||c.clues.length<2||!c.suspects.includes(id))return
  const p=w.people[id]
  if(id!==c.culprit){
    c.cleared=id
    news(w,6,'El tribunal absolvió a '+p.name+'. La búsqueda continúa.',id,'case:'+c.id)
    return
  }
  c.status=p.dead?'Archivado':'Resuelto'
  if(!p.dead){
    delete p.bed;delete p.agenda;delete p.meet;delete p.courting;delete p.careFor;delete p.together;delete p.sickUntil
    clearDrama(p)
    delete p.trip
    p.jail=Math.max(p.jail||0,w.time)+(c.kind==='Asesinato'?4320:720)
    p.route=[];p.node=nearest(794,348);[p.x,p.y]=points[p.node]
    p.wait=0;p.action=2;p.plan=null;p.source=null;p.shop=null;p.idea=''
    w.dialogues=w.dialogues?.filter(d=>d.a!==p.id&&d.b!==p.id)
    const back=Math.min(c.loss||0,p.coins)
    p.coins-=back
    const victim=w.people[c.victim]
    if(!victim.dead){
      victim.coins+=back
      if(c.kind==='Robo'){
        victim.grudges??={}
        victim.grudges[p.id]='Me robó monedas.'
        victim.friends[p.id]=0
      }
    }
    else w.gold+=back
    record(w,p,'Condena por el caso '+c.id+'.')
    if(p.id===w.mayor)w.mayor=w.people.find(q=>active(w,q))?.id??0
  }
  news(w,6,'Caso '+c.id+' cerrado · '+label(p)+'.',id,'case:'+c.id)
}
export function council(w){
  const mayor=w.people[w.mayor]
  const tax=[2,0,1,1][w.policy]
  const support=w.people.filter(p=>active(w,p)&&(p.party===w.policy||p.arrears&&w.policy===2||tax===0&&p.coins<50))
  const approved=support.length>w.people.filter(p=>active(w,p)).length/2
  if(approved)w.taxes=tax
  const rule={time:w.time,mayor:mayor.id,tax,support:support.length,approved}
  w.ordinances.unshift(rule)
  w.ordinances.length=Math.min(12,w.ordinances.length)
  news(w,6,parties[w.policy]+' gana la alcaldía con '+mayor.name+'.',mayor.id,'politics')
  if(w.security&&mayor.honesty<45&&w.gold>=25&&roll(w)<.24){
    w.gold-=25;mayor.coins+=25;mayor.trust=cap(mayor.trust-30)
    record(w,mayor,'Perdí la confianza del barrio al desviar fondos.')
    news(w,12,'La auditoría descubre un desvío de 25 monedas.',mayor.id)
  }
}
export function encounter(w){
  const free=w.people.filter(p=>awake(w,p)&&!(p.meet>w.time)&&p.action!==2&&w.time-(p.lastCompany??-100)>=12)
  for(const p of free){
    const q=free.find(q=>q.id>p.id&&p.drama?.target!==q.id&&q.drama?.target!==p.id&&!cooling(w,p.id,q.id)&&
      !w.dialogues?.some(d=>d.until>w.time&&[d.a,d.b].includes(p.id)&&[d.a,d.b].includes(q.id))&&Math.hypot(p.x-q.x,p.y-q.y)<72)
    if(!q)continue
    const tense=!!(p.grudges?.[q.id]||q.grudges?.[p.id]||p.rival===q.id||q.rival===p.id)
    if(!tense)for(const [a,b] of [[p,q],[q,p]])a.friends[b.id]=cap((a.friends[b.id]||0)+3)
    chat(w,p,q)
    return
  }
}
export function societyTick(w,birth){
  const minute=w.time%1440
  if(minute===360)dailyAccounts(w)
  if(minute===480)family(w,birth)
  if(w.time%180===0){
    for(const c of w.cases)if(c.status==='Abierto'){
      if(c.clues.length===3&&w.time-c.time>=1080)judge(w,c,c.culprit)
      else if(c.clues.length<3)investigate(w,c,[0,1,2].find(i=>!c.clues.includes(i)))
    }
  }
  if(minute===810||w.security===2&&minute===1200){
    if(w.security===2||w.security===1&&(w.cases.length===0||roll(w)<.25)){
      const violent=w.security===2?.32:currentDay(w)>1?.07:0
      incident(w,roll(w)<violent?'Asesinato':'Robo')
    }
  }
  for(const p of w.people){
    if(p.jail&&w.time>=p.jail){delete p.jail;p.action=5;p.wait=1;record(w,p,'Salí de prisión.');news(w,12,p.name+' ha recuperado la libertad.',p.id)}
  }
}
export function advance(w,seconds,tick){
  const minutes=Math.min(1440,Math.max(0,Math.floor(seconds/60)))
  for(let i=0;i<minutes;i++)tick(w)
  return minutes
}
