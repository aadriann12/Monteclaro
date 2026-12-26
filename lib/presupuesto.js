import {get,put} from '@vercel/blob'

// Microdólares. Ventana móvil que cubre cualquier ciclo de hasta 31 días.
// Se reserva el máximo estimado ANTES de llamar a Google, incluso si hay un
// timeout. El límite se comparte entre pestañas y entre sesiones.
const path='gemini/reservas-v1.json'
const HOUR=3600000, LIMIT=8_000_000
export function estimate(body){
  // Margen para el formato del proveedor. Contamos como un token cada byte
  // UTF-8 del JSON, más 256 de margen, y toda la salida permitida.
  const input=Buffer.byteLength(JSON.stringify(body))+256
  return Math.ceil(input*0.30+body.generation_config.max_output_tokens*2.50)
}
export function allocate(state,kind,cost,now){
  const hour=Math.floor(now/HOUR)
  const rows=state.rows.filter(([at])=>at>=hour-31*24)
  if(rows.some(([at,total,n])=>!Number.isSafeInteger(at)||!Number.isSafeInteger(total)||total<0||!Number.isSafeInteger(n)||n<0))throw Error('Registro inválido')
  const spent=rows.reduce((s,r)=>s+r[1],0)
  const writes=rows.reduce((s,r)=>s+r[2],0)
  const next=(state[kind]??0)+(kind==='round'?30*60*1000:12000)
  const remaining=Math.max(0,next-now)
  const reason=spent+cost>LIMIT?'budget':writes>=1900?'quota':remaining?'wait':''
  if(reason)return {reason,spent,remaining}
  let row=rows.find(([at])=>at===hour)
  if(!row){row=[hour,0,0];rows.push(row)}
  row[1]+=cost;row[2]++
  return {spent:spent+cost,state:{...state,[kind]:now,rows}}
}
export async function reserve(kind,cost,io={get,put}){
  const obj=await io.get(path,{access:'private',useCache:false})
  if(obj&&(obj.statusCode!==200||!obj.blob.etag))throw Error('Lectura no disponible')
  const state=obj?await new Response(obj.stream).json():{rows:[]}
  const choice=allocate(state,kind,cost,Date.now())
  if(choice.reason)return choice
  // Si otra instancia se adelanta, no se permite el gasto de esta solicitud.
  await io.put(path,JSON.stringify(choice.state),{
    access:'private',addRandomSuffix:false,contentType:'application/json',
    ...(obj?{ifMatch:obj.blob.etag,allowOverwrite:true}:{allowOverwrite:false})
  })
  return {spent:choice.spent}
}
