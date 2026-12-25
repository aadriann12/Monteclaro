import {temperature} from './invierno.js'
import {active,awake,adult,establish,moveIn,news,record} from './sociedad.js'

const cap=n=>Math.max(0,Math.min(100,n))
const socials=['introvert','ambivert','extrovert']
const socialLabels={introvert:'Introvertido',ambivert:'Equilibrado',extrovert:'Extrovertido'}
const favSpots=['la fuente','el puente','el pinar','el horno','la laguna','el mercado']
const voiceStyles=['cálido','directo','práctico','soñador']

export function weather(w,winter=true){
  const t=w.time,temp=temperature(t)
  const day=Math.floor(t/1440)
  const minute=((t%1440)+1440)%1440
  const block=Math.floor(minute/180)
  if(winter&&temp<=-13)return {id:'blizzard',label:'Ventisca',bad:true}
  if(minute>=330&&minute<540&&(day+block)%3===0)return {id:'mist',label:'Niebla matinal',bad:false}
  if((day*5+block)%4===0)return winter?{id:'snow',label:'Nevada suave',bad:false}:{id:'rain',label:'Lluvia',bad:true}
  return {id:'clear',label:'Despejado',bad:false}
}

export function profileOf(p){
  const social=socials[((p.id*3+(p.trait||0))%3+3)%3]
  return {
    social,
    socialLabel:socialLabels[social],
    favSpot:favSpots[((p.id*5+(p.job||0))%6+6)%6],
    voiceStyle:voiceStyles[((p.trait||0)%4+4)%4]
  }
}

export function initRealismo(w){
  w.playerMarks??=[]
}

export function notePlayerAction(w,kind,text){
  initRealismo(w)
  w.playerMarks.unshift({time:w.time,kind,text})
  w.playerMarks.length=Math.min(6,w.playerMarks.length)
}

export function addGrudge(p,targetId,reason,penalty=18){
  p.grudges??={}
  p.grudges[targetId]=reason
  p.friends[targetId]=Math.max(0,(p.friends[targetId]||0)-penalty)
}

export function socialExchange(w,p,q){
  // 1) Devolución de favores o préstamos pendientes
  let traded=false
  for(const [debtor,creditor] of [[p,q],[q,p]]){
    const favor=debtor.favors?.[creditor.id]
    if(favor&&debtor.coins>=40){
      const amt=Math.min(debtor.coins,favor.amount)
      debtor.coins-=amt;creditor.coins+=amt
      delete debtor.favors[creditor.id]
      if(!Object.keys(debtor.favors).length)delete debtor.favors
      creditor.friends[debtor.id]=Math.min(100,(creditor.friends[debtor.id]||0)+6)
      record(w,debtor,'Devolví '+amt+' monedas a '+creditor.name+'.')
      record(w,creditor,debtor.name+' me devolvió las '+amt+' monedas que le presté.')
      traded=true
    }
  }
  // 2) Préstamo solidario si un amigo va justo de monedas
  if(!traded){
    for(const [lender,borrower] of [[p,q],[q,p]]){
      if(lender.coins>=35&&(borrower.arrears>0||borrower.coins<12)&&
         (lender.friends[borrower.id]||0)>=25&&!borrower.favors?.[lender.id]){
        lender.coins-=10;borrower.coins+=10
        borrower.favors??={}
        borrower.favors[lender.id]={amount:10,note:'Me prestó 10 monedas.'}
        borrower.friends[lender.id]=Math.min(100,(borrower.friends[lender.id]||0)+12)
        record(w,lender,'Presté 10 monedas a '+borrower.name+'.')
        record(w,borrower,lender.name+' me prestó 10 monedas.')
        news(w,5,lender.name+' echó una mano a '+borrower.name+' con 10 monedas.',lender.id)
        break
      }
    }
  }
  // 3) Confidencias (activar p.secret cuando hay confianza media-alta)
  for(const [a,b] of [[p,q],[q,p]]){
    if(a.secret&&!a.secretRevealed&&(a.friends[b.id]||0)>=50){
      b.known??=[]
      if(!b.known.some(k=>k.about===a.id)){
        b.known.unshift({about:a.id,text:a.secret,from:a.id,time:w.time})
        b.known.length=Math.min(5,b.known.length)
        record(w,a,'Confié mi secreto a '+b.name+'.')
        record(w,b,a.name+' me confió un secreto.')
      }
    }
  }
  // 4) Chismorreo y filtración de secretos
  for(const [speaker,listener] of [[p,q],[q,p]]){
    if(!speaker.known?.length)continue
    const rumor=speaker.known.find(k=>k.about!==speaker.id&&k.about!==listener.id&&
      (speaker.honesty<60||speaker.grudges?.[k.about])&&
      !listener.known?.some(x=>x.about===k.about))
    if(!rumor)continue
    listener.known??=[]
    listener.known.unshift({about:rumor.about,text:rumor.text,from:speaker.id,time:w.time})
    listener.known.length=Math.min(5,listener.known.length)
    const owner=w.people[rumor.about]
    if(owner&&!owner.dead&&!owner.secretRevealed){
      const knowers=w.people.filter(x=>adult(x)&&x.known?.some(e=>e.about===rumor.about)).length
      if(knowers>=3){
        owner.secretRevealed=w.time
        owner.mood=cap(owner.mood-10)
        addGrudge(owner,speaker.id,'Filtró mi secreto.',22)
        record(w,owner,'Se filtró mi secreto por la plaza.')
        news(w,12,'Se corre el secreto de '+owner.name+': «'+owner.secret+'»',owner.id,'paper')
      }
    }
  }
  // 5) Caminar juntos si hay buena sintonía y sin rencores
  if(!p.trip&&!q.trip&&(p.partner===q.id||(p.friends[q.id]||0)>=40)&&
     !p.grudges?.[q.id]&&!q.grudges?.[p.id]&&(w.time+p.id+q.id)%3===0){
    p.together=q.id;q.together=p.id
  }
}

