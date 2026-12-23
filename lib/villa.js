import {prepare} from '../public/invierno.js'
import {get,put} from '@vercel/blob'
import {updateTown,newWorld,applyCloud,cloudInput,syncTime} from '../public/mundo.js'
import {awake} from '../public/sociedad.js'
import {replay} from '../public/continuidad.js'
import {madrid} from '../public/reloj.js'
import {infer} from './network.js'
import weights from './weights.js'
import {speak} from './voz.js'

const path='comun/monteclaro-1.json'
function think(w,minute){
  const group=w.people.filter(p=>awake(w,p))
  if(!group.length)return
  let seed=(minute^w.seed)>>>0
  const rng=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const {city,people}=cloudInput(w,group)
  const plans=infer(city,people,weights,rng)
  applyCloud(w,plans,group.map(p=>p.id),'Red neuronal')
  group.forEach((p,i)=>{p.idea=speak(plans[i][0],p.trait,rng)})
}

export function found(ms){
  const w=newWorld(5102,madrid(ms)%1440)
  syncTime(w,ms)
  think(w,w.syncedAt)
  return w
}
export function advanceVilla(w,ms){updateTown(w);prepare(w);replay(w,ms,think);return w}

// Solo se escribe la simulación del servidor. Nunca se acepta una partida
// del navegador. La ruta de lectura solo inicializa una vez el municipio.
export async function village(ms,daily=false,store={get,put}){
  const res=await store.get(path,{access:'private',useCache:false})
  const previous=process.env.MONTECLARO_PREVIOUS_NAME
  const source=res||(!previous?null:await store.get('comun/'+previous+'-1.json',{access:'private',useCache:false}))
  if(source&&(source.statusCode!==200||!source.blob.etag))throw Error('No se pudo leer la villa')
  const w=source?await new Response(source.stream).json():found(ms)
  if(w.version!==5||!Number.isSafeInteger(w.syncedAt)||!w.people?.length)throw Error('Guardado inválido')
  const elapsed=Math.floor(ms/60000)-w.syncedAt
  // El cron diario puede variar dentro de su hora UTC. Nunca se descartan
  // minutos entre dos ejecuciones, aunque falte una o varias noches.
  advanceVilla(w,ms)
  if(!res||daily&&elapsed>0||elapsed>=2*1440){
    try{
      await store.put(path,JSON.stringify(w),{
        access:'private',addRandomSuffix:false,contentType:'application/json',
        ...(res?{allowOverwrite:true,ifMatch:res.blob.etag}:{allowOverwrite:false})
      })
    }catch(error){
      if(res){
        if(!daily){
          console.warn('Guardado diferido omitido',error.name)
          return w
        }
        throw error
      }
      const first=await store.get(path,{access:'private',useCache:false})
      if(!first||first.statusCode!==200)throw error
      return advanceVilla(await new Response(first.stream).json(),ms)
    }
  }
  return w
}
