import {pairKey} from './convivencia.js'

// Guardamos aparte los hitos para que las compras y encargos no los expulsen
// del diario antes de que el visitante vuelva. Los enlaces salen de esta lista.
function category(e){
  const t=e.text
  if(/^case:\d+$/.test(e.link))return ['Justicia',/^Asesinato/.test(t)?100:80,e.link]
  if(/^Ha fallecido /.test(t))return ['Despedida',96]
  if(/^Nació /.test(t))return ['Nacimiento',83]
  if(/ se separaron\.$/.test(t))return ['Ruptura',88]
  if(/ se casaron\.$/.test(t))return ['Boda',75]
  if(/ son pareja\.$/.test(t))return ['Nueva pareja',61]
  if(/ se mudó .* por deudas /.test(t))return ['Mudanza',72]
  if(/^Se corre el secreto de /.test(t))return ['Secreto',57]
  if(/^La auditoría descubre /.test(t))return ['Corrupción',82,'politics']
  if(e.link==='politics'&&/gana la alcaldía/.test(t))return ['Elecciones',71,'politics']
  if(e.link==='works'&&/^Abre /.test(t))return ['Apertura',66,'works']
  if(e.link==='vega'&&/¡Inauguramos /.test(t))return ['Inauguración',76,'vega']
  if(e.link==='vega'&&/Turno \d+ de /.test(t))return ['Obras',32,'vega']
  if(/^shop:\d+$/.test(e.link)&&/ cerró | abrió /.test(t))return ['Comercio',54,e.link]
}
export function archiveHeadline(w,e){
  if(!category(e))return
  w.headlines??=[]
  w.headlines.unshift({...e})
  w.headlines.length=Math.min(60,w.headlines.length)
}

const tags={breakup:'Ruptura',clash:'Conflicto',triangle:'Celos',house:'Convivencia',
  doubt:'Desconfianza',politics:'Alianzas',rumor:'Rumor'}
const pair=cast=>'pareja:'+pairKey(cast[0],cast[1])
function plotCard(s){
  const cast=s.cast
  const label=s.ending?'Reconciliación':/rumor/i.test(s.title)?'Rumor':tags[s.kind]||'En la villa'
  const title=s.ending?s.text:s.title
  const score=s.ending?79:s.kind==='breakup'?92:Math.min(84,26+s.heat*.7)
  const key=s.kind==='politics'?'alcaldía':cast.length>=2?pair(cast):'trama:'+s.plot
  return {time:s.time,cast,key,label,score,title,text:s.ending?s.context:title===s.text?'':s.text,link:'drama',icon:5}
}

function newsCard(w,e){
  const attrs=category(e)
  if(!attrs)return
  const [label,score,link]=attrs
  const cast=e.cast||[e.who].filter(Number.isInteger)
  const item={time:e.time,label,score,link,cast,key:link||e.text,title:e.text,text:'',icon:e.icon}
  if(label==='Justicia'){
    const c=w.cases?.find(x=>'case:'+x.id===link)
    if(c){
      const victim=w.people[c.victim],closed=/ cerrado /.test(e.text)
      item.score=c.kind==='Asesinato'?100:closed?82:75
      item.title=c.kind+' en '+c.area
      item.text=closed?e.text:/^El tribunal/.test(e.text)?e.text:'Caso '+c.id+' abierto'+(victim?' · Víctima: '+victim.name:'')
      item.cast=[c.victim,closed?e.who:c.witness]
    }
  }else if(cast.length>=2)item.key=pair(cast)
  else if(label==='Secreto'){
    item.title='Se filtró el secreto de '+(w.people[e.who]?.name||'un vecino')
    item.text=e.text.includes('«')?e.text.slice(e.text.indexOf('«')):''
  }else if(label==='Elecciones')item.key='alcaldía'
  return item
}

export function highlights(w,since){
  const within=e=>e.time>since&&e.time<=w.time
  const history=w.drama?.stories||[]
  const old=(w.drama?.plots||[]).filter(p=>!p.resolved&&!history.some(s=>s.plot===p.id))
    .map(p=>({...p,plot:p.id,time:p.updated,text:p.summary}))
  const changes=[...history,...old].filter(within).map(plotCard)
  for(const e of [...(w.headlines||[]),...w.news].filter(within)){
    // El asesinato y el fallecimiento de su víctima cuentan una sola historia.
    if(/^Ha fallecido /.test(e.text)&&w.cases?.some(c=>c.kind==='Asesinato'&&c.time===e.time&&c.victim===e.who))continue
    const card=newsCard(w,e)
    if(card)changes.push(card)
  }
  // Una resolución sustituye al conflicto anterior. Una ruptura sigue siendo
  // relevante aunque los implicados vuelvan a hablar más tarde.
  changes.sort((a,b)=>b.time-a.time||b.score-a.score)
  const current=new Map()
  for(const card of changes){
    const known=current.get(card.key)
    if(!known)current.set(card.key,card)
    else if(card.label==='Ruptura'&&!['Boda','Nueva pareja','Ruptura'].includes(known.label)){
      if(known.label==='Reconciliación')card.text='Después hicieron las paces.'
      current.set(card.key,card)
    }
  }
  // Favorecer consecuencias recientes y variedad de protagonistas.
  const cards=[...current.values()],out=[],used=new Set()
  const rank=c=>c.score-Math.min(24,(w.time-c.time)/60)-c.cast.slice(0,2).filter(id=>used.has(id)).length*12-
    (out.some(item=>item.label===c.label)?14:0)
  while(out.length<3&&cards.length){
    cards.sort((a,b)=>rank(b)-rank(a)||b.time-a.time)
    const c=cards.shift()
    const ids=c.cast.filter(id=>Number.isSafeInteger(id)&&w.people[id]).slice(0,3)
    const who=ids[0]
    const link=c.link==='drama'&&who!=null?'person:'+who:c.link||(who!=null?'person:'+who:'paper')
    out.push({...c,cast:ids,who,link})
    ids.forEach(id=>used.add(id))
  }
  return out
}
