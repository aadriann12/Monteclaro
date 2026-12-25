import {sign} from './relieve.js'
import {plots,facade} from './parcelas.js'
import {lamps,panorama,vegaOverlay} from './paisaje.js'
import {landscape,lights,flakes,scarf} from './navidad.js'
import {temperature} from './invierno.js'
import {weather} from './realismo.js'
import {dramaIcons,toneIcons} from './drama.js'
import {mind} from './mente.js'
import {barrios,barrio,points,mapWidth,mapHeight} from './calles.js'
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const canvas=document.querySelector('#view'),ctx=canvas.getContext('2d',{alpha:false})
const mini=document.querySelector('#mini'),mc=mini.getContext('2d')
const placeEl=document.querySelector('#place')
let lastPlace='',lastOverview=null,miniBg=null,miniKey=null
const tracks=[],lastTrack=new Map(),pulses=[],pulseCooldown=new Map()
const lampGlow=(()=>{
  const s=document.createElement('canvas');s.width=s.height=64
  const gc=s.getContext('2d'),g=gc.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(255,220,95,1)');g.addColorStop(1,'rgba(255,181,69,0)')
  gc.fillStyle=g;gc.fillRect(0,0,64,64)
  return s
})()
const [map,sprites,objects,buildings]=['villa','vecinos','objetos','obras'].map(name=>{
  const img = new Image()
  img.src='/assets/'+name+'.webp'
  return img
})
export const ready=Promise.all([map,sprites,objects,buildings].map(img=>img.decode()))
const base=()=>Math.max(.82,Math.max(innerWidth/1480,innerHeight/925))
let width=0,height=0,ratio=1,left,top,labels=[],targets=[],pointer,down=false
export const camera={x:793,y:514,z:base(),follow:null,selected:null}
const minZoom=()=>Math.max((width+1)/mapWidth,(height+1)/mapHeight)
export function go(x=793,y=514,z=base()){
  Object.assign(camera,{x,y,z,follow:null})
  constrain()
}
export function pan(dx,dy){
  camera.x+=dx;camera.y+=dy
  constrain()
}
function constrain(){
  const c=camera,min=minZoom()
  c.z=clamp(c.z,min,Math.max(5,base()*1.8,min*2))
  const dx=Math.min(mapWidth/2,width/2/c.z),dy=Math.min(mapHeight/2,height/2/c.z)
  c.x=clamp(c.x,dx,mapWidth-dx)
  c.y=clamp(c.y,dy,mapHeight-dy)
  left=c.x-width/2/c.z
  top=c.y-height/2/c.z
}
export function zoom(by,x=width/2,y=height/2) {
  const x0=left+x/camera.z,y0=top+y/camera.z
  camera.z*=by
  constrain()
  camera.x+=x0-left-x/camera.z
  camera.y+=y0-top-y/camera.z
  constrain()
}
function screen(x,y) {return [(x-left)*camera.z,(y-top)*camera.z]}
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
function sprite(img,n,x,y,sx,sy){
  const cols=4,rows=4
  const w=img.naturalWidth/cols,h=img.naturalHeight/rows
  ctx.drawImage(img,(n%cols)*w,Math.floor(n/cols)*h,w,h,Math.round(x-sx/2),Math.round(y-sy),sx,sy)
}
const storeSigns=[[558,391],[996,510],[1256,526],[216,270],[1010,378]]
function tag(x,y,text,focus=false,icon=-1) {
  ctx.font=(focus?'1000 15px':'900 13px')+' Nunito'
  const w=icon>=0?32:Math.ceil(ctx.measureText(text).width)+19,h=icon>=0?29:23
  x=Math.round(x);y=Math.round(y)
  const l=x-w/2
  if(!focus&&labels.some(([a,b,c])=>Math.abs(x-a)<(w+c)/2+12 && Math.abs(y-b)<42)) return
  labels.push([x,y,w])
  ctx.fillStyle=icon>=0?'#fff5d5':focus?'#ffda78':'#22243aee'
  ctx.strokeStyle='#211d28';ctx.lineWidth=2
  ctx.beginPath()
  ctx.roundRect(l,y-h,w,h,7)
  ctx.stroke();ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x-5,y-1);ctx.lineTo(x,y+4);ctx.lineTo(x+5,y-1)
  ctx.stroke();ctx.fill()
  if(icon>=0) sprite(objects,icon,x,y-3,23,23)
  else{
    ctx.fillStyle=focus?'#2a2433':'#fff8e4'
    ctx.textAlign='center'
    ctx.fillText(text,x,y-7)
  }
}
function ambience(t,z,world,winter) {
  // Brillos en el agua (río y laguna).
  ctx.fillStyle='#cef7ff'
  for(const [x,y,r] of [[1390,655,42],[1344,793,47],[1351,371,22],[1284,118,30],[2330,365,34]]) {
    for(let i=0;i<6;i++) {
      const ph=t*.003+i*3.23+x
      const [a,b]=screen(x+Math.sin(ph*.18)*r,y+Math.cos(i+x)*r*.36)
      ctx.globalAlpha=Math.max(0,Math.sin(ph))*.9
      ctx.fillRect(Math.floor(a),Math.floor(b),z*(1+i%3),z*.7)
    }
  }
  // Humo de chimenea solo en hogares con calefacción y comercios con fuego abiertos.
  const chimneys=[]
  if(world?.homes){
    for(const h of world.homes)if(h.occupants.length&&h.heat>0){
      const [fx,fy]=facade(h)
      chimneys.push([fx+6,fy-38])
    }
  }
  if(world?.shops){
    for(const s of world.shops)if(s.opened&&(s.goods||s.product==='Pan')){
      const [fx,fy]=facade(s)
      chimneys.push([fx+8,fy-36])
    }
  }
  for(const [x,y] of chimneys) {
    for(let i=0;i<4;i++) {
      const f=(t/2400+i/4)%1
      const [a,b]=screen(x+f*f*17,y-f*25)
      ctx.globalAlpha=.46*(1-f)
      ctx.fillStyle='#fff9e6'
      ctx.beginPath();ctx.arc(a,b,z*(2+4*f),0,Math.PI*2);ctx.fill()
    }
  }
  // Pájaros diurnos planeando por el valle
  const minute=((world?.time||600)%1440+1440)%1440
  if(minute>=390&&minute<=1140){
    ctx.strokeStyle='#223046'
    ctx.lineWidth=Math.max(1.2,1.6*z)
    ctx.globalAlpha=.65
    for(let i=0;i<3;i++){
      const bx=((t*(.018+i*.004)+i*740)%(mapWidth+200))-100
      const by=145+i*72+Math.sin(t*.0012+i*2.1)*18
      const [u,v]=screen(bx,by)
      if(u<-20||u>width+20||v<-20||v>height+20)continue
      const flap=Math.sin(t*.011+i*2.4)*4*z
      ctx.beginPath()
      ctx.moveTo(u-6*z,v-flap);ctx.quadraticCurveTo(u-2*z,v-3*z,u,v)
      ctx.quadraticCurveTo(u+2*z,v-3*z,u+6*z,v-flap)
      ctx.stroke()
    }
  }
  ctx.globalAlpha=1
}

