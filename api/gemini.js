import {consult,configured} from '../lib/gemini.js'
export function GET(){
  return Response.json({configured:configured(process.env)},{headers:{'Cache-Control':'no-store'}})
}
export function POST(request){return consult(request)}