export function deliverCare(w,helper,sick){
  sick.sickUntil=Math.max(w.time,sick.sickUntil-360)
  if(sick.sickUntil<=w.time)delete sick.sickUntil
  sick.mood=cap(sick.mood+15)
  helper.mood=cap(helper.mood+10)
  sick.friends[helper.id]=Math.min(100,(sick.friends[helper.id]||0)+10)
  delete helper.careFor
  record(w,sick,helper.name+' me trajo caldo caliente.')
  record(w,helper,'Llevé caldo caliente a '+sick.name+'.')
  news(w,3,helper.name+' llevó caldo caliente a '+sick.name+'.',helper.id)
}

export function realismoTick(w){
  initRealismo(w)
  const minute=((w.time%1440)+1440)%1440

  // Enfriamiento suave de amistades poco frecuentes (asimétrico según carácter)
  if(minute===270){
    for(const p of w.people){
      if(!adult(p))continue
      const prof=profileOf(p)
      if(prof.social==='extrovert')continue
      if(w.time-(p.lastCompany??w.time)<=360)continue
      for(const idStr of Object.keys(p.friends||{})){
        const id=Number(idStr),val=p.friends[id]
        if(val>12&&id!==p.partner&&!p.parents.includes(id)&&!p.children.includes(id)){
          p.friends[id]=val-1
          break
        }
      }
    }
  }

  // Control horario de resfriados por frío intenso
  if(minute%60===25){
    for(const p of w.people){
      if(p.sickUntil&&w.time>=p.sickUntil)delete p.sickUntil
      if(awake(w,p)&&p.cold>=75&&!(p.sickUntil>w.time)&&(w.time+p.id*17)%5===0){
        p.sickUntil=w.time+1440
        record(w,p,'He pillado un resfriado por el frío.')
        news(w,15,p.name+' ha cogido un resfriado y descansa en casa.',p.id)
      }
    }
  }

  // Iniciativa económica: abrir puesto propio si el vecino ahorra suficiente
  if(minute===600&&Math.floor(w.time/1440)>=2&&w.shops.length<8&&w.food>=60){
    const entrepreneur=w.people.find(p=>awake(w,p)&&p.goal===1&&p.coins>=85&&!w.shops.some(s=>s.owner===p.id))
    const lot=entrepreneur&&w.homes.find(h=>!w.shops.some(s=>Math.hypot(s.x-h.x,s.y-h.y)<70))
    if(entrepreneur&&lot){
      entrepreneur.coins-=45;w.food-=24
      const s=establish(w,'Puesto de '+entrepreneur.name,'Pan',lot.x-20,lot.y+35,entrepreneur.id,4)
      record(w,entrepreneur,'Abrí '+s.name+' con mis ahorros.')
      news(w,9,entrepreneur.name+' ahorró lo suficiente y abrió '+s.name+'.',entrepreneur.id,'shop:'+s.id)
    }
  }

  // Independencia de jóvenes adultos al cumplir 18 si hay vivienda libre
  if(minute===510){
    for(const p of w.people){
      if(!active(w,p)||p.age<18||p.coins<30||!p.parents.length)continue
      const home=w.homes[p.address]
      if(!home||!p.parents.some(id=>home.occupants.includes(id)))continue
      const other=w.homes.find(h=>h.id!==p.address&&h.occupants.length<6)
      if(other){
        moveIn(w,p,other.id)
        record(w,p,'Me independicé en mi nueva casa.')
      }
    }
  }
}