function resize(){
  width=innerWidth;height=innerHeight;ratio=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
  constrain()
}
resize()
addEventListener('resize',resize)
const bubbleStyles={
  tension:['#ffe8e4','#9d2f2b','#8f1f1b'],
  gossip:['#f4eaff','#5f3585','#5b2b82'],
  flirt:['#ffe9f2','#a03668','#96295d'],
  scheme:['#fff2d6','#8a5a17','#824f0c'],
  reconcile:['#e5fbf0','#276d4f','#1d6344'],
  warm:['#fff9e6','#342238','#8c402c']
}
function voices(world,drawn,size,t){
  const limit=width<780?70:width<970?112:145
  const people=drawn.filter(({u,v,p})=>!p.bed&&p.age>=18&&u>limit&&u<width-30&&v>size+(width>780?173:211)&&v<height-88)
  if(!people.length)return
  const maxBubbles=width<780?2:3
  const placed=[],usedIds=new Set()
  const overlaps=(a,b)=>a[0]<b[0]+b[2]+6&&a[0]+a[2]+6>b[0]&&a[1]<b[1]+b[3]+6&&a[1]+a[3]+6>b[1]
  const drawBubble=(who,line,label,tone='warm')=>{
    if(!line||placed.length>=maxBubbles||usedIds.has(who.p.id))return false
    const max=Math.min(196,width-103),lines=['']
    ctx.font='800 13px Nunito'
    for(const word of line.split(' ')){
      const trial=(lines.at(-1)+' '+word).trim()
      if(ctx.measureText(trial).width<=max)lines[lines.length-1]=trial
      else if(lines.length===3){lines[2]=lines[2]+'…';break}
      else lines.push(word)
    }
    const w=Math.min(max,Math.max(...[label,...lines].map(l=>ctx.measureText(l).width)))+24,h=33+16*lines.length
    let x=Math.round(clamp(who.u-w/2,limit-13,width-w-9)),y=Math.round(who.v-size-h-10)
    const board=targets.find(o=>o.sign&&Math.abs(o.x-x-w/2)<(o.box[2]+w)/2&&Math.abs(o.y-y-h/2)<(h+o.box[3])/2)
    if(board){
      const edge=board.x+board.box[2]/2+6
      const before=board.x-board.box[2]/2-w-6
      if(edge+w<width-9)x=Math.round(edge)
      else if(before>limit-13)x=Math.round(before)
      else y=Math.round(board.y-h-22)
    }
    const box=[x,y,w,h]
    if(placed.some(b=>overlaps(box,b)))return false
    const [fill,stroke,labelColor]=bubbleStyles[tone]||bubbleStyles.warm
    const tip=clamp(who.u,x+13,x+w-13)
    ctx.save()
    ctx.strokeStyle=stroke;ctx.lineWidth=2.5
    ctx.fillStyle=fill
    ctx.beginPath();ctx.roundRect(x,y,w,h,11);ctx.fill();ctx.stroke()
    ctx.beginPath();ctx.moveTo(tip-7,y+h-1);ctx.lineTo(tip,y+h+7);ctx.lineTo(tip+7,y+h-1);ctx.stroke();ctx.fill()
    ctx.textAlign='left';ctx.fillStyle='#32243b'
    lines.forEach((l,i)=>ctx.fillText(l,x+12,y+36+i*16,w-24))
    ctx.font='1000 13px Nunito';ctx.fillStyle=labelColor;ctx.fillText(label,x+12,y+19,w-24)
    ctx.restore()
    targets.push({x:x+w/2,y:y+h/2,box,id:who.p.id})
    placed.push(box);usedIds.add(who.p.id)
    return true
  }

  // 1) Escenas recientes de 2-4 réplicas (priorizando tensión, chisme, coqueteo y complot)
  const talks=world.talks.filter(d=>world.time-d.time<4&&world.time>=d.time&&
    people.some(q=>q.p.id===d.a||q.p.id===d.b))
    .sort((x,y)=>Number(y.tone&&y.tone!=='warm')-Number(x.tone&&x.tone!=='warm')||y.time-x.time)
  for(const d of talks){
    if(placed.length>=maxBubbles)break
    const turns=[
      {who:d.a,other:d.b,text:d.subject},
      {who:d.b,other:d.a,text:d.answer},
      d.reply?{who:d.a,other:d.b,text:d.reply}:null,
      d.closing?{who:d.b,other:d.a,text:d.closing}:null
    ].filter(Boolean)
    if(!turns.length)continue
    const turn=turns[Math.floor(t/3600)%turns.length]
    const who=people.find(q=>q.p.id===turn.who)||people.find(q=>q.p.id===d.a||q.p.id===d.b)
    if(!who)continue
    const prefix=toneIcons[d.tone]?toneIcons[d.tone]+' ':''
    const otherName=world.people[turn.other]?.name||''
    drawBubble(who,turn.text,prefix+who.p.name+' → '+otherName,d.tone||'warm')
  }

  // 2) Vecino seguido/seleccionado o en plena misión dramática
  const focus=people.find(q=>q.focus)
  if(focus&&!usedIds.has(focus.p.id)){
    const m=mind(world,focus.p)
    const tone=focus.p.drama?.kind==='confront'?'tension':focus.p.drama?.kind==='gossip'?'gossip':focus.p.drama?.kind==='flirt'?'flirt':focus.p.drama?.kind==='campaign'?'scheme':focus.p.drama?.kind==='reconcile'?'reconcile':'warm'
    drawBubble(focus,m.thought,focus.p.name+' · '+m.label,tone)
  }
  for(const item of people){
    if(placed.length>=maxBubbles)break
    if(!(item.p.drama?.until>world.time))continue
    const m=mind(world,item.p)
    const tone=item.p.drama.kind==='confront'?'tension':item.p.drama.kind==='gossip'?'gossip':item.p.drama.kind==='flirt'?'flirt':item.p.drama.kind==='campaign'?'scheme':item.p.drama.kind==='reconcile'?'reconcile':'tension'
    drawBubble(item,m.thought,(dramaIcons[item.p.drama.kind]||'')+' '+item.p.name+' · '+m.label,tone)
  }

  // 3) Un pensamiento ambiental si queda hueco
  if(placed.length<maxBubbles&&t%12500<8200){
    const pick=people.filter(q=>!usedIds.has(q.p.id))
    if(pick.length){
      const who=pick[Math.floor(t/12500)%Math.min(4,pick.length)]
      drawBubble(who,mind(world,who.p).thought,who.p.name+' piensa…','warm')
    }
  }
}
export function draw(world,phase,options,t) {
  const c=camera, z=c.z, winter=options.winter!==false
  const placePos=p=>{
    if(p.bed==='asleep'&&world.homes[p.address]){
      return facade(world.homes[p.address])
    }
    const dest=points[p.route[0]]
    let x=p.x+p.side*.6, y=p.y+p.side*.6
    if(dest){
      const dx=dest[0]-p.x,dy=dest[1]-p.y
      const step=phase*Math.min(1,p.pace/(Math.hypot(dx,dy)||1))
      x+=dx*step;y+=dy*step
    }
    return [x,y]
  }
  if(c.follow!==null&&world.people[c.follow]){
    const [fx,fy]=placePos(world.people[c.follow])
    c.x=fx;c.y=fy
  }
  constrain()
  const ground=panorama(winter?landscape(map):map,world,winter,buildings)
  targets=[];labels=[]
  ctx.fillStyle='#171d2d'
  ctx.fillRect(0,0,width,height)
  ctx.imageSmoothingEnabled=true
  ctx.drawImage(ground,-left*z,-top*z,mapWidth*z,mapHeight*z)
  if(!reduce) ambience(t,z,world,winter)
  // Huellas suaves en la nieve
  if(winter&&!reduce){
    for(let i=tracks.length-1;i>=0;i--)if(t-tracks[i].t>8000)tracks.splice(i,1)
    ctx.fillStyle='rgba(78,101,152,.35)'
    for(const tr of tracks){
      const age=(t-tr.t)/8000
      const [tx,ty]=screen(tr.x,tr.y)
      if(tx<-10||tx>width+10||ty<-10||ty>height+10)continue
      ctx.globalAlpha=(1-age)*.42
      ctx.beginPath();ctx.ellipse(tx,ty,2.6*z,1.3*z,0,0,Math.PI*2);ctx.fill()
    }
    ctx.globalAlpha=1
  }
  ctx.imageSmoothingEnabled=true
  for(const q of [...world.projects,world.current].filter(Boolean)){
    const [a,b,size]=plots[q.site], [x,y]=screen(a,b)
    if(!q.end) {
      ctx.fillStyle='#222437';ctx.fillRect(x-19*z,y,38*z,4*z)
      ctx.fillStyle='#ffc058';ctx.fillRect(x-18*z,y+z,36*z*q.work/q.need,2*z)
    }
    targets.push({x,y:y-.42*size*z,r:.42*size*z,site:q.site})
  }

  const overview=z<=minZoom()+.01
  vegaOverlay(ctx,world,screen,z,reduce?0:t,targets,overview,winter,options.pins)
  if(winter){
    const [firX,firY]=screen(791,451)
    targets.push({x:firX,y:firY,box:[0,0,130*z,221*z],action:'winter'})
  }
  if(!overview){
    for(const s of world.shops){
      const [x,y]=screen(...facade(s))
      targets.push({x,y,r:Math.min(65,64*z),action:'shop:'+s.id})
      if(!options.pins)continue
      const [u,v]=s.id<5?screen(...storeSigns[s.id]):[x+42*z,y+19*z]
      const k=sign(ctx,u,v,Math.round(34*clamp(z,.86,1.35)),z,winter)
      const size=Math.round(23*clamp(z,.86,1.35))
      sprite(objects,s.goods?7:s.product==='Pan'?3:9,u,k+size/2,size,size)
      targets.push({sign:true,x:u,y:k,box:[0,0,34,30],action:'shop:'+s.id})
    }
    for(const h of world.homes){
      const [x,y]=screen(...facade(h))
      targets.push({x,y,r:49*z,action:'home:'+h.id})
    }
  }
  if(!overview){
    const [x,y]=screen(794,237)
    targets.push({x,y,r:42*z,action:'inside:0'})
  }
  const min=Math.min(width,height)
  const size=clamp(44*z,9,min<550?58:80)
  const visible=[]
  for(const p of world.people){
    if(p.dead||p.bed==='asleep'||p.jail>world.time)continue
    const [x,y]=placePos(p)
    if(x>=left-26&&y>=top-12&&x<left+width/z+26&&y<top+height/z+48)visible.push({p,x,y})
  }
  const drawn=[]
  visible.sort((a,b)=>a.y-b.y)
  const temp=temperature(world.time),wx=weather(world,winter)
  const time=world.time%1440
  const darkness=options.night?clamp(Math.max((465-time)/155,(time-1030)/150),0,1):0
  for(const {p,x,y} of visible) {
    if(winter&&!reduce&&p.route.length){
      const prev=lastTrack.get(p.id)
      if(!prev||Math.hypot(x-prev.x,y-prev.y)>=13){
        lastTrack.set(p.id,{x,y})
        tracks.push({x,y,t})
        if(tracks.length>140)tracks.shift()
      }
    }
    let [u,v]=screen(x,y)
    // Spread out people waiting at a single doorway.
    for(let i=0;i<5;i++){
      const other=drawn.find(q=>Math.abs(q.u-u)<size*.51&&Math.abs(q.v-v)<size*.46)
      if(!other)break
      u=other.u+size*.57
    }
    if(p.cold>=55&&!reduce)u+=Math.sin(t*.045+p.id)*.7
    const bob=p.route.length && !reduce ? Math.abs(Math.sin(.25*(p.walking+phase*p.pace)))*size*.082:0
    const s=p.age<18?size*.78:size
    const focus=c.selected===p.id||p.id===c.follow||pointer===p.id
    ctx.beginPath()
    ctx.ellipse(u,v,s*.37,s*.103,0,0,2*Math.PI)
    ctx.fillStyle=focus?'#fff2a1':'rgba(55,30,18,.44)'
    ctx.fill()
    if(focus) {ctx.strokeStyle='#faaf2f';ctx.lineWidth=2;ctx.stroke()}
    sprite(sprites,p.avatar,u,v+1-bob,Math.round(s*.92),Math.round(s))
    if(winter)scarf(ctx,p,u,v+1-bob,s)
    // Vaho al respirar bajo 0 °C
    if(temp<=0&&!reduce&&!overview){
      const breath=((t/1600)+p.id*.37)%1
      if(breath<.65){
        ctx.globalAlpha=(.65-breath)*.65
        ctx.fillStyle='#f4fbff'
        ctx.beginPath();ctx.arc(u+4*z+breath*5*z,v-s*.62-breath*8*z,Math.max(1.2,2.2*z),0,Math.PI*2);ctx.fill()
        ctx.globalAlpha=1
      }
    }
    // Objetos en mano y micro-gestos de actividad
    if(s>=22){
      if(p.firewood||p.trip?.id===1){
        ctx.fillStyle='#7c4b27';ctx.fillRect(u+s*.16,v-s*.38-bob,s*.24,s*.11)
        ctx.fillStyle='#c48952';ctx.fillRect(u+s*.18,v-s*.35-bob,s*.2,s*.04)
      }else if(p.trip?.id===0){
        ctx.strokeStyle='#7b5230';ctx.lineWidth=Math.max(1.2,1.6*z)
        ctx.beginPath();ctx.moveTo(u+s*.12,v-s*.25-bob);ctx.lineTo(u+s*.42,v-s*.72-bob);ctx.stroke()
      }else if(p.action===1){
        ctx.fillStyle='#e29b45';ctx.beginPath();ctx.ellipse(u+s*.18,v-s*.34-bob,s*.13,s*.08,0,0,Math.PI*2);ctx.fill()
      }
      if(p.trip?.id===4||(p.job===7&&p.action===0)){
        ctx.font='900 '+Math.round(Math.max(11,s*.32))+'px Nunito'
        ctx.fillStyle='#ffdf8a';ctx.textAlign='center'
        ctx.fillText('♪',u+s*.28,v-s*.86-((t*.015+p.id*4)%10))
      }
      if(p.sickUntil>world.time){
        ctx.fillStyle='#85dfff';ctx.strokeStyle='#152436';ctx.lineWidth=1.5
        ctx.beginPath();ctx.arc(u-s*.28,v-s*.68-bob,Math.max(3,s*.1),0,Math.PI*2);ctx.fill();ctx.stroke()
      }
      if(p.drama?.until>world.time&&dramaIcons[p.drama.kind]){
        ctx.font='13px Nunito';ctx.textAlign='center'
        ctx.fillText(dramaIcons[p.drama.kind],u+s*.34,v-s*.88-bob)
      }
    }
    if(darkness>.25&&p.route.length){
      ctx.globalAlpha=darkness*.85
      ctx.drawImage(lampGlow,u+s*.28-9*z,v-s*.32-9*z,18*z,18*z)
      ctx.globalAlpha=1
    }
    targets.push({x:u,y:v-s*.46,r:Math.max(12,s*.46),id:p.id})
    drawn.push({u,v,p,focus,x,y})
  }
  // Micro-reacciones al cruzarse en la calle
  if(!overview&&!reduce){
    for(let i=0;i<drawn.length;i++)for(let j=i+1;j<drawn.length;j++){
      const a=drawn[i],b=drawn[j]
      if(Math.hypot(a.x-b.x,a.y-b.y)>34)continue
      const k=a.p.id+'-'+b.p.id
      if(t-(pulseCooldown.get(k)||-99999)<18000)continue
      let glyph=''
      if(a.p.partner===b.p.id||a.p.courting===b.p.id)glyph='♥'
      else if(a.p.grudges?.[b.p.id]||b.p.grudges?.[a.p.id]||a.p.rival===b.p.id||b.p.rival===a.p.id)glyph='💢'
      else if((a.p.friends[b.p.id]||0)>=30)glyph='👋'
      if(!glyph)continue
      pulseCooldown.set(k,t)
      pulses.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2-24,glyph,t})
      if(pulses.length>12)pulses.shift()
    }
    for(let i=pulses.length-1;i>=0;i--){
      const pu=pulses[i],age=(t-pu.t)/1800
      if(age>=1){pulses.splice(i,1);continue}
      const [px,py]=screen(pu.x,pu.y-age*16)
      ctx.globalAlpha=1-age
      ctx.font='14px Nunito';ctx.textAlign='center'
      ctx.fillText(pu.glyph,px,py)
    }
    ctx.globalAlpha=1
  }
  const v=world.visitor
  if(v&&v.x>=left-26&&v.y>=top-12&&v.x<left+width/z+26&&v.y<top+height/z+48){
    const dest=points[v.route?.[0]]
    let vx=v.x,vy=v.y
    if(dest){
      const dx=dest[0]-v.x,dy=dest[1]-v.y
      const step=phase*Math.min(1,(v.pace||4.2)/(Math.hypot(dx,dy)||1))
      vx+=dx*step;vy+=dy*step
    }
    const [vu,vv]=screen(vx,vy)
    const bob=v.route?.length&&!reduce?Math.abs(Math.sin(.25*(v.walking+phase*(v.pace||4.2))))*size*.082:0
    ctx.beginPath()
    ctx.ellipse(vu,vv,size*.44,size*.14,0,0,2*Math.PI)
    ctx.fillStyle='rgba(255,218,120,.72)'
    ctx.fill()
    ctx.strokeStyle='#d49739';ctx.lineWidth=2;ctx.stroke()
    sprite(sprites,v.avatar,vu,vv+1-bob,Math.round(size*.96),Math.round(size*1.04))
    if(!overview)tag(vu,vv-size-10,'★ '+v.name.split(' ')[0],true)
    targets.push({x:vu,y:vv-size*.46,r:Math.max(14,size*.5),action:'visitor'})
  }
  if(options.night){
    if(darkness){
      ctx.fillStyle='rgba(20,25,81,'+darkness*.49+')'
      ctx.fillRect(0,0,width,height)
      ctx.globalAlpha=darkness*.9
      for(const [x,y] of [[710,213],[881,213],[474,358],[1125,343],[913,823],[1156,712],[451,752]]){
        const [u,v]=screen(x,y)
        ctx.drawImage(lampGlow,u-15*z,v-15*z,30*z,30*z)
      }
      for(const [x,y] of lamps){
        const [u,v]=screen(x,y-48)
        ctx.drawImage(lampGlow,u-26*z,v-26*z,52*z,52*z)
      }
      // Ventanas encendidas solo en casas donde queda alguien despierto
      for(const h of world.homes){
        if(!h.occupants.some(id=>world.people[id]&&!world.people[id].dead&&world.people[id].bed!=='asleep'))continue
        const [u,v]=screen(...facade(h))
        ctx.drawImage(lampGlow,u-14*z,v-34*z,28*z,28*z)
      }
      ctx.globalAlpha=1
    }
  }
  if(wx.id==='mist'){
    ctx.fillStyle='rgba(220,240,255,.14)'
    for(let i=0;i<3;i++){
      const mx=1260+((t*.012+i*320)%1200)
      const [u,v]=screen(mx,220+i*240)
      ctx.beginPath();ctx.ellipse(u,v,210*z,48*z,0,0,Math.PI*2);ctx.fill()
    }
  }
  if(wx.id==='rain'&&!winter&&!reduce){
    ctx.strokeStyle='rgba(175,215,255,.45)';ctx.lineWidth=1.2
    ctx.beginPath()
    for(let i=0;i<85;i++){
      const rx=((i*97.3+t*.22)%width+width)%width
      const ry=((i*131.7+t*.55)%height+height)%height
      ctx.moveTo(rx,ry);ctx.lineTo(rx-4,ry+11)
    }
    ctx.stroke()
  }
  if(winter)lights(ctx,screen,z,reduce?0:t,options.night&&(time<435||time>=1060))
  if(winter&&options.snow&&!reduce)flakes(ctx,t,width,height,world.time)
  if(!overview){
    for(const h of world.homes){
      const sleepers=h.occupants.filter(id=>world.people[id]?.bed==='asleep')
      if(!sleepers.length)continue
      const [x,y]=screen(...facade(h))
      const focus=sleepers.includes(c.follow)||sleepers.includes(c.selected)
      tag(x,y-20*z,'☾  Zzz · '+sleepers.length,focus)
      targets.push({x,y:y-20*z,r:34,action:'home:'+h.id})
    }
  }
  const center=([x,y])=>Math.hypot(x-width/2,y-height/2)
  if(lastOverview!==overview){
    lastOverview=overview
    document.body.classList.toggle('overview-mode',overview)
  }
  drawn.sort((a,b)=>Number(b.focus)-Number(a.focus)||center([a.u,a.v])-center([b.u,b.v]))
  for(const {u,v,p,focus} of drawn){
    if(focus || (options.names && !overview && labels.length<(width<600?4:8) && v>125&&v<height-50 && u>26&&u<width-26)) {
      if(!focus&&targets.some(o=>o.sign&&Math.abs(o.x-u)<o.box[2]/2+26&&Math.abs(o.y-v+size+20)<28))continue
      if(!focus && labels.some(([a,b])=>Math.hypot(a-u,b-v+size)<Math.min(135,width*.15))) continue
      if(!focus && drawn.some(q=>q.p!==p && Math.abs(q.u-u)<36+size*.36 && q.v<v-14 && q.v>v-size-34)) continue
      const icon=!focus && (labels.length===1||labels.length===4||labels.length===7)
      const n=labels.length
      tag(u,v-size-9,p.name,focus,icon?[p.job===2?4:p.job===6?7:p.job===4?2:3,3,15,5,7,5][p.action]:-1)
      if(labels.length>n) targets.push({x:u,y:v-size-19,r:19,id:p.id})
    }
  }
  if(overview && width>580){
    for(const [name,x,y] of barrios){const [u,v]=screen(x,y);tag(u,v,name)}
  }
  if(!overview&&options.bubbles)voices(world,drawn,size,t)
  if(mini.offsetParent!==null){
    if(miniKey!==ground||miniBg?.dataset.phase!==ground.dataset.phase){
      miniKey=ground
      miniBg=document.createElement('canvas');miniBg.width=360;miniBg.height=136
      miniBg.dataset.phase=ground.dataset.phase
      miniBg.getContext('2d').drawImage(ground,0,0,360,136)
    }
    mc.drawImage(miniBg,0,0)
    mc.fillStyle='rgba(22,27,42,.35)'
    mc.beginPath();mc.rect(0,0,360,136)
    const frame=[left*360/mapWidth,top*136/mapHeight,width/z*360/mapWidth,height/z*136/mapHeight]
    mc.rect(...frame);mc.fill('evenodd')
    mc.strokeStyle='#18192d';mc.lineWidth=7;mc.strokeRect(...frame)
    mc.strokeStyle='#fff6d8';mc.lineWidth=4;mc.strokeRect(...frame)
  }
  const currentPlace=barrios[barrio(c.x,c.y)][0]
  if(lastPlace!==currentPlace){
    lastPlace=currentPlace
    placeEl.textContent=currentPlace
  }
}

