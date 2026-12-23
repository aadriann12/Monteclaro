// Imitation of a deliberately authored utility model on synthetic city states.
// No user data, recorded games, or measured human preferences.
import {features,forward,normalize,N,H,O} from '../lib/network.js'
import {writeFileSync} from 'node:fs'
let seed=312
const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const int=n=>Math.floor(random()*n)
const init=n=>Array.from({length:n},()=>random()*.4-.2)
const model={a:init(N*H),b:init((H+1)*O)}
function example(){
  const job=int(8), trait=int(4), food=int(101),energy=int(101),mood=int(101),party=int(4),last=int(6)
  const hour=int(24),build=int(2),pop=12+int(49),r=int(pop*5+40),wood=int(270),gold=int(2500),policy=int(5)
  const x=features([1,hour,r,wood,gold,pop,policy,build],[job,trait,food,energy,mood,party,last])
  const night=hour<6||hour>=22
  const scores=[
    2.8+1.4*x[2]+(1-x[3])*x[7]*2+(1-x[4])*x[8]*2+(trait===1?.7:0)-night*2,
    9-food*.115+(policy===0?.45:0),
    8.5-energy*.105+night*3,
    4-mood*.028+(trait===0?1:0),
    build?2.45+(job===5?2.6:0)+(trait===2?.8:0):-12,
    2.25+(trait===3?1:0)+(policy===3?.5:0),
    (100-food)/42+(1-x[3])*2, (1-x[5])*2+(job===4?1:0),
    build*1.1+(1-x[4])*.6+(job===5?1:0), (100-mood)/39+.2
  ]
  scores[last]-=1.2
  scores[6+trait]+=1.25
  scores[6+party]+=1.1
  if(policy!==4) scores[6+policy]-=.6
  normalize(scores,0,6)
  normalize(scores,6,4)
  return {x,scores}
}
function step(lr) {
  const {x,scores}=example(),{h,y}=forward(x,model)
  const dh=new Float64Array(H)
  for(let i=0;i<O;i++){
    const err=y[i]-scores[i]
    for(let j=0;j<=H;j++) {
      const k=i*(H+1)+j
      if(j<H) dh[j]+=err*model.b[k]
      model.b[k]-=lr*err*h[j]
    }
  }
  for(let i=0;i<H;i++) {
    const d=lr*dh[i]*(1-h[i]*h[i])
    for(let j=0;j<N;j++) model.a[i*N+j]-=d*x[j]
  }
}
for(let t=0;t<95000;t++) step(.023*(1-t/100000))
const round=a=>a.map(v=>+v.toFixed(5))
writeFileSync(new URL('../lib/weights.js',import.meta.url),'export default '+JSON.stringify({a:round(model.a),b:round(model.b)})+'\n')

