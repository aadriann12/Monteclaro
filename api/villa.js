import {village} from '../lib/villa.js'
export async function GET(){
  try{
    if(process.env.VERCEL_ENV==='preview')throw Error('Vista previa')
    const world=await village(Date.now())
    const ttl=Math.max(1,Math.min(25,600-Math.floor(Date.now()/1000)%600))
    return Response.json({world},{headers:{'Cache-Control':'public, max-age=0, must-revalidate','Vercel-CDN-Cache-Control':'public, s-maxage='+ttl}})
  }catch(error){
    console.warn('Villa no disponible',error.name)
    return Response.json({error:'Sin acceso a la villa'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
}