function hit(x,y) {
  return targets.findLast(o=>o.box?Math.abs(x-o.x)<o.box[2]/2&&Math.abs(y-o.y)<o.box[3]/2:Math.hypot(x-o.x,y-o.y)<o.r)
}
export function controls(select,open,stopFollow,act) {
  let drag=false,start,prevDist,prevMid
  const pointers=new Map()
  const dist=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  const mid=()=>{const [a,b]=pointers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    down=true;drag=pointers.size>1
    if(drag){prevDist=dist();prevMid=mid()}
    else prevMid=null
    start={x:e.clientX,y:e.clientY}
  }
  canvas.onpointermove=e=>{
    const x=e.clientX,y=e.clientY
    if(!down||!pointers.has(e.pointerId)) {
      const item=hit(x,y)
      canvas.style.cursor=item?'pointer':'grab'
      pointer=item?.id
      return
    }
    const prev=pointers.get(e.pointerId)
    pointers.set(e.pointerId,{x,y})
    if(pointers.size===2) {
      const d=dist(),m=mid()
      if(prevMid){
        stopFollow()
        camera.x-=(m.x-prevMid.x)/camera.z
        camera.y-=(m.y-prevMid.y)/camera.z
        constrain()
      }
      if(prevDist && d) zoom(d/prevDist,m.x,m.y)
      prevDist=d;prevMid=m
    } else {
      if(!drag&&Math.hypot(start.x-x,start.y-y)>4) drag=true
      if(drag){
        stopFollow()
        camera.x-=(x-prev.x)/camera.z
        camera.y-=(y-prev.y)/camera.z
        constrain();pointer=null
      }
    }
  }
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId)
    down=!!pointers.size
    if(pointers.size<2){prevDist=null;prevMid=null}
    if(drag)return
    const item=hit(e.clientX,e.clientY)
    if(item?.id!=null)select(item.id)
    else if(item?.site!=null)open('works')
    else if(item?.action)act(item.action)
    else if(camera.z<=minZoom()+.01) go(left+e.clientX/camera.z,top+e.clientY/camera.z)
    else open(null)
  }
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);down=!!pointers.size;if(pointers.size<2){prevDist=null;prevMid=null}}
  canvas.onpointerleave=()=>{pointer=null}
  canvas.ondblclick=e=>{if(!hit(e.clientX,e.clientY))zoom(1.5,e.clientX,e.clientY)}
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY,-140,140)*.002),e.clientX,e.clientY)
  },{passive:false})
  const move=e=>{
    const r=mini.getBoundingClientRect()
    stopFollow()
    go((e.clientX-r.left)*mapWidth/r.width,(e.clientY-r.top)*mapHeight/r.height,Math.max(camera.z,1.1))
  }
  mini.onpointerdown=e=>{mini.setPointerCapture(e.pointerId);move(e)}
  mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))move(e)}
}

export function miniature(canvas,banner=false,winter=true,w){
  const ground=winter?landscape(map):map
  if(banner)return canvas.getContext("2d").drawImage(ground,240,255,730,305,0,0,canvas.width,canvas.height)
  canvas.getContext('2d').drawImage(panorama(ground,w,winter,buildings),0,0,canvas.width,canvas.height)}

export function regionPreview(canvas,w,winter,l){
  const ground=panorama(winter?landscape(map):map,w,winter,buildings)
  const width=l?620:1040,height=width*canvas.height/canvas.width
  const x=l?clamp(l.x-width/2,1586,mapWidth-width):1586
  const y=l?l.y-height/2-75:35
  canvas.getContext('2d').drawImage(ground,x,y,width,height,0,0,canvas.width,canvas.height)
}
