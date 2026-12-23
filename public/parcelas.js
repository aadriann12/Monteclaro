import {surface,frost,shadow,bank,grain} from './relieve.js'
import {sites} from './mundo.js'

// Los nodos de acceso y los identificadores guardados no dependen de la
// posición de la fachada. Se respeta el cauce y la silueta de los tejados.
export const plots=[
  [614,768,159],[276,300,120],[1094,175,169],
  [1101,907,126],[503,170,165],[1486,254,116]
]
export function facade(o){
  const i=sites.findIndex(q=>q.x===o.x&&(o.y===q.y||o.y===q.y-14))
  if(i<0)return [o.x,o.y]
  return [plots[i][0],plots[i][1]+o.y-sites[i].y]
}

const atlas=new Map()
const roofs=[
  ['red',9,79,79,1,151,78,142,89,82,30,17,89],
  ['blue',0,87,28,21,117,6,159,77,144,88,92,34,58,87],
  ['red',9,67,30,23,130,23,149,67],
  ['blue',6,80,22,18,114,12,151,76,144,88,12,89],
  ['red',10,57,79,7,154,58,151,67,13,67]
]
function sprite(sheet,id,winter){
  const key=id*2+Number(winter)
  if(atlas.has(key))return atlas.get(key)
  const c=surface(160,160),w=sheet.naturalWidth/3,h=sheet.naturalHeight/2
  c.imageSmoothingQuality='high'
  const source=id===6?3:id
  c.drawImage(sheet,(source%3)*w,Math.floor(source/3)*h,w,h,0,0,160,160)
  const data=c.getImageData(0,0,160,160),d=data.data
  for(let i=0;i<d.length;i+=4){
    // Retira la neblina RGB semitransparente del borde del atlas.
    d[i+3]=Math.max(0,Math.min(255,(d[i+3]-75)*1.6))
    if(d[i+3]){
      d[i]=d[i]*1.05+2;d[i+1]=d[i+1]*1.08+4;d[i+2]=d[i+2]*1.12+9
    }
  }
  if(id===6){
    for(let i=0;i<d.length;i+=4){
      if(d[i+2]>d[i]*1.3&&d[i+2]>55)d[i+1]=Math.min(255,d[i+1]*1.3+12)
    }
  }
  c.putImageData(data,0,0)
  if(winter&&roofs[source])frost(c,[roofs[source]])
  if(id===6){
    // Cristaleras entre los postes, conservando el zócalo de piedra.
    for(const x of [18,100])for(let i=0;i<3;i++){
      const left=x+i*14
      c.fillStyle='#332732';c.fillRect(left,87,16,39)
      c.fillStyle='#966342';c.fillRect(left+1,88,14,37)
      for(let j=0;j<2;j++){
        c.fillStyle='#284158';c.fillRect(left+2,89+17*j,12,17)
        c.fillStyle=j?'#629d9b':'#9edbea';c.fillRect(left+3,90+17*j,10,15)
        c.fillStyle='#e3f7de';c.fillRect(left+4,91+17*j,8,2)
        for(let k=0;k<4;k++)c.fillRect(left+4+k*2,100+17*j-2*k,2,3)
      }
    }
  }
  atlas.set(key,c.canvas)
  return c.canvas
}

