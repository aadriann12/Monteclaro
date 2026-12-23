export const mapWidth=2626,mapHeight=992
export const barrios = [
  ['El Molino',265,396,'Cultivos y viviendas'],
  ['Plaza Mayor',793,501,'Ayuntamiento, árbol de Navidad y jardines'],
  ['El Mercado',1110,481,'Puestos y herrería'],
  ['La Ribera',1440,506,'Puente y casas del río'],
  ['La Vega',2106,500,'Bosque, laguna y obras vecinales']
]
export const barrio = x=>x<530?0:x<997?1:x<1330?2:x<1586?3:4

export const points = [], links = [], local = barrios.map(()=>[])
const lookup = new Map()
function station(x,y) {
  const key=x+','+y
  if (lookup.has(key)) return lookup.get(key)
  const id=points.length
  points.push([x,y])
  links.push([])
  lookup.set(key,id)
  local[barrio(x,y)].push(id)
  return id
}
function road(...coords) {
  let prev
  for(let i=0;i<coords.length;i+=2) {
    const id=station(coords[i],coords[i+1])
    if(prev!=null) {
      links[prev].push(id)
      links[id].push(prev)
    }
    prev=id
  }
}
// Real street junctions in the 1586 by 992 village illustration.
road(18,534,89,535,153,535,147,572,201,604,270,612,354,614,414,596,458,547,532,534,589,530,641,526,677,527,685,479,732,441,794,421,852,437,899,474,912,525,965,528,1014,538,1082,544,1155,549,1220,547,1295,536,1358,534,1418,534,1486,532,1565,533)
road(677,527,699,572,745,595,786,602,849,588,890,565,912,525)
road(641,526,625,462,655,432,732,441)
road(794,421,794,386,794,348)
road(625,462,568,437,510,418,454,396,395,406,329,399,266,371,253,319,204,285,182,256)
road(899,474,946,448,978,409,1033,393,1115,393,1199,395,1275,392)
road(1486,532,1490,484,1531,433,1544,407)
road(1531,433,1566,339,1532,246,1489,210,1461,153)
road(589,530,621,585,683,621,729,645,781,651,852,640,928,601,965,528)
road(786,602,781,651,773,704,767,769,769,832,764,907,763,973)
road(767,769,709,774,631,796,551,820,474,832,450,807)
road(551,820,475,872,454,929,491,976)
road(764,907,849,916,933,911,1018,931,1091,918,1153,886,1176,834,1159,780,1160,750)
road(489,395,454,396)
road(158,610,147,572)
road(641,526,589,530)
road(458,547,423,566,390,565)
road(1155,549,1155,526)
road(1082,544,1078,517)

// Los cruces nuevos van al final para conservar los índices de partidas previas.
export const trails=[
  [1565,533,1642,533,1730,509,1830,508,1924,530,2010,530,2106,492,2190,492,2280,527,2378,530,2460,488],
  [1730,509,1744,416,1770,330,1860,308,1940,333,2020,333,2086,367,2106,492],
  [2086,367,2180,390,2262,390,2330,365,2425,398,2460,488],
  [1730,509,1694,606,1740,710,1840,743,1930,769,2010,715,2048,634,2010,530],
  [2010,715,2090,773,2172,773,2260,755,2364,768,2444,718,2475,619,2378,530],
  [2280,527,2340,598,2364,684,2364,768]
]
for(const trail of trails)road(...trail)

export const distance = (a,b) => Math.hypot(points[a][0]-points[b][0],points[a][1]-points[b][1])
// Dijkstra routes are shared by all agents that go to the same destination.
const cache = new Map()
export function path(from,to) {
  if(!cache.has(to)) {
    const d = points.map(()=>Infinity), next=[], pending = new Set(points.keys())
    d[to]=0
    while(pending.size) {
      let u
      for(const i of pending) if(u==null||d[i]<d[u]) u=i
      if(d[u]===Infinity) throw Error('Calle desconectada '+points[u])
      pending.delete(u)
      for(const v of links[u]) {
        const alt=d[u]+distance(u,v)
        if(alt<d[v]) {d[v]=alt;next[v]=u}
      }
    }
    cache.set(to,next)
  }
  const route=[]
  for(let i=from;i!==to;) {i=cache.get(to)[i];route.push(i)}
  return route
}

export function nearest(x,y,ids=points.keys()) {
  let best=Infinity, id
  for (const i of ids) {
    const d=Math.hypot(x-points[i][0],y-points[i][1])
    if(d<best) {best=d;id=i}
  }
  return id
}
