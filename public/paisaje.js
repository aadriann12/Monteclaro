import {snowman} from './navidad.js'
import {foliage,shadow,grain,sign} from './relieve.js'
import {structure,townPlots} from './parcelas.js'
import {mapWidth,mapHeight,trails} from './calles.js'
import {places,stage,progress,shifts} from './vega.js'

// Mosaico de dos píxeles. La decoración usa su propia semilla y nunca altera
// los sorteos de los vecinos. Solo se vuelve a pintar al cambiar de fase.
let base,season,scene,key
export const lamps=[[1655,484],[1880,473],[2140,450],[2427,469],[1963,703],[2132,732],[2136,318]]
const ink='#39293c',dark='#623b34',oak='#a76439',light='#e8a65a',cream='#fff0c1'
const box=(c,x,y,w,h,t)=>{c.fillStyle=t;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(c,x,y,rx,ry,col){
  c.fillStyle=col
  for(let i=-ry;i<=ry;i+=2){
    const w=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)))
    c.fillRect(Math.round(x-w),Math.round(y+i),2*w,2)
  }
}
function beam(c,x,y,u,v,size,color){
  c.strokeStyle=color;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function boulder(c,x,y,w,snow){
  oval(c,x,y,w,Math.ceil(w*.62), '#414458')
  oval(c,x,y-3,w-2,Math.ceil(w*.55),'#84829a')
  oval(c,x-2,y-6,w*.77,Math.ceil(w*.36),snow?'#fff':'#c6c3b4')
}
function land(winter,ground){
  const dst=document.createElement('canvas')
  dst.width=mapWidth-1586+32;dst.height=mapHeight
  const pix=document.createElement('canvas');pix.width=dst.width/2;pix.height=dst.height/2
  const c=pix.getContext('2d')
  c.scale(.5,.5);c.translate(-1554,0)
  let seed=427
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const grass=winter?['#dbeaff','#eff6ff','#c6d9f4','#fff','#acbfdf']:['#8ecc40','#acde43','#7cba37','#c4e84d','#639931']
  const lake=(x,y)=>Math.hypot((x-2382)/203,(y-205)/150)+Math.sin(y*.066)*.046+Math.cos(x*.037)*.06+Math.sin((x+y)*.09)*.023
  const water=['#066587','#017999','#0097ad','#00b9c3','#34d9d4','#ccfffb','#665f60','#88766e']
  for(let y=0;y<992;y+=2)for(let x=1554;x<mapWidth;x+=2){
    if(x<Math.min(1586,1583+Math.sin(y*.045)*5+Math.cos(y*.11)*3))continue
    const a=lake(x,y)
    if(a<1.04){
      const wave=Math.sin(x*.073+y*.2)+.5*Math.sin(y*.47-x*.057)+rand()*.55
      const n=a<.88?Math.min(3,Math.max(0,Math.floor(.79+a*1.95+wave*.68))):a<.94?3:a<.975?4:a<.995?5:a<1.02?6:7
      box(c,x,y,2,2,water[n]);continue
    }
    const n=Math.sin(x*.027+y*.033)+Math.sin(y*.064)+Math.cos(x*.042-y*.04)+rand()
    box(c,x,y,2,2,grass[n>1.3?1:n<-.9?2:0])
  }
  for(let i=0;i<5300;i++){
    const x=1593+rand()*1035,y=rand()*992
    if(lake(x,y)<.96){
      if(i%5===0)box(c,x,y,3+rand()*13,2,i%2?'#99edfa':'#61d6df')
      continue
    }
    const color=grass[i%5]
    box(c,x,y,7,3,color);box(c,x+3,y-2,3,3,color)
    if(!winter&&i%18===0){
      box(c,x,y-6,3,9,'#55874a');box(c,x-3,y-6,8,4,i%36?'#fe7770':'#ffb937');box(c,x,y-8,3,4,cream)
    }
  }
  const lines=[]
  c.lineCap=c.lineJoin='round'
  for(const [size,col] of [[62,grass[1]],[52,winter?'#c3d4ea':'#b7d845'],[48,'#d7ad73'],[46,winter?'#f2d5a5':'#ffd78b']]){
    for(const trail of trails){
      c.beginPath()
      for(let j=0;j<trail.length;j+=2){
        c.lineTo(trail[j],trail[j+1])
        if(j&&size===62)lines.push(trail.slice(j-2,j+2))
      }
      c.lineWidth=size;c.strokeStyle=col;c.stroke()
    }
  }
  const onPath=(x,y,min)=>lines.some(([a,b,u,v])=>{
    const f=Math.max(0,Math.min(1,((x-a)*(u-a)+(y-b)*(v-b))/((u-a)**2+(v-b)**2)))
    return Math.hypot(x-a-f*(u-a),y-b-f*(v-b))<min
  })
  for(const [a,b,u,v] of lines)for(let k=0;k<160;k++){
    const t=rand(),dx=u-a,dy=v-b,len=Math.hypot(dx,dy)
    const edge=k%3!==0,offset=edge?(k%2?1:-1)*(20+rand()*8):rand()*38-19
    const x=a+t*dx-offset*dy/len,y=b+t*dy+offset*dx/len
    const col=edge&&Math.abs(offset)>23&&!onPath(x,y,22)?grass[k%3]:k%4?'#ffe6b4':'#eaba84'
    box(c,x,y,2+rand()*6,edge?4:2,col)
  }
  for(let i=0;i<90;i++){
    const a=i*.0698,x=2382+220*Math.cos(a),y=205+162*Math.sin(a)
    if(!onPath(x,y,38)&&lake(x,y)>1.01){
      if(i%2)boulder(c,x,y,7+i%9,winter)
      else for(let j=-2;j<=2;j++)beam(c,x,y,x+j*4,y-15-rand()*14,3,j%2?'#7b9635':'#e2af41')
    }
  }
  const trees=[]
  for(let i=0;i<980;i++){
    const x=1593+rand()*1051,y=rand()*1060
    const dense=x<1650||x>2540||y<160||y>857||x<1840&&y<310
    const h=(dense?78:45)+rand()*67
    if(!dense&&rand()<.65||lake(x,y)<1.07||onPath(x,y,58)||onPath(x,y-h*.62,44)||
      places.some(l=>Math.abs(l.x-x)<123&&y>l.y-170&&y<l.y+124)||
      trees.some(([a,b])=>Math.hypot(a-x,b-y)<(dense?44:78)))continue
    trees.push([x,y,h])
  }
  trees.push([1706,299,122],[1769,277,142],[1823,297,100])

  for(let i=0;i<165;i++){
    const x=1600+rand()*1015,y=rand()*984
    if(lake(x,y)<1.06||onPath(x,y,49)||places.some(l=>Math.hypot(x-l.x,y-l.y)<115))continue
    if(i%3)boulder(c,x,y,8+i%8,winter)
    else trees.push([x,y,52])
  }
  for(const x of [1718,1738,1809,1830])trees.push([x,302+x%20,52])
  const dest=dst.getContext('2d');dest.imageSmoothingEnabled=false
  dest.drawImage(pix,0,0,dst.width,dst.height)
  dest.translate(-1554,0)
  dest.imageSmoothingEnabled=true
  for(const y of [65,128,214,287,366,443,503,662,750,843,939,1017])trees.push([1599,y,96+grain(y,0)*28])
  trees.push([1822,441,93],[1786,455,71],[1989,441,65],[2276,689,63],[2222,661,91],[2310,644,89],[2371,702,71],[2543,529,80],[1797,846,90],[2075,618,66])
  trees.sort((a,b)=>a[1]-b[1]).forEach(([x,y,h])=>{
    const type=h<=52?2:x>1670&&x<1840&&y<310?0:grain(x,y)>.51?1:grain(y,x)>.73?2:0
    foliage(ground,dest,x,y,h*(type===0?1:type===1?.83:.85),type,grain(x+1,y)>.5)
  })
  for(const [x,y] of lamps)lantern(dest,x,y,winter)
  if(winter){
    snowman(dest,1960,480)
    snowman(dest,2505,615)
  }
  return dst
}
function lantern(c,x,y,winter){
  shadow(c,x,y,10)
  box(c,x-4,y-56,8,56,ink);box(c,x-2,y-54,4,50,dark);box(c,x-2,y-54,2,50,oak)
  box(c,x-7,y-9,14,9,ink);box(c,x-5,y-7,10,5,'#766777')
  box(c,x-6,y-9,12,2,winter?'#eef6ff':'#b09a84')
  box(c,x-8,y-57,16,19,ink)
  box(c,x-6,y-55,12,14,'#dc6326');box(c,x-4,y-54,8,12,'#ffc237')
  box(c,x-2,y-52,4,8,'#fff7b2')
  for(let i=0;i<5;i++){
    box(c,x-10+2*i,y-58-2*i,20-4*i,3,ink)
    box(c,x-8+2*i,y-58-2*i,16-4*i,2,winter?'#c3d6e8':'#967157')
  }
}
function building(c,l,s,winter,crop,sheet){
  const {id,x,y}=l
  if(s){
    const type=id===4?4:id===3?6:1
    structure(c,sheet,type,x,y-24,198,winter,[0,.15,.57,.79,.92,1][s])
    if(s===5&&id===3){
      for(const a of [-78,26]){
        const u=x+a,v=y-40
        shadow(c,u+26,v+8,26)
        box(c,u,v-5,52,15,ink);box(c,u+2,v-3,48,11,dark)
        box(c,u+2,v+2,48,3,oak);box(c,u+1,v,50,2,light)
        if(crop)for(let j=0;j<5;j++){
          const px=u+6+j*10
          oval(c,px,v-7,6,6,'#245038');oval(c,px-1,v-9,4,4,'#67ac3b')
          box(c,px-3,v-11,4,2,'#b4d351')
          if(crop>1){oval(c,px,v-5,3,3,'#da3526');box(c,px-1,v-7,2,2,'#ffb356')}
        }
      }
    }
    return
  }
  // Cuatro estacas, con la cuerda tendida entre ellas y huellas en el suelo.
  for(let i=0;i<41;i++){
    const u=x+grain(i,x)*128-64,v=y-35-grain(i,y)*41
    box(c,u,v,3,2,winter?'#aabed6':'#a48c41')
  }
  c.save()
  c.setLineDash([6,4]);c.strokeStyle='#7d4d2c';c.lineWidth=1.5
  c.strokeRect(x-68,y-77,136,42)
  for(const a of [x-68,x+68])for(const b of [y-69,y-27]){
    shadow(c,a,b,6)
    box(c,a-3,b-14,6,16,ink);box(c,a-2,b-13,4,14,oak)
    box(c,a-2,b-13,2,11,light);box(c,a-3,b-15,6,3,winter?'#fff':cream)
  }
  c.restore()
}
export function panorama(ground,w,winter,sheet){
  if(season!==winter){season=winter;base=land(winter,ground);key=null}
  const state=[w.current?.site,...places.slice(2).map(l=>stage(w,l.id)),w.vega.crop,...w.projects.map(q=>q.site+'-'+q.type),w.current?.type,w.current?.work].join()
  if(key!==state){
    key=state
    scene??=document.createElement('canvas')
    scene.dataset.phase=Number(winter)+","+key
    scene.width=mapWidth;scene.height=mapHeight
    const c=scene.getContext('2d')
    c.drawImage(ground,0,0,1586,992);c.drawImage(base,1554,0)
    townPlots(c,sheet,w,winter)
    for(const l of places.slice(2))building(c,l,stage(w,l.id),winter,w.vega.crop,sheet)
  }
  return scene
}
export function vegaOverlay(ctx,w,screen,z,t,targets,overview,winter,pins){
  const [a,b]=screen(1586,0)
  if(a>innerWidth)return
  ctx.save()
  ctx.translate(a,b);ctx.scale(z,z);ctx.translate(-1586,0)
  for(let i=0;i<28;i++){
    const y=170+Math.sin(i*9.1)*102,x=2378+Math.cos(i*13.8)*119
    const d=Math.sin(t*.0016+i)*5
    box(ctx,x+d,y,12+d,2,'#b4ffff')
  }
  for(const p of w.people){
    if(!p.trip||p.route.length||p.bed||p.dead||p.jail>w.time)continue
    const {id,build}=p.trip,x=p.x,y=p.y
    const d=Math.sin(t*.004+p.id)*5
    if(build||id===2){
      beam(ctx,x+9,y-16,x+25+d,y-37+d,4,oak)
      beam(ctx,x+18+d,y-42+d,x+31+d,y-31+d,7,ink)
    }else if(id===0){
      beam(ctx,x+7,y-16,x+32,y-62,3,dark)
      beam(ctx,x+32,y-62,x+53,y-54+d,1,cream);oval(ctx,x+53,y-54+d,4,4,'#ff6360')
    }else if(id===4){
      ctx.font='bold 24px Nunito';ctx.fillStyle='#952843';ctx.fillText('♫',x+18,y-38+d)
    }else{box(ctx,x+11,y-15,21,12,dark);box(ctx,x+10,y-16,23,4,light)}
  }
  ctx.restore()
  if(overview)return
  for(const l of places){
    const [x,y]=screen(l.x,l.y),s=stage(w,l.id)
    if(x<0||x>innerWidth)continue
    targets.push({x,y:y-67*z,box:[0,0,170*z,150*z],action:'spot:'+l.id})
    if(!pins)continue
    const small=innerWidth<600
    const name=small?['Laguna','Pinar','Taller','Invernadero','Quiosco'][l.id]:l.name
    const title=name+(s<5?' · '+(s?Math.floor(progress(w,l.id)*100/shifts)+' %':'Solar'):'')
    ctx.save()
    ctx.font='900 '+Math.round(14*Math.max(.9,Math.min(z,1.35)))+'px Nunito'
    const width=Math.ceil(ctx.measureText(title).width)+24
    const center=Math.round(x+(l.id===0?-97:l.id===1?36:0)*z)
    const foot=y+(l.id===0?-5:l.id===1?64:s<=1?-67:64)*z
    const k=sign(ctx,center,foot,width,z,winter)
    ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.lineWidth=2.5;ctx.strokeStyle='#5e3028';ctx.strokeText(title,center,k+1)
    ctx.fillStyle='#fff4c9';ctx.fillText(title,center,k+1)
    ctx.restore()
    targets.push({sign:true,x:center,y:k,box:[0,0,width,30],action:'spot:'+l.id})
  }
}
