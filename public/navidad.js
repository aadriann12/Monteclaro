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
function garland(c,x,y,u,v,loops=2,depth=9){
  const count=loops*12
  for(let i=0;i<=count;i++){
    const a=i/count,b=x+(u-x)*a,d=y+(v-y)*a+Math.abs(Math.sin(a*Math.PI*loops))*depth
    dot(c,b,d,5.7,'#123f3a');dot(c,b-1,d-2,4,i%2?'#21835a':'#246549')
    if(i%3===0){
      const col=colors[(i/3+loops)%5]
      ornament(c,b,d+3,3,col)
      bulbs.push([b,d+3,col])
    }
    if(i%12===0){
      shape(c,[b-8,d-6,b,d-2,b+8,d-6,b+8,d+5,b,d+1,b-8,d+5],red,'#751f2a',1)
      dot(c,b,d,2,gold)
    }
  }
}
function snowcap(c,x,y,u,v){
  line(c,x,y+2,u,v+2,10,'#4e6598')
  line(c,x,y,u,v,10,blue)
  line(c,x,y-2,u,v-2,7,snow)
  const n=Math.max(2,Math.floor(Math.hypot(u-x,v-y)/4))
  for(let i=1;i<n;i++){
    const a=i/n,b=x+(u-x)*a,d=y+(v-y)*a
    if(i%5===1)shape(c,[b-2,d+1,b,d+9+i%7,b+2,d+1],blue,'',0)
    dot(c,b,d-3,3+Math.sin(i*.65)*2,snow)
  }
}
function tree(c,x,y,scale,lights=false){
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
        if(lights)bulbs.push([x+a*scale,y+(d+5)*scale,color])
      }
    }
  }
  star(c,0,-184,20)
  gift(c,-56,2,23,21,'#c92a47');gift(c,21,5,28,21,'#3470bc')
  gift(c,-31,10,26,17,'#9151bf');gift(c,3,11,20,20,red)
  c.restore()
}
function snowman(c,x,y){
  c.save();c.translate(x,y)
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
function snowGround(c){
  // Cobertura de nieve según el material y la iluminación del terreno.
  const layer=c.getImageData(0,0,1586,992),d=layer.data
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2]
    if(g>b+12&&g>r*.94){
      const l=Math.max(0,Math.min(1,(g-87)/128))
      d[i]=17+224*l;d[i+1]=Math.min(251,44+210*l);d[i+2]=Math.min(255,67+240*l)
    }else if(g>r*1.18&&b>r*1.35&&b>105){
      d[i]=r*.55+g*.32;d[i+1]=g*.92;d[i+2]=b
    }else if(g>160&&r>190){
      d[i]=r*.96;d[i+1]=g*.87+32;d[i+2]=b*.65+79
    }
  }
  c.putImageData(layer,0,0)
}
export function landscape(map){
  if(village)return village
  village=document.createElement('canvas');village.width=1586;village.height=992
  const c=village.getContext('2d')
  c.drawImage(map,0,0);snowGround(c)
  c.lineCap=c.lineJoin='round'
  for(const pts of [[618,184,738,184],[849,184,967,184],[667,104,751,104],[834,104,929,104],[739,190,790,146],[791,146,845,190],[754,87,830,87],
    [339,279,406,301],[407,301,489,212],[488,212,566,287],[383,213,483,206],[389,191,421,191],[220,481,305,501],[305,501,350,424],[350,424,402,478],[252,421,344,414],
    [264,727,322,644],[322,644,375,749],[375,749,490,711],[328,642,452,624],[452,624,491,710],[847,795,894,714],[895,714,949,805],[949,805,1044,791],[894,714,996,715],[998,715,1044,791],
    [1010,287,1253,288],[1070,214,1190,214],[1174,184,1213,184],[1041,682,1193,705],[1193,705,1249,624],[1249,624,1269,690],[1089,609,1216,609],
    [1014,437,1134,437],[1139,451,1242,454],[1427,345,1521,355],[1521,355,1552,290],[1453,282,1550,282],[1403,85,1453,98],[1453,98,1532,77],[1449,44,1514,44],
    [1324,492,1470,492],[1324,553,1474,553],[96,146,229,146],[112,73,175,66],[130,255,215,258],[448,322,544,320]])snowcap(c,...pts)
  for(const pts of [[628,193,741,193],[851,193,956,193],[733,238,850,238],[354,295,406,311,1],[453,327,545,324],[1019,293,1248,294,3],[1018,443,1128,443],[1140,458,1233,462],[1331,557,1465,557],
    [222,490,306,509],[361,754,480,721],[856,800,1020,805],[1066,690,1191,715],[1427,352,1520,366],[1412,91,1520,89],[130,154,222,154]])garland(c,...pts)
  for(const [x,y] of [[794,225],[373,473],[1161,681],[436,746],[932,787],[1492,335],[1457,83]]){
    dot(c,x,y,14,ink);dot(c,x,y,12,'#13633e');dot(c,x,y,6,'#492b22')
    for(let i=0;i<6;i++)dot(c,x+9*Math.sin(i*1.047),y+9*Math.cos(i*1.047),2,i%2?gold:red)
    line(c,x-6,y+11,x+6,y+11,5,red)
  }
  for(const [x,y] of [[549,503],[1003,640],[1257,157],[153,468],[675,841],[1466,708]])snowman(c,x,y)
  for(const [x,y] of [[187,718],[569,298],[1289,485],[992,347],[1417,228]])tree(c,x,y,.43,true)
  // La fuente se cubre de nieve y sirve de pedestal para el abeto.
  c.beginPath();c.ellipse(791,506,80,40,0,0,2*Math.PI);c.fillStyle=blue;c.fill()
  c.beginPath();c.ellipse(791,500,78,38,0,0,2*Math.PI);c.fillStyle=snow;c.fill()
  tree(c,791,531,1,true)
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
    c.globalAlpha=night?.48+strength*.5:strength*.74
    glow(c,u,v,(night?13:8)*z,color+'df')
    dot(c,u,v,1.9*z,cream)
  })
  const [x,y]=screen(791,347)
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
export function roof(c,x,y,z){
  c.save();c.translate(x,y);c.scale(z,z)
  line(c,-33,-50,0,-75,5,snow);line(c,0,-75,33,-50,5,snow)
  for(let i=-3;i<=3;i++)ornament(c,i*9,-45-i*i*.6,2.4,colors[i+3>4?1:i+3])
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
