import {surface,frost,bank,shadow,foliage,grain} from './relieve.js'
// Capas de temporada en coordenadas del mundo. El mapa y las rutas siguen
// siendo los mismos. El terreno nevado se calcula una sola vez por sesión.
import {temperature} from './invierno.js'
const bulbs=[]
let village
const gold='#ffcd48',cream='#fff9bf',red='#dd283a',snow='#fffeff',blue='#b4d7f4',ink='#29233d'
const colors=[gold,'#fd4557','#79fff0','#ffdb71','#ff7750']
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function line(c,x,y,u,v,size,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=size;c.stroke()
}
function shape(c,pts,color,edge=ink,width=2){
  c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fillStyle=color;c.fill()
  if(width){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
const glowCache=new Map()
function glow(c,x,y,r,col){
  let sprite=glowCache.get(col)
  if(!sprite){
    sprite=document.createElement('canvas');sprite.width=sprite.height=64
    const gc=sprite.getContext('2d'),g=gc.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
    gc.fillStyle=g;gc.fillRect(0,0,64,64)
    glowCache.set(col,sprite)
  }
  c.drawImage(sprite,x-r,y-r,2*r,2*r)
}
function star(c,x,y,r){
  const pts=[]
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.49:r
    pts.push(x+Math.cos(a)*d,y+Math.sin(a)*d)
  }
  glow(c,x,y,r*1.9,'#ffb815de')
  shape(c,pts,gold,'#a95b25',2)
  shape(c,pts.map((v,i)=>.62*v+.38*(i%2?y:x)),cream,'',0)
}
function gift(c,x,y,w,h,tint){
  c.fillStyle=ink;c.fillRect(x-2,y-h-2,w+4,h+4)
  c.fillStyle=tint;c.fillRect(x,y-h,w,h)
  c.fillStyle='#49113060';c.fillRect(x,y-4,w,4);c.fillRect(x,y-h+4,w,2)
  c.fillStyle=gold;c.fillRect(x+w*.4,y-h,w*.22,h)
  for(const s of [-1,1])line(c,x+w/2,y-h,x+w/2+s*w*.25,y-h-4,4,gold)
}
function ornament(c,x,y,r,col){
  dot(c,x,y,r+1.6,'#392230');dot(c,x,y,r,col)
  dot(c,x-1,y-1,r*.48,cream)
}
function tree(c,x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round'
  c.fillStyle=ink;c.fillRect(-12,-44,24,44);c.fillStyle='#a85930';c.fillRect(-8,-44,15,44)
  for(let j=0;j<4;j++){
    const w=75-j*14,b=-22-j*34,h=72-j*5
    const branch=[0,b-h,-w*.45,b-h*.5,-w*.42,b-h*.43,-w,b-4,-w*.85,b+2,-w*.62,b-2,-w*.53,b+4,-w*.32,b,-w*.18,b+6,0,b+2,w*.23,b+7,w*.48,b,w*.61,b+4,w*.71,b-2,w,b-3,w*.5,b-h*.44,w*.57,b-h*.48]
    shape(c,branch,'#0c5046','#14323a',4)
    shape(c,branch.map((v,i)=>i%2?v-9:v*.91),'#16815e','#083e40',1.8)
    for(let i=-3;i<=3;i++){
      const a=i*w/4.2,d=b-11-Math.abs(i%2)*3
      shape(c,[a,d-27,a-10,d-3,a-2,d-7,a+2,d,a+8,d-7],'#36a068','',0)
      if(i%2===0)shape(c,[a-13,d+1,a-4,d-4,a+3,d-8,a+11,d-2,a+6,d+2,a-6,d+4],snow,blue,1.7)
    }
    for(let i=-5;i<=5;i++){
      const a=i*w*.126,d=b-17+Math.cos(i*.58)*6-i*.65
      dot(c,a,d,2.4,gold)
      if((i+j)%2===0){
        const color=[red,gold,'#78dbff','#ff4957'][(i+7+j*2)%4]
        ornament(c,a,d+5,4.7,color)
      }
    }
  }
  star(c,0,-184,20)
  gift(c,-56,2,23,21,'#c92a47');gift(c,21,5,28,21,'#3470bc')
  gift(c,-31,10,26,17,'#9151bf');gift(c,3,11,20,20,red)
  c.restore()
}
export function snowman(c,x,y){
  shadow(c,x,y,14)
  c.save();c.translate(x,y);c.scale(.79,.79)
  for(const dir of [-1,1])line(c,dir*10,-21,dir*27,-31,3,'#562e25')
  for(const [a,b] of [[17,-17],[13,-41]]){
    dot(c,0,b,a+2,'#455574');dot(c,0,b,a,blue);dot(c,-2,b-2,a-2,snow)
  }
  for(const i of [-20,-12])dot(c,0,i,2,ink)
  line(c,-13,-30,13,-30,6,red);line(c,7,-30,12,-16,5,red)
  for(const i of [-6,4])dot(c,i,-43,2,ink)
  shape(c,[0,-40,-14,-38,0,-36],'#ff822d','#c85921',1)
  c.fillStyle=ink;c.fillRect(-15,-55,30,5);c.fillRect(-10,-68,20,16)
  c.fillStyle=red;c.fillRect(-10,-59,20,4)
  c.restore()
}
// Las luces salen de la misma posición que sus bombillas. La guirnalda
// cuelga de la cornisa, por debajo de las tejas y encima de las ventanas.
function trim(c,x,y,u,v,loops){
  const n=Math.floor(Math.hypot(u-x,v-y)/2)
  for(let i=0;i<=n;i++){
    const a=i/n,b=Math.round(x+(u-x)*a),d=Math.round(y+(v-y)*a+Math.abs(Math.sin(a*Math.PI*loops))*6)
    c.fillStyle='#24192377';c.fillRect(b-1,d+2,4,5)
    c.fillStyle='#123632';c.fillRect(b-1,d,4,4+(i%3))
    c.fillStyle=i%3?'#237343':'#518c54';c.fillRect(b-1,d-1,3,3)
    if(i%6===2){
      const color=colors[(i+loops)%5]
      c.fillStyle=color;c.fillRect(b,d+3,3,3)
      c.fillStyle=cream;c.fillRect(b,d+3,2,2)
      bulbs.push([b+1,d+4,color])
    }
  }
  for(let j=0;j<=loops;j++){
    const a=j/loops,b=Math.round(x+(u-x)*a),d=Math.round(y+(v-y)*a)
    c.fillStyle='#801c32';c.fillRect(b-4,d-1,9,5)
    c.fillStyle='#e13536';c.fillRect(b-4,d-2,3,5);c.fillRect(b+2,d-2,3,5)
    c.fillStyle=gold;c.fillRect(b-1,d,3,3)
  }
}
function festiveFir(c,map){
  // La fuente de piedra sigue siendo el pedestal. Sus muros proyectan
  // sombra sobre los adoquines y quedan visibles delante del árbol.
  const x=791,y=507
  bank(c,x,y-4,73,32,'#637c9b')
  bank(c,x,y-7,71,30,'#c7e1fb')
  bank(c,x-4,y-10,67,26,'#f3faff')
  shadow(c,x,y,58)
  foliage(map,c,x,y,183)
  for(let j=0;j<5;j++){
    const w=10+7*j
    for(let i=-w;i<=w;i+=2){
      const u=x+i,v=Math.round(365+j*21+Math.cos(i/w*1.72+j*.49)*9)
      c.fillStyle=i%4?'#d18b35':'#ffe19b';c.fillRect(u,v,2,2)
      if((i+w)%16===0&&Math.abs(i)<w-2){
        const color=[red,gold,'#70ccff','#ff7345'][(j+((i+w)/16))%4]
        ornament(c,u,v+3,3,color);bulbs.push([u,v+3,color])
      }
    }
  }
  star(c,x,326,14)
  for(const [a,b,col] of [[-49,1,red],[26,-4,'#236fb9'],[8,12,red],[-24,14,'#43804d']]){
    shadow(c,x+a+9,y+b,12);gift(c,x+a,y+b,18,14,col)
  }
}
export function landscape(map){
  if(village)return village
  const c=surface(1586,992)
  c.drawImage(map,0,0)
  frost(c,[
    ['blue',614,188,653,101,929,101,976,191],
    ['blue',750,89,793,22,836,89],
    ['red',336,280,381,213,491,205,565,289,552,293,489,229,415,304],
    ['blue',1006,289,1071,212,1205,211,1267,276,1178,294],
    ['blue',214,484,252,422,348,410,407,477,305,502],
    ['red',256,728,323,642,450,621,494,708,340,755],
    ['red',838,796,867,704,1008,708,1053,791,944,805],
    ['blue',1041,682,1091,605,1221,606,1271,664,1191,705],
    ['blue',1419,344,1454,278,1553,278,1585,343,1522,359],
    ['red',1391,88,1423,43,1502,42,1534,86,1454,98],
    ['red',97,147,167,59,237,147],
    ['red',1026,410,1033,400,1122,400,1127,411]
  ],true)
  for(const pts of [[628,191,739,191,2],[850,191,956,191,2],[352,289,403,303,1],
    [1018,292,1172,292,3],[1018,443,1125,443,2],[1333,549,1465,549,3],
    [225,487,300,503,2],[356,752,474,721,2],[853,799,941,806,2],[1060,687,1188,704,2],
    [1432,346,1516,359,2],[1409,87,1444,97,1]])trim(c,...pts)
  // Montones irregulares sobre las barandillas, en la misma cuadrícula
  // que los tablones, sin pintar líneas blancas a través de los postes.
  for(const y of [489,532]){
    for(let i=0;i<60;i++){
      const x=1342+i*2,b=y+Math.round(grain(x,y)*2)
      c.fillStyle='#94b6da';c.fillRect(x,b,3,4)
      c.fillStyle=snow;c.fillRect(x,b-1,3,3)
    }
  }
  snowman(c,550,491)
  festiveFir(c,c.canvas)
  village=c.canvas
  return village
}
export function lights(c,screen,z,t,night){
  c.save()
  const pulse=t*.0018
  bulbs.forEach(([x,y,color],i)=>{
    const strength=(1+Math.sin(pulse+i*2.9))/2
    if(!night&&strength<.47)return
    const [u,v]=screen(x,y)
    if(u<0||v<0||u>innerWidth||v>innerHeight)return
    c.globalAlpha=night?.37+strength*.46:strength*.30
    glow(c,u,v,(night?13:8)*z,color+'df')
    dot(c,u,v,1.9*z,cream)
  })
  const [x,y]=screen(791,326)
  c.globalAlpha=.55+.2*Math.sin(pulse)
  glow(c,x,y,z*32,'#ffcd44cd')
  c.restore()
}
export function flakes(c,t,width,height,time){
  const n=Math.min(520,Math.floor(width*height/(temperature(time)<=-13?2800:4600)))
  c.save()
  c.fillStyle=snow
  for(let i=0;i<n;i++){
    const r=1+(i%3),f=t*(.015+.009*r),y=(i*173.47+f)%height
    const x=(i*57.13+f*.23+Math.sin(i+t*.0007)*18+width)%width
    c.globalAlpha=.35+r*.2
    c.fillRect(Math.floor(x),Math.floor(y),r,r)
    if(i%19===0){c.fillRect(x-2,y+1,7,1);c.fillRect(x+1,y-2,1,7)}
  }
  c.restore()
}
export function scarf(c,p,x,y,h){
  const tint=['#db1730','#16895b','#d12a4b','#4053ad','#b32b1b'][p.id%5]
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(h/44,h/44)
  c.fillStyle=ink;c.fillRect(-10,-20,20,6);c.fillRect(4,-16,6,10)
  c.fillStyle=tint;c.fillRect(-9,-19,18,4);c.fillRect(5,-16,4,9)
  c.fillStyle=gold;c.fillRect(5,-11,4,2)
  if(p.layers===2){
    shape(c,[-12,-35,-10,-42,-4,-46,6,-46,12,-42,15,-36,10,-37,10,-34],tint,ink,1.8)
    c.fillStyle=snow;c.fillRect(-11,-37,23,3);dot(c,12,-42,3.8,snow)
  }
  c.restore()
}
export function indoor(c,home,lit,festive=true){
  c.save()
  if(festive){
    for(let x=6;x<250;x+=2){
      const y=6+Math.abs(Math.sin((x-6)*Math.PI/61))*6
      dot(c,x,y,3,'#13533c')
      if(x%6===0)dot(c,x,y+1,1.6,colors[(x/6)%5])
    }
    tree(c,51,95,.29)
  }
  if(home){
    c.translate(25,6)
    c.fillStyle=ink;c.fillRect(144,16,6,43);c.fillRect(135,45,24,24)
    c.fillStyle='#6b4651';c.fillRect(137,46,20,19)
    c.fillStyle='#331e32';c.fillRect(139,49,16,14)
    if(lit){
      glow(c,147,56,30,'#ffb35291')
      for(let j=0;j<5;j++){
        const d=6+(3*j)%7
        c.fillStyle='#ed5323';c.fillRect(140+j*3,62-d,3,d)
        c.fillStyle=gold;c.fillRect(140+j*3,62-(d>>1),3,d>>1)
      }
    }
  }
  c.restore()
}
