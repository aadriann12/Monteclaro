import {barrio} from './calles.js'

const districtColors=['#e7b96b','#86ceff','#ff9b7c','#89e1ae','#c694fa']

export function drawRelations(canvas,w,focusId,mode='all',onPick){
  if(!canvas)return
  const ctx=canvas.getContext('2d')
  const W=canvas.width,H=canvas.height
  ctx.clearRect(0,0,W,H)
  ctx.fillStyle='#111b2a'
  ctx.fillRect(0,0,W,H)

  const living=w.people.filter(p=>!p.dead)
  const chosen=new Set(living.map(p=>p.id))
  if(mode==='family'){
    for(const p of living)for(const pid of p.parents||[])if(w.people[pid])chosen.add(pid)
  }
  const list=[...chosen].map(id=>w.people[id]).slice(0,48)
  if(!list.length)return

  // Parejas juntas para que sus aristas sean legibles en el anillo.
  const ordered=[],placed=new Set()
  for(const p of list){
    if(placed.has(p.id))continue
    ordered.push(p);placed.add(p.id)
    const partner=p.partner!=null&&w.people[p.partner]
    if(partner&&chosen.has(partner.id)&&!placed.has(partner.id)){
      ordered.push(partner);placed.add(partner.id)
    }
  }

  const cx=W/2,cy=H/2,rx=W/2-34,ry=H/2-34
  const pos=new Map()
  ordered.forEach((p,i)=>{
    const a=i*Math.PI*2/ordered.length-Math.PI/2
    pos.set(p.id,[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry])
  })

  // Amistades
  if(mode==='all'||mode==='social'){
    for(const p of ordered){
      const [x1,y1]=pos.get(p.id)
      for(const [idStr,val] of Object.entries(p.friends||{})){
        const id=Number(idStr)
        if(id<=p.id||val<30||!pos.has(id))continue
        const [x2,y2]=pos.get(id)
        ctx.save()
        ctx.strokeStyle='#89e1ae'
        ctx.globalAlpha=Math.min(1,.35+val/160)
        ctx.lineWidth=val>=60?2.5:1.5
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
        ctx.restore()
      }
      if(p.rival!=null&&pos.has(p.rival)&&!w.people[p.rival]?.dead){
        const [x2,y2]=pos.get(p.rival)
        ctx.save()
        ctx.strokeStyle='#ff8b7b'
        ctx.lineWidth=2
        ctx.setLineDash([5,4])
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
        ctx.restore()
      }
      for(const gidStr of Object.keys(p.grudges||{})){
        const gid=Number(gidStr)
        if(!pos.has(gid)||w.people[gid]?.dead)continue
        const [x2,y2]=pos.get(gid)
        ctx.save()
        ctx.strokeStyle='#ff6b6b'
        ctx.lineWidth=1.8
        ctx.setLineDash([3,3])
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
        ctx.restore()
      }
      const crush=p.flirt!=null&&p.flirtUntil>w.time?p.flirt:p.courting
      if(crush!=null&&pos.has(crush)&&!w.people[crush]?.dead){
        const [x2,y2]=pos.get(crush)
        ctx.save()
        ctx.strokeStyle='#ff85c0'
        ctx.lineWidth=2
        ctx.setLineDash([2,3])
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
        ctx.restore()
      }
    }
  }

  // Familia y parejas
  if(mode==='all'||mode==='family'){
    for(const p of ordered){
      const [x1,y1]=pos.get(p.id)
      if(p.partner!=null&&p.partner>p.id&&pos.has(p.partner)){
        const [x2,y2]=pos.get(p.partner)
        ctx.save()
        ctx.strokeStyle='#ffda78'
        ctx.lineWidth=3
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
        ctx.restore()
      }
      for(const pid of p.parents||[]){
        if(!pos.has(pid))continue
        const [x2,y2]=pos.get(pid)
        ctx.save()
        ctx.strokeStyle='#7cc9ff'
        ctx.lineWidth=2
        ctx.setLineDash([4,4])
        ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x1,y1);ctx.stroke()
        ctx.restore()
      }
    }
  }

  // Nodos
  const nodes=[]
  ctx.textAlign='center'
  ctx.font='800 10px Nunito, system-ui, sans-serif'
  for(const p of ordered){
    const [x,y]=pos.get(p.id)
    const r=p.id===focusId?12:ordered.length>24?8:10
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fillStyle=p.dead?'#4b5064':districtColors[barrio(p.x,p.y)]||'#86ceff'
    ctx.fill()
    ctx.lineWidth=p.id===focusId?3:2
    ctx.strokeStyle=p.id===focusId?'#ffda78':'#101522'
    ctx.stroke()
    ctx.fillStyle='#101522'
    ctx.fillText(p.name[0],x,y+3.5)
    ctx.fillStyle=p.id===focusId?'#ffda78':'#e6eef5'
    ctx.fillText(p.name.slice(0,8),x,y+r+10)
    nodes.push({id:p.id,x,y})
  }

  const pick=e=>{
    const rect=canvas.getBoundingClientRect()
    const x=(e.clientX-rect.left)*W/rect.width
    const y=(e.clientY-rect.top)*H/rect.height
    return nodes.find(n=>Math.hypot(n.x-x,n.y-y)<18)
  }
  canvas.onmousemove=e=>{canvas.style.cursor=pick(e)?'pointer':'default'}
  canvas.onclick=e=>{
    const hit=pick(e)
    if(hit&&onPick)onPick(hit.id)
  }
}

