import {village} from '../lib/villa.js'
import {safeEqual} from '../lib/http.js'
export async function GET(request){
  const key=process.env.CRON_SECRET
  if(!key||!safeEqual(request.headers.get('authorization')||'','Bearer '+key))return new Response(null,{status:401})
  try{
    const w=await village(Date.now(),true)
    return Response.json({minute:w.syncedAt},{headers:{'Cache-Control':'no-store'}})
  }catch(error){
    console.warn('Guardado diario fallido',error.name)
    return Response.json({error:'Sin acceso a la villa'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
