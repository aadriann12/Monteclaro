// Las texturas se preparan en la resolución del mundo, antes del zoom.
// Todas las variaciones son espaciales, no usan el azar de los habitantes.
export function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
}
const clamp=v=>Math.min(1,Math.max(0,v))
export function grain(x,y){
  let a=Math.imul(x|0,1836311903)^Math.imul(y|0,2971215073)
  a=Math.imul(a^(a>>>13),1597334677)
  return ((a^(a>>>16))>>>0)/4294967296
}
export function bank(c,x,y,rx,ry,col,rough=1){
  c.fillStyle=col
  for(let i=-ry;i<=ry;i+=2){
    const w=rx*Math.sqrt(Math.max(0,1-(i/ry)**2))
    const noise=rough*grain(x,i)
    c.fillRect(Math.round(x-w-noise),Math.round(y+i),Math.round(w*2+noise*2),2)
  }
}
export function shadow(c,x,y,r){
  bank(c,x+r*.15,y-4,r*1.12,r*.26,'#28244929',2)
  bank(c,x+3,y-3,r,r*.18,'#21152f58',2)
  bank(c,x,y-3,r*.77,r*.11,'#21172b68')
}

// La luz de las tejas y de las hojas define el espesor de la nieve.
// Conservamos los contornos oscuros, las chimeneas y los huecos de ventanas.
export function frost(c,roofs,terrain=false){
  const {width:w,height:h}=c.canvas
  const layer=c.getImageData(0,0,w,h),d=layer.data
  const mask=surface(w,h)
  for(const [color,...pts] of roofs){
    mask.fillStyle=color
    mask.beginPath()
    for(let i=0;i<pts.length;i+=2)mask.lineTo(pts[i],pts[i+1])
    mask.fill()
  }
  const m=mask.getImageData(0,0,w,h).data
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2]
    if(d[i+3]<75)continue
    const x=i/4%w,y=Math.floor(i/4/w)
    const red=m[i]&&r>b*1.5&&r>g*1.38&&r>90
    const blue=m[i+2]&&b>=r*1.22&&b>61
    if(red||blue){
      const fleck=grain(x>>2,y>>2)
      const glint=(red?(r*.72+g*.28-65)/170:(.6*b+.4*g-42)/137)
      const coverage=.92*clamp((glint-.25)*1.49+.27*Math.sin(x*.107+y*.13)+.32*fleck)
      const l=clamp(glint*.87+.28)
      d[i]=r+(90+165*l-r)*coverage
      d[i+1]=g+(132+123*l-g)*coverage
      d[i+2]=b+(184+71*l-b)*coverage
    }else if(g>b+11&&g>r*.96){
      const l=clamp((g-72)/146)
      const conifer=b>r*1.12&&g<183
      const snow=clamp((g-(conifer?110:86))/62)
      d[i]=r*.35*(1-snow)+(44+204*l)*snow
      d[i+1]=g*.86*(1-snow)+(75+180*l)*snow
      d[i+2]=(b*.6+g*.36+12)*(1-snow)+(122+142*l)*snow
    }else if(terrain&&r>190&&g>155&&b<205){
      d[i]=r*.96;d[i+1]=g*.86+32;d[i+2]=b*.67+72
    }
  }
  c.putImageData(layer,0,0)
}

// Copas y abetos recortados de la propia ilustración de Monteclaro.
const cutouts=[
  [194,790,[194,655,200,663,202,677,214,686,207,688,219,700,211,703,227,719,217,722,231,739,219,742,234,758,213,763,218,777,200,773,201,790,188,790,188,771,167,776,173,762,165,758,174,743,163,740,174,722,163,718,177,702,170,700,182,689,176,686,187,676]],
  [517,675,[510,572,528,573,534,581,551,583,559,595,571,601,578,620,574,638,566,642,553,650,532,648,525,656,526,674,506,674,509,651,494,646,487,637,476,633,481,616,467,606,477,593,492,587,495,579]],
  [467,495,[464,422,481,425,495,436,502,456,496,471,476,477,472,493,462,493,462,477,447,473,437,462,436,448,447,431]]
]
const forest=new WeakMap()
export function foliage(map,c,x,y,h,type=0,flip=false){
  if(!forest.has(map))forest.set(map,cutouts.map(([cx,cy,pts])=>{
    const top=pts[1],out=surface(136,cy-top)
    out.translate(68-cx,-top)
    out.beginPath()
    for(let i=0;i<pts.length;i+=2)out.lineTo(pts[i],pts[i+1])
    out.clip()
    out.drawImage(map,0,0)
    return out.canvas
  }))
  const src=forest.get(map)[type],k=h/src.height
  c.save()
  c.translate(Math.round(x),Math.round(y));c.scale(flip?-k:k,k)
  shadow(c,0,0,type===1?41:27)
  c.drawImage(src,-68,-src.height)
  c.restore()
}

// El pie y el tablero se apoyan en una coordenada del terreno.
// Conserva el tamaño de lectura al alejar la cámara.
export function sign(c,x,y,width,z,winter){
  const k=Math.max(.86,Math.min(z,1.35)),h=Math.round(24*k)
  const left=Math.round(x-width/2),top=Math.round(y-h-13*k)
  shadow(c,x,y,Math.min(28,width*.43))
  for(const d of width<60?[0]:[-width*.33,width*.33]){
    const u=Math.round(x+d)
    c.fillStyle='#452938';c.fillRect(u-3,top+h-3,6,Math.round(y-top-h+3))
    c.fillStyle='#b87543';c.fillRect(u-1,top+h,2,Math.round(y-top-h-1))
  }
  c.fillStyle='#452334';c.fillRect(left,top,width,h+2)
  c.fillStyle='#8c4c2b';c.fillRect(left+2,top+2,width-4,h-3)
  c.fillStyle='#b36b37';c.fillRect(left+3,top+3,width-6,Math.round(h*.39))
  c.fillStyle='#6b3924';c.fillRect(left+2,top+Math.round(h*.5),width-4,2)
  c.fillStyle='#edb266';c.fillRect(left+2,top+1,width-4,2)
  for(const u of [left+4,left+width-6]){
    c.fillStyle='#432637';c.fillRect(u,top+6,2,2);c.fillRect(u,top+h-6,2,2)
  }
  if(winter){
    c.fillStyle='#aecce6';c.fillRect(left+1,top-1,width-2,3)
    c.fillStyle='#f6fdff';c.fillRect(left+2,top-2,width-4,3)
    for(let i=4;i<width-10;i+=9)c.fillRect(left+i,top-3,6,3)
  }
  return top+Math.round(h/2)
}
