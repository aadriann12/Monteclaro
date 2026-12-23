import {village} from '../lib/villa.js'
export async function GET(request){
  const key=process.env.CRON_SECRET
  if(!key||request.headers.get('authorization')!=='Bearer '+key)return new Response(null,{status:401})
  const w=await village(Date.now(),true)
  return Response.json({minute:w.syncedAt},{headers:{'Cache-Control':'no-store'}})
}
