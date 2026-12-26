// Memoria compartida de conflictos presenciados. Cada pareja tiene su
// propio historial aunque un mismo vecino participe en varias historias.
export const pairKey=(a,b)=>a<b?a+'-'+b:b+'-'+a
export const memoryOf=(w,a,b)=>w.drama?.bonds?.find(r=>r.pair===pairKey(a,b))
export const cooling=(w,a,b)=>(memoryOf(w,a,b)?.until??0)>w.time
const affinity=(p,q)=>(p.friends[q.id]||0)+(p.partner===q.id?55:0)+
  (p.address===q.address?10:0)+(p.favors?.[q.id]?20:0)-(p.grudges?.[q.id]?45:0)
const cap=n=>Math.min(100,Math.max(0,n))
const shift=(p,q,delta)=>p.friends[q.id]=cap((p.friends[q.id]||0)+delta)

export function remember(w,p,q,event,reason='',witnesses=[]){
  const pair=pairKey(p.id,q.id)
  const old=memoryOf(w,p.id,q.id)
  const record={pair,a:p.id,b:q.id,event,time:w.time,
    until:w.time+({peace:720,rejected:720,breakup:1440,fight:210}[event]||120),
    reason:String(reason||old?.reason||'').replace(/[.!]+$/,'').slice(0,100),
    fights:event==='peace'?0:Math.min(5,(old?.fights||0)+Number(event==='fight'))}
  // Solo quien estuvo allí puede tomar partido o mediar. Elegimos un
  // testigo por escena y evitamos que toda la plaza cambie de bando a la vez.
  if(event==='fight'){
    const watched=witnesses.map(t=>({t,left:affinity(t,p),right:affinity(t,q)}))
      .sort((a,b)=>Math.max(b.left,b.right)-Math.max(a.left,a.right)||a.t.id-b.t.id)
    const bridge=watched.find(x=>Math.min(x.left,x.right)>=22&&x.t.honesty>=55&&Math.abs(x.left-x.right)<30)
    const partisan=watched.find(x=>Math.max(x.left,x.right)>=30&&Math.abs(x.left-x.right)>=25)
    if(bridge){
      record.mediator=bridge.t.id
      record.until=w.time+100
    }else if(partisan){
      const {t,left,right}=partisan
      const [friend,opponent]=left>right?[p,q]:[q,p]
      record.ally=t.id;record.backs=friend.id
      shift(t,opponent,-9);shift(opponent,t,-5);shift(friend,t,8)
      friend.supportUntil=w.time+180
      friend.companion=t.name
    }
  }
  w.drama.bonds=[record,...(w.drama.bonds||[]).filter(r=>r.pair!==pair)].slice(0,48)
  return record
}

export function acceptsPeace(w,p,q){
  const r=memoryOf(w,p.id,q.id)
  const mediator=w.people[r?.mediator]
  const help=mediator&&!mediator.dead&&!q.grudges?.[mediator.id]?22:0
  const trust=(q.friends[p.id]||0)+(q.favors?.[p.id]?15:0)+(q.address===p.address?8:0)
  return q.temper+8*Math.max(0,(r?.fights||0)-1)<65+help+Math.min(25,trust)
}

// La prioridad cambia con la relación, el tiempo transcurrido y si la
// última disculpa funcionó. Nadie puede reaccionar por un tercero ausente.
export function nextConflict(w,pool){
  const eligible=new Map(pool.map(p=>[p.id,p]))
  let best
  for(const p of pool){
    for(const id of Object.keys(p.grudges||{})){
      const q=eligible.get(Number(id))
      if(!q||q===p||cooling(w,p.id,q.id))continue
      const r=memoryOf(w,p.id,q.id)
      const ally=w.people[r?.mediator]
      const mediated=ally&&!ally.dead&&!p.grudges?.[ally.id]
      const stake=affinity(p,q)+45
      const repair=mediated||p.trait===0||stake>=48||r?.fights>=2
      const hurt=r?.event==='rejected'&&w.time-r.time<1440
      const kind=hurt?'avoid':repair?'reconcile':p.temper<45?'avoid':'confront'
      const score=(mediated?85:0)+(r?Math.min(30,(w.time-r.time)/60):42)+
        (p.partner===q.id?24:0)+(p.favors?.[q.id]?20:0)+p.temper*.18-(kind==='avoid'?20:0)
      if(!best||score>best.score)best={p,q,score,kind,mediator:mediated?ally.id:null,reason:p.grudges[id]}
    }
  }
  return best
}

export function socialMemory(w,p){
  const r=w.drama?.bonds?.find(b=>w.time-b.time<=2880&&[b.a,b.b,b.ally,b.mediator].includes(p.id))
  if(!r)return ''
  const a=w.people[r.a],b=w.people[r.b]
  if(!a||!b)return ''
  if(r.mediator===p.id)return 'Vi discutir a '+a.name+' y '+b.name+'. Me importan los dos.'
  if(r.ally===p.id&&w.people[r.backs])return 'Me puse de parte de '+w.people[r.backs].name+' en la discusión.'
  const other=p===a?b:a
  if(r.event==='peace')return 'Hice las paces con '+other.name+'. Quiero que dure.'
  if(r.event==='rejected')return p===a?other.name+' no aceptó mis disculpas. Le dejaré espacio.':'Aún no puedo perdonar a '+other.name+'.'
  if(r.event==='breakup')return 'Lo mío con '+other.name+' se acabó. Necesito tiempo.'
  if(w.people[r.mediator])return 'Después de discutir con '+other.name+', quizá '+w.people[r.mediator].name+' pueda ayudarnos.'
  if(w.people[r.ally])return w.people[r.ally].name+(r.backs===p.id?' me defendió cuando discutí con ':' se puso de parte de ')+other.name+'.'
  return 'Discutí con '+other.name+'. '+(r.fights>1?'Ya van varias veces.':'Todavía me ronda la cabeza.')
}
