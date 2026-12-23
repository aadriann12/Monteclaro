import {mapWidth,mapHeight,trails} from './calles.js'
import {places,stage,progress,shifts} from './vega.js'

// Mosaico de dos píxeles. La decoración usa su propia semilla y nunca altera
// los sorteos de los vecinos. Solo se vuelve a pintar al cambiar de fase.
let base,season,scene,key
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
function pine(c,x,y,h,snow){
  const k=h/100
  c.save();c.translate(x,y);c.scale(k,k)
  oval(c,0,0,36,9,'#20375347')
  box(c,-8,-45,16,46,ink);box(c,-5,-42,10,42,oak);box(c,-3,-38,3,36,light)
  for(let j=0;j<4;j++){
    const b=-14-j*17,w=39-6*j
    for(let i=0;i<38;i+=2){
      const a=i/37,r=Math.round((a*.75+a*a*.28)*w+Math.sin(i*.65)*2)
      const yy=b-38+i
      box(c,-r-2,yy-2,r*2+4,6,'#142d39')
      box(c,-r,yy,2*r,2,'#145248')
      if(i<30){
        box(c,-r+1,yy,r*1.7,2,snow?'#86aad0':'#19815c')
        box(c,-r+2,yy,r*1.1,2,snow?'#d8eaff':'#33ac61')
      }
    }
    for(let i=-3;i<=3;i++){
      const xx=i*w*.24,yy=b-8-(3-Math.abs(i))*3
      for(let d=0;d<6;d++){
        box(c,xx-d,yy+d*2,d*2+1,3,snow?'#f7fdff':'#66bd51')
        if(d>2)box(c,xx+2,yy+d*2,d-1,3,snow?'#a4c6eb':'#208555')
      }
      box(c,xx-5,b-3,9,3,'#103e42')
    }
  }
  c.restore()
}
function boulder(c,x,y,w,snow){
  oval(c,x,y,w,Math.ceil(w*.62), '#414458')
  oval(c,x,y-3,w-2,Math.ceil(w*.55),'#84829a')
  oval(c,x-2,y-6,w*.77,Math.ceil(w*.36),snow?'#fff':'#c6c3b4')
}
function plot(c,x,y){
  oval(c,x,y-14,99,25,'#4c435445')
  for(let j=0;j<4;j++)for(let i=0;i<7;i++){
    box(c,x-78+i*22,y-45+j*12,21,11,'#99532f')
    box(c,x-76+i*22,y-43+j*12,18,3,'#e19752')
  }
}
function land(winter){
  const dst=document.createElement('canvas')
  dst.width=mapWidth-1586+32;dst.height=mapHeight
  const pix=document.createElement('canvas');pix.width=dst.width/2;pix.height=dst.height/2
  const c=pix.getContext('2d')
  c.scale(.5,.5);c.translate(-1554,0)
  let seed=427
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const grass=winter?['#dbeaff','#eff6ff','#c6d9f4','#fff','#acbfdf']:['#8ecc40','#acde43','#7cba37','#c4e84d','#639931']
  const lake=(x,y)=>Math.hypot((x-2382)/203,(y-205)/150)+Math.sin(y*.066)*.046+Math.cos(x*.037)*.06+Math.sin((x+y)*.09)*.023
  const water=['#087494','#0e8fb3','#059eca','#0fb8d0','#54d9dc','#a6f6f7','#64748a','#6a6471']
  for(let y=0;y<992;y+=2)for(let x=1554;x<mapWidth;x+=2){
    if(x<Math.min(1586,1583+Math.sin(y*.045)*5+Math.cos(y*.11)*3))continue
    const a=lake(x,y)
    if(a<1.04){
      const n=a<.78?Math.min(3,Math.max(0,Math.floor(1.35+Math.sin(y*.13+x*.013)*.7+rand()*.91))):a<.91?3:a<.96?4:a<.99?5:a<1.02?6:7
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
    if(i%18===0){
      box(c,x,y-6,3,9,'#55874a');box(c,x-3,y-6,8,4,i%36?'#fe7770':'#ffb937');box(c,x,y-8,3,4,cream)
    }
  }
  const lines=[]
  c.lineCap=c.lineJoin='round'
  for(const [size,col] of [[62,grass[4]],[56,'#cd9458'],[51,'#f1c47b'],[43,'#ffdb98']]){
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
  for(const [a,b,u,v] of lines)for(let k=0;k<34;k++){
    const t=rand(),x=a+t*(u-a)+rand()*28-14,y=b+t*(v-b)+rand()*28-14
    box(c,x,y,2+rand()*9,2,k%2?'#edb974':'#ffe6ae')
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
    const x=1574+rand()*1070,y=rand()*1060
    const dense=x<1650||x>2540||y<160||y>857||x<1840&&y<310
    const h=(dense?78:45)+rand()*67
    if(!dense&&rand()<.65||lake(x,y)<1.07||onPath(x,y,58)||onPath(x,y-h*.62,44)||
      places.some(l=>Math.abs(l.x-x)<123&&y>l.y-170&&y<l.y+124)||
      trees.some(([a,b])=>Math.hypot(a-x,b-y)<(dense?44:78)))continue
    trees.push([x,y,h])
  }
  trees.push([1706,299,122],[1769,277,142],[1823,297,100])
  trees.sort((a,b)=>a[1]-b[1]).forEach(([x,y,h])=>pine(c,x,y,h,winter))
  for(let i=0;i<165;i++){
    const x=1600+rand()*1015,y=rand()*984
    if(lake(x,y)<1.06||onPath(x,y,49)||places.some(l=>Math.hypot(x-l.x,y-l.y)<115))continue
    if(i%3)boulder(c,x,y,8+i%8,winter)
    else shrub(c,x,y)
  }
  for(const x of [1718,1738,1809,1830])shrub(c,x,302+x%20)
  for(const [x,y] of [[1645,494],[1880,473],[2140,450],[2427,469],[1900,724],[2185,735],[2071,311]]){
    box(c,x-4,y-43,8,44,ink);box(c,x-2,y-43,3,42,oak)
    box(c,x-10,y-57,20,20,ink);box(c,x-6,y-54,12,14,'#ffbb3c');box(c,x-4,y-52,6,9,cream)
    box(c,x-13,y-59,26,6,ink);box(c,x-7,y-63,14,5,ink)
  }
  const dest=dst.getContext('2d');dest.imageSmoothingEnabled=false
  dest.drawImage(pix,0,0,dst.width,dst.height)
  return dst
}
function shrub(c,x,y){
  oval(c,x,y,18,10,'#204943');oval(c,x,y-6,16,12,'#348447');oval(c,x-4,y-11,10,7,'#79b747')
  for(let j=-1;j<=1;j++){box(c,x+j*9,y-7+j*3,6,5,'#aa1f40');box(c,x+j*9,y-7+j*3,3,2,'#ffc679')}
}
function building(c,l,s,winter,crop){
  const {id,x,y}=l
  c.save();c.translate(x,y-23)
  if(!s){
    for(const a of [-68,68])for(const b of [-45,-4]){
      box(c,a-3,b-14,6,16,dark);box(c,a-3,b-16,6,5,light)
    }
    c.setLineDash([6,5]);c.strokeStyle=oak;c.lineWidth=2;c.strokeRect(-68,-54,136,42)
    c.restore();return
  }
  plot(c,0,0)
  for(let i=0;i<8;i++){
    box(c,-80+i*20,-8,20,11,ink);box(c,-78+i*20,-7,17,7,'#aaa2a1')
    box(c,-78+i*20,-7,17,2,cream)
  }
  if(s<5){
    for(const a of [-90,68])for(let i=0;i<3;i++){
      box(c,a,-i*6-4,38,7,dark);box(c,a+1,-i*6-3,36,3,light)
    }
    box(c,-48,-60,9,56,dark);box(c,-50,-67,32,20,ink);box(c,-48,-65,28,15,'#eba330')
    beam(c,-42,-53,-31,-63,3,ink)
  }
  if(s===1){c.restore();return}
  for(const a of [-70,-25,25,70]){
    box(c,a-5,-76,11,70,ink);box(c,a-3,-76,7,68,oak);box(c,a-3,-76,2,68,light)
  }
  box(c,-80,-80,160,12,ink);box(c,-78,-78,156,7,light)
  if(s===2){
    for(const a of [-70,25])beam(c,a,-8,a+45,-72,5,oak)
    c.restore();return
  }
  const glass=id===3,band=id===4
  if(!band)for(const a of [-66,29]){
    box(c,a,-68,37,60,glass?'#80dcd5':'#ffd89c')
    for(let i=0;i<5;i++)box(c,a,-66+12*i,37,2,glass?'#4b9892':'#ce9157')
    box(c,a+3,-57,30,32,dark);box(c,a+6,-54,24,26,glass?'#aeefeb':'#ffb22f')
    box(c,a+8,-52,19,7,cream);box(c,a+16,-54,4,26,dark);box(c,a+5,-43,26,3,dark)
  }
  const roof=glass?['#26727f','#4baab0','#bdfcf0']:band?['#882745','#c93655','#fe8961']:['#234877','#426da3','#85b3d2']
  for(let j=0;j<10;j++){
    const d=band?6+j*9:41+j*5
    box(c,-d-3,-130+5*j,d*2+6,10,ink)
    box(c,-d,-130+5*j,d*2,6,roof[0])
    for(let k=-d;k<d-8;k+=12){
      box(c,k,-130+5*j,10,4,roof[1]);box(c,k,-130+5*j,9,1,roof[2])
    }
  }
  if(winter)box(c,band?-10:-43,-134,band?20:86,7,'#f9ffff')
  if(s===3){c.restore();return}
  if(!band){
    box(c,-23,-62,46,55,ink);box(c,-19,-58,38,50,glass?'#487b70':oak)
    for(let i=0;i<4;i++)box(c,-17+i*10,-56,2,48,dark)
    box(c,10,-32,5,6,cream)
    if(glass){
      for(const a of [-82,30]){
        box(c,a,-16,52,15,dark);box(c,a+1,-15,50,4,light)
        if(crop)for(let i=0;i<5;i++){
          box(c,a+3+i*10,-22,7,9,'#4e9d41')
          if(crop>1)box(c,a+2+i*10,-24,5,6,'#f24e38')
        }
      }
    }else{
      box(c,-57,-142,21,37,ink);box(c,-54,-140,15,34,oak);box(c,-61,-144,29,8,dark)
      box(c,-63,-27,34,8,'#46546b');box(c,-57,-20,20,14,'#263452')
    }
  }
  if(s===5){
    for(const a of [-70,-25,25,70]){
      box(c,a-8,-69,16,8,light);box(c,a-8,-17,16,10,light)
    }
    if(band){
      box(c,-2,-162,4,34,dark);box(c,2,-161,30,16,'#e73643');box(c,2,-160,25,3,cream)
      for(let i=-6;i<=6;i++){
        const d=-54-i*i*.33
        box(c,i*11-2,d,6,7,i%2?cream:'#ff7a56')
      }
      box(c,-11,-32,22,22,dark);box(c,-9,-30,18,16,'#c64743');box(c,-10,-33,20,4,cream)
    }
  }
  c.restore()
}
export function panorama(ground,w,winter){
  if(season!==winter){season=winter;base=land(winter);key=null}
  const state=[...places.slice(2).map(l=>stage(w,l.id)),w.vega.crop].join()
  if(key!==state){
    key=state
    scene??=document.createElement('canvas')
    scene.dataset.phase=Number(winter)+","+key
    scene.width=mapWidth;scene.height=mapHeight
    const c=scene.getContext('2d')
    c.drawImage(ground,0,0,1586,992);c.drawImage(base,1554,0)
    for(const l of places.slice(2))building(c,l,stage(w,l.id),winter,w.vega.crop)
  }
  return scene
}
export function vegaOverlay(ctx,w,screen,z,t,targets,overview,tag){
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
    const top=y-(l.id===0?94:l.id===1?150:s<=1?115:185)*z
    const small=innerWidth<600
    const name=small?['Laguna','Pinar','Taller','Invernadero','Quiosco'][l.id]:l.name
    const title=name+(s<5?' · '+(s?Math.floor(progress(w,l.id)*100/shifts)+' %':'Solar'):'')
    ctx.font='1000 15px Nunito'
    const width=Math.ceil(ctx.measureText(title).width)+19
    const center=Math.min(innerWidth-width/2-5,Math.max(width/2+5,x))
    tag(center,top,title,true)
    targets.push({x:center,y:top-10,box:[0,0,width,34],action:'spot:'+l.id})
    targets.push({x,y:y-58*z,box:[0,0,152*z,130*z],action:'spot:'+l.id})
  }
}
