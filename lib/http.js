import {createHash,timingSafeEqual} from 'node:crypto'

export function safeEqual(a,b){
  const ha=createHash('sha256').update(Buffer.isBuffer(a)?a:String(a)).digest()
  const hb=createHash('sha256').update(Buffer.isBuffer(b)?b:String(b)).digest()
  return timingSafeEqual(ha,hb)
}

export async function readJson(req,maxBytes){
  const len=req.headers.get('content-length')
  if(len!==null){
    const n=Number(len)
    if(Number.isFinite(n)&&n>maxBytes)return null
  }
  let text
  if(req.body){
    const reader=req.body.getReader()
    const chunks=[]
    let total=0
    try{
      while(true){
        const {done,value}=await reader.read()
        if(done)break
        total+=value.byteLength
        if(total>maxBytes){
          await reader.cancel().catch(()=>{})
          return null
        }
        chunks.push(value)
      }
      text=Buffer.concat(chunks).toString('utf8')
    }catch{return null}
  }else{
    try{text=await req.text()}catch{return null}
    if(Buffer.byteLength(text)>maxBytes)return null
  }
  try{return JSON.parse(text)}catch{return null}
}
