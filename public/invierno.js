// El tiempo atmosférico es ficticio y reproducible en los dos modos de juego.
// La mínima llega hacia las 05:00. Cada frente frío dura varios días.
export const temperature=t=>Math.round(-9-6*Math.cos((t-300)*Math.PI/720)-3*Math.sin(t*Math.PI/3600))
export const forecast=t=>Array.from({length:5},(_,i)=>({time:t+i*180,degrees:temperature(t+i*180)}))
export const storm=t=>temperature(t)<=-13
export const heatPerLog=360
const lived=h=>h.occupants.length>0
export const heated=h=>h?.heat>0
export const layers=t=>temperature(t)<=-8?2:1
export const needWarmth=p=>p.cold>=65
export const hearth=h=>!lived(h)?'Sin residentes':!heated(h)?'Sin calefacción':Math.floor(h.heat/60)+' h '+(h.heat%60)+' min de calor'
export const households=w=>w.homes.filter(lived)
export function stock(w,target=2){
  // Los hogares más fríos reciben primero una carga, también si escasea la madera.
  const houses=households(w).sort((a,b)=>a.heat-b.heat)
  let used=0
  for(let n=0;n<target;n++)for(const h of houses){
    if(w.wood<1)return used
    if(h.heat>n*heatPerLog)continue
    h.heat+=heatPerLog;w.wood--;used++
  }
  return used
}
export function prepare(w){
  for(const h of w.homes)h.heat??=0
  for(const p of w.people){
    p.cold??=0
    p.layers??=layers(w.time)
  }
  if(!w.winter){
    w.winter={supper:-1}
    stock(w)
  }
}
export function winterMinute(w,news){
  prepare(w)
  const minute=w.time%1440,temp=temperature(w.time),gear=layers(w.time)
  for(const h of w.homes)h.heat=Math.max(0,h.heat-1)
  if(minute%60===0||w.homes.some(h=>lived(h)&&!heated(h))&&w.wood){
    const used=stock(w)
    if(used&&minute%360===0)news(w,4,'Se reparten '+used+' cargas de leña para las estufas.',null,'winter')
  }
  if(minute===1020){
    const available=w.people.filter(p=>p.age>=18&&!p.dead&&!p.bed&&!(p.jail>w.time))
    const lead=available[Math.floor(w.time/1440)%available.length]
    if(lead){
      const extra=stock(w,3)
      const unheated=households(w).filter(h=>!heated(h)).length
      const msg=unheated?'Aún quedan '+unheated+' casas sin calefacción. Necesitamos leña.':
        extra?'Repartimos '+extra+' cargas extra de leña para esta noche.':'Las estufas están listas para esta noche.'
      lead.book.unshift([w.time,'Hice la ronda de invierno. '+msg])
      lead.book.length=Math.min(16,lead.book.length)
      news(w,4,lead.name+' revisó las estufas. «'+msg+'»',lead.id,'winter')
    }
  }
  if(minute===360)news(w,15,'Amanecemos a '+temp+' °C. Los vecinos preparan los abrigos y revisan la leña.',null,'winter')
  if(minute===1080)news(w,15,'Esta madrugada se esperan '+temperature(w.time+660)+' °C. Revisemos las estufas.',null,'winter')
  for(const p of w.people){
    if(p.dead||p.jail>w.time)continue
    p.layers=gear
    const inside=!p.route.length
    const home=inside&&p.node===p.home&&(p.bed||p.action===2||p.age<18)
    const shop=inside&&w.shops.some(s=>s.node===p.node&&(s.id===p.shop||p.action===0&&(s.owner===p.id||s.staff.includes(p.id))))
    if(home||shop||p.age<18){
      p.cold=Math.max(0,p.cold-(shop||heated(w.homes[p.address])?5:1))
    }else if((p.id+w.time)%5===0){
      const chill=Math.max(1,Math.ceil(-temp/3)+2-p.layers)
      p.cold=Math.min(100,p.cold+chill)
      if(needWarmth(p))p.energy=Math.max(0,p.energy-1)
    }
  }
}
export const diners=w=>w.people.filter(p=>!p.dead&&!p.bed&&!(p.jail>w.time))
export function soup(w,news){
  const day=Math.floor(w.time/1440),group=diners(w)
  if(w.winter.supper===day||!group.length||w.food<group.length)return false
  w.winter.supper=day
  w.food-=group.length
  for(const p of group){
    p.cold=Math.max(0,p.cold-40)
    p.full=Math.min(100,p.full+30)
    p.mood=Math.min(100,p.mood+5)
  }
  news(w,3,'La olla de Navidad reparte '+group.length+' platos de sopa caliente.',null,'winter')
  return true
}
