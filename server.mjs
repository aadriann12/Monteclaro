import {found,advanceVilla} from './lib/villa.js'
const demo=found(Date.now())
import {GET as status, POST as gemini} from './api/gemini.js'
import {GET as diario} from './api/diario.js'
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {POST} from './api/consejo.js'
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain'}
const security={
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'same-origin',
  'X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'"
}
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const isApi=url.pathname.startsWith('/api/')
  if(isApi){
    try{
      if(url.pathname==='/api/villa'&&req.method==='GET'){
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'})
        return res.end(JSON.stringify({world:advanceVilla(demo,Date.now())}))
      }
      if(url.pathname==='/api/gemini'&&req.method==='GET'){
        const result=status()
        res.writeHead(200,Object.fromEntries(result.headers))
        return res.end(await result.text())
      }
      if(url.pathname==='/api/diario'&&req.method==='GET'){
        const result=await diario(new Request(url,{method:'GET',headers:req.headers}))
        res.writeHead(result.status,Object.fromEntries(result.headers))
        return res.end(await result.text())
      }
      if(['/api/consejo','/api/gemini'].includes(url.pathname)&&req.method==='POST') {
        const run=url.pathname==='/api/gemini'?gemini:POST
        const result=await run(new Request(url,{method:'POST',headers:req.headers,body:req,duplex:'half'}))
        res.writeHead(result.status,Object.fromEntries(result.headers))
        return res.end(await result.text())
      }
      res.writeHead(404,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'no encontrado'}))
    }catch(error){
      console.error('API error',url.pathname,error)
      res.writeHead(500,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({error:'error interno'}))
    }
  }
  try{
    const path=url.pathname==='/'?'/index.html':url.pathname
    if(!/^\/(assets\/)?[a-zA-Z0-9._-]+$/.test(path)||!types[extname(path)])throw Error()
    const file=await readFile(new URL('./public'+path,import.meta.url))
    res.writeHead(200,{...security,'Content-Type':types[extname(path)]})
    res.end(file)
  }catch{res.writeHead(404);res.end()}
}).listen(4173,'127.0.0.1',()=>console.log('Monteclaro  http://127.0.0.1:4173'))