export function drawCharts(canvas,chronicle){
  if(!canvas)return
  const ctx=canvas.getContext('2d')
  const W=canvas.width,H=canvas.height
  ctx.clearRect(0,0,W,H)
  ctx.fillStyle='#132030'
  ctx.fillRect(0,0,W,H)

  const rows=(chronicle||[]).slice(-30)
  if(!rows.length){
    ctx.fillStyle='#c6dce5'
    ctx.font='700 13px Nunito, system-ui, sans-serif'
    ctx.textAlign='center'
    ctx.fillText('Aún no hay registros diarios.',W/2,H/2)
    return
  }

  const plot=(top,height,title,series,unit='',fillColor=null)=>{
    const left=10,right=10,pw=W-left-right,pt=top+20,ph=height-28
    ctx.strokeStyle='#ffffff14'
    ctx.lineWidth=1
    for(let i=0;i<=2;i++){
      const y=pt+ph*i/2
      ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+pw,y);ctx.stroke()
    }
    ctx.fillStyle='#d8e6ee'
    ctx.font='800 11px Nunito, system-ui, sans-serif'
    ctx.textAlign='left'
    ctx.fillText(title,left,top+12)

    const all=series.flatMap(s=>rows.map(r=>r[s.key]))
    const min=Math.min(...all),max=Math.max(...all)
    const span=Math.max(1,max-min)
    const xAt=i=>rows.length===1?left+pw/2:left+pw*i/(rows.length-1)
    const yAt=v=>rows.length===1?pt+ph/2:pt+ph-(v-min)/span*ph

    const summary=series.map(s=>s.label+' '+rows.at(-1)[s.key]+unit).join(' · ')
    ctx.textAlign='right'
    ctx.fillStyle='#9fc4d4'
    ctx.fillText(summary,W-right,top+12)

    series.forEach(s=>{
      ctx.strokeStyle=s.color
      ctx.lineWidth=2
      ctx.beginPath()
      rows.forEach((r,i)=>{
        const x=xAt(i),y=yAt(r[s.key])
        if(i===0)ctx.moveTo(x,y)
        else ctx.lineTo(x,y)
      })
      if(rows.length>1)ctx.stroke()
      if(fillColor&&rows.length>1){
        ctx.save()
        ctx.lineTo(xAt(rows.length-1),pt+ph)
        ctx.lineTo(xAt(0),pt+ph)
        ctx.closePath()
        ctx.fillStyle=fillColor
        ctx.fill()
        ctx.restore()
      }
      ctx.fillStyle=s.color
      const lx=xAt(rows.length-1),ly=yAt(rows.at(-1)[s.key])
      ctx.beginPath();ctx.arc(lx,ly,3,0,Math.PI*2);ctx.fill()
    })
  }

  plot(6,84,'Tesoro y reservas',[
    {key:'gold',label:'Oro',color:'#ffda78'},
    {key:'food',label:'Raciones',color:'#89e1ae'},
    {key:'wood',label:'Madera',color:'#d69b6c'}
  ])
  plot(96,82,'Población',[
    {key:'pop',label:'Vecinos',color:'#89e1ae'}
  ],'','#89e1ae26')
  plot(184,80,'Temperatura mínima (°C)',[
    {key:'minTemp',label:'Mín',color:'#85dfff'}
  ],'°')
}
