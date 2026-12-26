// Minutos civiles en la península, sin depender de la zona del dispositivo.
const formatter=new Intl.DateTimeFormat('es-ES',{
  timeZone:'Europe/Madrid',hourCycle:'h23',year:'numeric',month:'2-digit',
  day:'2-digit',hour:'2-digit',minute:'2-digit'
})
export function madrid(ms=Date.now()){
  const parts=Object.fromEntries(formatter.formatToParts(ms).map(({type,value})=>[type,Number(value)]))
  return Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute)/60000
}

export const bedtime=p=>22*60+30+(p.id*7)%30
export const wakeTime=p=>6*60+(p.id*11)%30
export const resting=(p,minute)=>minute>=bedtime(p)||minute<wakeTime(p)

// El calendario de la partida conserva sus propios días. La hora es la de
// Madrid. Al cambiar de huso estacional solo salta el reloj civil.
function realign(w,delta){
  if(!delta)return
  const old=w.time
  w.time+=delta
  if(w.drought>old)w.drought+=delta
  w.lastVote+=delta
  if(w.current?.nextShift>old)w.current.nextShift+=delta
  if(w.visitor){
    w.visitor.arrived+=delta
    w.visitor.until+=delta
  }
  for(const m of w.playerMarks||[])m.time+=delta
  if(w.drama){
    if(w.drama.nextBeat>old)w.drama.nextBeat+=delta
    for(const pl of w.drama.plots||[]){
      pl.started+=delta;pl.updated+=delta
      if(pl.resolved!=null)pl.resolved+=delta
    }
    for(const b of w.drama.bonds||[]){b.time+=delta;b.until+=delta}
    for(const s of w.drama.stories||[])s.time+=delta
    for(const g of w.drama.gossip||[])g.time+=delta
  }
  if(w.vega){
    for(const key of ['nextVisit','nextBuild','ripe','regrow'])if(w.vega[key]>old)w.vega[key]+=delta
  }
  for(const p of w.people){
    if(p.nextTrip>old)p.nextTrip+=delta
    if(p.jail>old)p.jail+=delta
    if(p.sickUntil>old)p.sickUntil+=delta
    if(p.drama?.until>old)p.drama.until+=delta
    if(p.flirtUntil>old)p.flirtUntil+=delta
    if(p.avoidUntil>old)p.avoidUntil+=delta
    if(p.agenda)p.agenda.until+=delta
    if(p.meet)p.meet+=delta
    if(p.plan!=null)p.planTime+=delta
    if(p.scaredUntil>old)p.scaredUntil+=delta
    if(p.lossUntil>old)p.lossUntil+=delta
    if(p.jealousUntil>old)p.jealousUntil+=delta
    if(p.supportUntil>old)p.supportUntil+=delta
    if(p.lastCompany!=null)p.lastCompany+=delta
    if(p.arrival!=null)p.arrival+=delta
  }
  for(const d of w.dialogues||[])d.until+=delta
}

export function syncMadrid(w,ms,simulate,tick,alignSleep){
  const instant=Math.floor(ms/60000)
  if(instant===w.syncedAt)return 0
  const wall=madrid(ms)
  const elapsed=instant-w.syncedAt
  const first=!Number.isFinite(elapsed)
  const count=simulate&&!first?Math.min(1440,Math.max(0,elapsed)):0
  // Para ausencias largas se procesa solo el último día. El primer enlace
  // del reloj respeta el historial de las partidas que usaban tiempo ficticio.
  const start=count?madrid((instant-count)*60000):wall
  w.calendarStart??=Math.floor(start/1440)-Math.floor(w.time/1440)
  const diff=start%1440-w.time%1440
  const repeatedHour=!first&&elapsed>=0&&elapsed<60&&diff<0&&diff>=-60
  const jump=repeatedHour?diff:(diff+1440)%1440
  if(jump)realign(w,jump)
  if(first||jump||!simulate||elapsed>count)alignSleep(w)
  const offset=wall-start-count
  if(!offset){
    for(let i=0;i<count;i++)tick(w,count===1)
  }else{
    // El cambio de hora ocurre con la villa dormida. No se repiten ni
    // se omiten los eventos de las 06:00, de mediodía o de medianoche.
    let prev=start
    for(let i=instant-count+1;i<=instant;i++){
      const local=madrid(i*60000)
      realign(w,local-prev-1)
      tick(w)
      prev=local
    }
  }
  w.syncedAt=instant
  return count
}
