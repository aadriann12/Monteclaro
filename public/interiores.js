import {indoor} from './navidad.js'
import {hearth,heated} from './invierno.js'
import {weather} from './realismo.js'
import {barrios,barrio} from './calles.js'
import {isOpen} from './sociedad.js'
import {clock,policies} from './mundo.js'
const name=p=>p?p.name+' '+p.last:'Sin asignar'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function rooms(w){
  return [
    {title:'Ayuntamiento',note:'Salón de plenos · '+w.gold+' monedas',link:'politics'},
    ...w.shops.map(shop=>({shop,title:shop.name,note:shop.product+' · '+(isOpen(w,shop)?'Abierto':'Cerrado'),link:'shop:'+shop.id})),
    ...w.homes.map(home=>({home,title:barrios[barrio(home.x)][0]+' · Casa '+(home.id+1),note:home.occupants.length+(home.occupants.length===1?' residente · ':' residentes · ')+hearth(home),link:'home:'+home.id}))
  ]
}
export function present(w,{home:h,shop:s}){
  return w.people.filter(p=>{
    if(p.dead||p.jail>w.time||p.route.length)return false
    if(h)return (h.id===p.address&&p.node===h.node&&(p.bed==='asleep'||p.action===2||p.age<18))||(!p.bed&&p.careFor!=null&&h.occupants.includes(p.careFor)&&p.node===h.node)
    if(p.bed)return false
    if(s)return p.node===s.node&&(p.shop===s.id||p.action===0&&(s.owner===p.id||s.staff.includes(p.id)))
    return p.action===3&&Math.hypot(p.x-794,p.y-348)<58
  })
}
// Coordenadas de la escena en píxeles de la ilustración original.
function paint(canvas,r,night,winter=true,wxId='clear'){
  const c=canvas.getContext('2d')
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const dark='#402837',wood='#864435',oak='#bf7143',sun='#f6b95e',milk='#ffedb9'
  const {home,shop}=r
  const hall=!home&&!shop,fire=shop&&(shop.goods||shop.product==='Pan')
  const [trim,lit]=[['#386473','#65af9b'],['#9c3740','#e36349'],['#554472','#9475a7'],['#486543','#95b548']][home?home.id%4:shop?(shop.id+1)%4:0]
  const frame=(x,y,w,h,col)=>{box(x,y,w,h,dark);box(x+2,y+2,w-4,h-4,col)}
  const shadow=(x,y,w)=>box(x,y,w,4,'#532c3c77')
  box(0,0,256,140,dark)
  box(4,4,248,65,hall?'#c08861':'#e4ad70')
  for(let y=7;y<66;y+=9)for(let x=6;x<248;x+=8){
    box(x,y,2,2,'#68262a18');box(x+2,y+2,2,2,'#fffaba25')
  }
  for(let y=68;y<140;y+=9){
    box(4,y,248,8,y%2?'#ad5940':'#b46344');box(4,y,248,1,'#da8851')
    for(let x=7+(y*7)%41;x<249;x+=41){
      box(x,y,1,8,'#743b35');box(x-3,y+3,1,1,dark)
      if(x>23)box(x-18,y+5,9,1,'#934b3a')
    }
  }
  for(const x of [4,71,178,244]){
    box(x,0,8,68,wood);box(x+1,2,2,65,oak);box(x+7,2,2,66,dark)
  }
  for(const y of [2,59]){box(2,y,252,7,wood);box(2,y+6,252,2,dark);box(2,y+1,252,1,oak)}
  // Alfombra tejida
  shadow(67,124,122)
  for(let y=83;y<125;y+=4)box(64,y,128,2,milk)
  frame(68,81,120,45,trim)
  box(72,85,112,37,sun);box(74,87,108,33,lit);box(78,90,100,27,trim)
  for(let x=88;x<180;x+=20)for(let j=-5;j<=5;j++){
    const d=5-Math.abs(j)
    box(x-d,103+j,2*d+1,1,Math.abs(j)<3?lit:sun)
  }
  function windowAt(x,y,w){
    frame(x,y,w,38,oak);frame(x+3,y+3,w-6,32,night?'#39396b':'#83d8ed')
    if(night){
      box(x+9,y+8,6,6,milk);box(x+12,y+7,4,5,'#39396b')
      for(let j=17;j<w-6;j+=8)box(x+j,y+6+j%9,1,1,milk)
    }else{
      box(x+8,y+12,14,3,'#fffbd9');box(x+11,y+10,7,3,'#fffbd9')
    }
    for(let j=5;j<w-6;j+=2){
      const n=6+Math.round(4*Math.sin(j/5))
      box(x+j,y+33-n,2,n,night?'#9eb1df':'#f1ffff')
    }
    if(wxId==='snow'||wxId==='blizzard'){
      for(let k=0;k<8;k++)box(x+6+(k*9)%42,y+6+(k*7)%24,2,2,'#ffffff')
    }else if(wxId==='rain'){
      for(let k=0;k<10;k++)box(x+6+(k*7)%44,y+6+(k*9)%24,1,4,'#b9dcff')
    }
    box(x+w/2-1,y,2,37,wood);box(x+1,y+18,w-2,2,wood)
    box(x-3,y+36,w+6,3,dark);box(x-2,y+36,w+4,1,sun)
    for(let j=0;j<34;j++){
      const d=Math.round(3+Math.abs(22-j)*.37)
      for(const a of [x-2,x+w-d+2]){
        box(a,y+j,d,1,j===22?sun:trim);box(a+1,y+j,2,1,lit)
      }
    }
  }
  windowAt(101,14,54)
  for(const x of [87,168]){
    box(x,7,1,18,dark);frame(x-5,23,11,15,sun);box(x-2,26,5,8,milk)
    const glow=c.createRadialGradient(x,30,1,x,30,21)
    glow.addColorStop(0,'#ffec7799');glow.addColorStop(1,'#ffcc4400')
    box(x-21,9,42,42,glow)
  }
  function table(x,y,w){
    shadow(x,y+21,w)
    for(const a of [x+3,x+w-9]){box(a,y+6,6,16,dark);box(a+1,y+7,3,13,wood)}
    frame(x,y,w,13,oak);box(x+2,y+2,w-4,2,sun);box(x+2,y+8,w-4,3,wood)
  }
  function plant(x,y){
    shadow(x-7,y+16,16);frame(x-6,y+5,13,12,'#ba5143');box(x-7,y+5,15,3,sun)
    for(const [a,b] of [[-8,-4],[4,-5],[-3,-11],[-4,-3]]){
      box(x+a,y+b,6,9,'#33523a');box(x+a+1,y+b,4,5,'#83b645');box(x+a+2,y+b,2,2,'#d0db61')
    }
  }
  function shelves(x){
    shadow(x,72,48);frame(x,17,48,57,wood)
    for(let j=0;j<3;j++){
      const y=20+j*16
      box(x+4,y,40,14,'#5d3130')
      for(let i=0;i<7;i++){
        const h=7+(i*3+j)%7,a=x+5+i*5
        box(a,y+14-h,4,h,[lit,oak,'#cd5342','#4e8d80',sun][(i+j)%5]);box(a,y+14-h+2,4,1,milk)
      }
      box(x+2,y+14,44,2,oak)
    }
  }
  if(fire){
    for(let i=0;i<8;i++)for(let j=0;j<4;j++)box(17+j*12,10+i*8,11,7,(i+j)%2?'#80504a':'#99594b')
    frame(13,37,55,39,'#aa6549');box(11,35,59,5,dark);box(13,35,55,2,sun)
    frame(20,46,41,26,'#49273a');box(25,43,31,9,dark)
    for(let i=0;i<9;i++){
      const h=6+(i*7)%13
      box(23+i*4,68-h,3,h,'#ed5731');box(23+i*4,67-h/2|0,3,h/2|0,'#ffd055')
    }
  }else shelves(16)
  if(home){
    shadow(189,93,50);frame(190,40,48,54,wood)
    frame(192,51,44,39,milk);box(198,53,32,8,'#dcb88a');box(198,52,32,6,'#fffae3')
    box(194,64,40,22,trim);box(194,64,40,4,lit);box(194,82,40,2,sun)
    for(let x=199;x<233;x+=8)box(x,72,3,3,lit)
    frame(189,86,50,10,oak)
    table(101,62,54);box(109,60,15,7,milk);box(116,60,1,7,oak)
    box(141,57,6,8,'#edf5dd');plant(37,102)
  }else if(hall){
    shelves(192);table(86,62,84);box(109,62,38,17,trim);box(124,64,8,10,sun)
    for(const x of [15,194]){table(x,98,47);box(x+12,98,14,5,milk);box(x+15,100,7,1,oak)}
    for(const x of [72,177]){box(x,10,10,34,trim);box(x+2,13,6,5,sun);box(x+3,44,4,3,trim)}
  }else{
    shelves(191);table(71,61,114);frame(74,71,108,13,wood)
    for(let x=77;x<178;x+=12)box(x,73,2,9,oak)
    box(76,62,104,4,trim)
    for(let i=0;i<5;i++){
      const x=80+i*20
      if(shop.goods){
        box(x+4,51,3,13,wood);frame(x,49,12,8,'#a6b0bd')
      }else if(shop.product==='Pescado'){
        box(x+1,56,12,6,'#5892a6');box(x,57,15,3,'#aad2cf');box(x+2,57,2,2,dark);box(x+13,55,3,7,'#689fab')
      }else if(shop.product==='Fruta'){
        for(let j=0;j<3;j++){box(x+j*5,55-(j%2)*4,6,6,j%2?'#9db739':'#db3d39');box(x+j*5+2,53-(j%2)*4,2,2,'#4e652d')}
      }else{
        box(x,56,14,7,'#ac5934');box(x+1,54,12,6,sun);box(x+3,54,2,3,milk);box(x+8,54,2,3,milk)
      }
    }
    plant(213,101)
  }
  if(!hall)plant(83,61)
  indoor(c,home,heated(home),winter)
  if(night)box(0,0,256,140,'#211d5633')
}
function objects(w,r){
  const {home:h,shop:s}=r
  if(h)return [
    [67,38,'Estufa',hearth(h)+'. Cada carga de leña dura seis horas.'],
    [16,17,'Álbum',h.occupants.map(id=>name(w.people[id])).join(' · ')||'Casa sin residentes.'],
    [49,46,'Libro de cuentas','Alquiler diario por adulto de '+h.rent+' monedas. Titular de la casa · '+name(w.people[h.owner])],
    [83,34,'Cama','Duermen aquí ahora · '+(present(w,r).filter(p=>p.bed==='asleep').map(p=>p.name).join(', ')||'nadie')]]
  if(s)return [
    [16,20,s.goods||s.product==='Pan'?'Horno':'Almacén',s.product+' · '+s.stock+' unidades en tienda. Precio por unidad de '+s.price+' monedas.'],
    [50,43,'Mostrador',s.sales+' ventas acumuladas · '+s.cash+' monedas en caja.'],
    [84,17,'Turnos', 'Titular · '+name(w.people[s.owner])+'. Plantilla · '+(s.staff.map(id=>w.people[id].name).join(', ')||'sin empleados')]]
  return [
    [16,17,'Actas',w.history.length?'Última medida elegida · '+policies[w.history[0].winner][0]:'La primera asamblea se celebrará a las 12:00.'],
    [33,30,'Tablón vecinal',w.board?.tasks?.length?w.board.tasks.map(t=>(t.done?'✓ ':'• ')+t.title+' ('+t.progress+'/'+t.target+')').join(' · '):'Sin encargos publicados aún.'],
    [50,44,'Presidencia','Alcaldía · '+name(w.people[w.mayor])+'. Se vota todos los días a las 12:00.'],
    [84,17,'Tesorería',w.gold+' monedas públicas. Impuesto por compra de '+w.taxes+' monedas.']]
}
let current,object=-1,last,latest
export function visit(w,i,icons,winter=true){
  const el=document.getElementById('room')
  const list=rooms(w),n=list.length
  current=list[(i+n)%n];object=-1
  el.innerHTML='<header><button data-action="inside:'+(i+n-1)%n+'" aria-label="Anterior">‹</button><div><h2 id="roomTitle">'+esc(current.title)+'</h2><small></small></div><button data-action="inside:'+(i+1)%n+'" aria-label="Siguiente">›</button><button data-action="leaveRoom" aria-label="Salir">×</button></header>'+
    '<div class="scene"><canvas width="256" height="140" aria-label="Interior de '+esc(current.title)+'"></canvas>'+
    objects(w,current).map(([x,y,title],k)=>'<button class="hot" style="left:'+x+'%;top:'+y+'%" title="'+title+'" aria-label="'+title+'" data-obj="'+k+'">+</button>').join('')+
    '<div class="guests"></div></div><p aria-live="polite"></p><footer><div></div><button class="secondary" data-action="'+current.link+'">Ver detalles</button></footer>'
  el.onclick=e=>{
    if(e.target===el){el.close();return}
    const k=e.target.dataset.obj
    if(k==null)return
    object=+k
    el.querySelectorAll('.hot').forEach(b=>b.classList.toggle('chosen',+b.dataset.obj===object))
    refreshRoom(latest,icons,true,winter)
  }
  refreshRoom(w,icons,true,winter)
  if(!el.open)el.showModal()
}
export function refreshRoom(w,icons,force=false,winter=true){
  const el=document.getElementById('room')
  latest=w
  current=rooms(w).find(r=>r.link===current.link)
  if(!current){el.close();return}
  const group=present(w,current)
  const wxId=weather(w,winter).id
  const key=[w.time,winter,wxId,current.note,group.map(p=>p.id)].join('/')
  if(last===key&&!force)return
  last=key
  el.querySelector('small').textContent=current.note+' · '+clock(w.time)
  paint(el.querySelector('canvas'),current,w.time%1440<360||w.time%1440>=1200,winter,wxId)
  const obj=objects(w,current)[object]
  el.querySelector('p').textContent=obj?obj[2]+' · '+obj[3]:'Toca los símbolos + para examinar los objetos.'
  const minute=((w.time%1440)+1440)%1440
  const spot=(p,j)=>{
    if(current.home){
      if(p.bed==='asleep')return [78+(j%3)*4,38,'Durmiendo']
      if(p.cold>=35||p.sickUntil>w.time)return [61+(j%3)*4,34,p.sickUntil>w.time?'Resfriado · Junto al fuego':'Junto al fuego']
      if(p.action===1||(minute>=1180&&minute<=1320))return [41+(j%4)*5,34,'En la mesa']
      return [28+(j%4)*14,16,'En casa']
    }
    if(current.shop){
      const worker=current.shop.owner===p.id||current.shop.staff.includes(p.id)
      return [worker?42+(j%3)*9:30+(j%4)*14,worker?48:16,worker?'Atendiendo':'De compras']
    }
    return p.id===w.mayor?[50,48,'Presidencia']:[30+(j%4)*14,16,'En la sala']
  }
  el.querySelector('.guests').innerHTML=group.slice(0,8).map((p,j)=>{
    const [gx,gy,role]=spot(p,j)
    return '<button title="'+esc(name(p)+' · '+role)+'" aria-label="Ver a '+esc(p.name)+'" data-action="person:'+p.id+'" style="left:'+gx+'%;bottom:'+gy+'%"><i data-face="'+p.avatar+'"></i></button>'
  }).join('')
  el.querySelector('footer div').innerHTML=group.map(p=>'<button data-action="person:'+p.id+'">'+esc(p.name)+(p.bed?' · Zzz':'')+'</button>').join('')||'Ahora no hay nadie aquí.'
  icons(el)
}
