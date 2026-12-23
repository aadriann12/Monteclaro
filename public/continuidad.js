import {syncMadrid} from './reloj.js'
import {tick} from './mundo.js'

// El servidor y la vista pública recorren exactamente los mismos minutos.
// Las animaciones de cada visitante se aplican solo a una copia de pantalla.
export const period=10
export function replay(w,ms,think){
  const target=Math.floor(ms/60000)
  if(!Number.isSafeInteger(w.syncedAt)||target<w.syncedAt)return
  while(w.syncedAt<target){
    const end=Math.min(w.syncedAt+1440,target)
    let minute=w.syncedAt
    syncMadrid(w,end*60000,true,world=>{
      tick(world,false)
      if(++minute%period===0)think?.(world,minute)
    },()=>{})
  }
}
