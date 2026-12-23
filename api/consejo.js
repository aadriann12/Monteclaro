import { infer } from '../lib/network.js'
import weights from '../lib/weights.js'
import {lineFor,speak} from '../lib/voz.js'
import {readJson} from '../lib/http.js'
const integer = (x, max) => Number.isInteger(x) && x >= 0 && x <= max
const tuple = (a, limits) => Array.isArray(a) && a.length === limits.length && limits.every((m,i)=>integer(a[i],m))
const reply = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
export async function POST(request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return reply({error:'origen'},403)
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply({error:'formato'},400)
  const data = await readJson(request,12000)
  if (!data) return reply({error:'formato'},400)
  if (!tuple(data?.city,[999999,23,999999,999999,999999,300,4,1]) ||
      !Array.isArray(data?.people) || data.people.length < 1 || data.people.length > 300 ||
      !data.people.every(p=>tuple(p,[7,3,100,100,100,3,5]))) return reply({error:'datos'},400)
  if(data.language!==undefined)return reply({error:'grupo'},400)
  const {people,city,context,topic}=data
  if(context!==undefined&&(!Array.isArray(context)||context.length!==people.length||
    !context.every(entry=>tuple(entry,[1,1,1,4])))) return reply({error:'contexto'},400)
  if(topic!==undefined){
    if(people.length!==1||!integer(topic,11))return reply({error:'tema'},400)
    return reply({line:speak(topic,people[0][1]),model:'Voz de Monteclaro'})
  }
  const planes=infer(city,people,weights)
  const lines=people.map((p,i)=>lineFor(p,planes[i],context?.[i]))
  return reply({planes,lines,idea:lines[0],model:'Red neuronal',voice:'Voz de Monteclaro'})
}