// Arcilla batida en el umbral, losas de acceso y nieve contra los zócalos.
function foundation(c,x,y,width,winter){
  const r=width*.47
  bank(c,x,y-9,r+4,18,winter?'#aabfd4':'#7d9e3b',4)
  bank(c,x,y-9,r+3,16,winter?'#d9e5ed':'#cbab67',4)
  bank(c,x,y-8,r-2,16,winter?'#dcd0b9':'#e6c384',4)
  for(let j=0;j<3;j++)for(let i=-1;i<=1;i++){
    const u=Math.floor(x+(i-.5)*12+(j%2)*4),v=Math.floor(y+2+j*5)
    c.fillStyle='#987e66';c.fillRect(u,v,12,6)
    c.fillStyle='#d5b78f';c.fillRect(u,v,11,5)
    c.fillStyle='#f9e3b8';c.fillRect(u+1,v,9,2)
  }
  shadow(c,x,y,r*.84)
}
function edges(c,x,y,w,winter){
  for(const sign of [-1,1])for(let i=0;i<16;i++){
    const xx=x+sign*(w*.36+grain(i,x)*w*.15),yy=y-6+grain(y,i)*12
    const r=2+grain(i,y)*5
    bank(c,xx,yy,r,3,winter?'#91a7c8':'#417336')
    bank(c,xx-1,yy-2,r,3,winter?'#d6e8fe':'#7daf35')
    bank(c,xx-2,yy-4,r*.68,2,winter?'#fff':'#c0de44')
  }
}
export function structure(c,sheet,type,x,y,w,winter,fraction=1){
  foundation(c,x,y,w*.94,winter)
  const building=fraction<.8?5:type, h=w*(building===2?.83:.90)
  const img=sprite(sheet,building,winter)
  c.save()
  c.translate(x,y)
  if(fraction<1){
    const high=h*(.12+fraction*.94)
    c.beginPath();c.rect(-w/2,-high,w,high+5);c.clip()
  }
  c.drawImage(img,-w/2,-h*.92,w,h)
  if(fraction<1){
    const high=Math.round(h*(.12+fraction*.94))
    const span=Math.round(w*(fraction>.8?.24:.42))
    c.fillStyle='#653a2a';c.fillRect(-span,-high,2*span,5)
    c.fillStyle='#dca66a';c.fillRect(-span+1,-high+1,2*span-2,2)
  }
  c.restore()
  edges(c,x,y,w,winter)
}
// Los senderos de acceso ocultan la vegetación del solar anterior y
// desembocan en el umbral. No modifican el grafo de la partida.
function entrance(c,x,y,site,winter){
  const paths=[
    [[615,778],[630,796]],[[277,308],[254,321]],
    [[1094,185],[1052,191],[1014,211],[992,233],[978,282],[970,325],[972,372],[982,399]],
    [[1100,912],[1092,919]],[[503,180],[538,192],[562,219],[582,275],[595,320],[597,365],[582,385],[561,394]],
    [[1486,265],[1518,265],[1546,251],[1552,228],[1550,202],[1524,181],[1464,157]]
  ]
  const path=paths[site]
  if(site===2){
    // Retira el tronco que quedaría bajo la entrada norte.
    for(let i=0;i<9;i++){
      const left=1047+i*4
      bank(c,left,199,8,11,winter?'#e7f2fe':'#aadb3b',2)
      bank(c,left,205,5,4,winter?'#cbdbf4':'#85bf30',2)
    }
  }
  for(const [w,color] of [[24,winter?'#ccdded':'#a2c740'],[19,winter?'#ecd4a7':'#f3ca86']]){
    c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.lineJoin='round'
    c.beginPath();c.moveTo(x,y)
    for(const [a,b] of path)c.lineTo(a,b)
    c.stroke()
  }
  // Mezcla los márgenes con el suelo para que no quede una franja lisa.
  let u=x,v=y
  for(const [a,b] of path){
    const len=Math.hypot(u-a,v-b)
    for(let i=0;i<len;i+=.5){
      const offset=grain(x+i*2,a)*27-13.5
      c.fillStyle=Math.abs(offset)>9?(winter?'#e1ebff':'#b4d738'):grain(i*2,x)>.26?'#ffe5ae':'#d7ad75'
      c.fillRect(Math.floor(u+(a-u)*i/len+offset*(v-b)/len),Math.floor(v+(b-v)*i/len+offset*(a-u)/len),3,2)
    }
    u=a;v=b
  }
}
export function townPlots(c,sheet,w,winter){
  for(const q of [...w.projects,w.current]){
    if(!q)continue
    const [x,y,size]=plots[q.site]
    entrance(c,x,y,q.site,winter)
    structure(c,sheet,q.type,x,y,size,winter,q.end?1:q.work/q.need)
  }
}
