export const N=32
export const H=28
export const O=10
const onehot=(i,n)=>Array.from({length:n},(_,j)=>+(j===i))
export function features([day,hour,food,wood,gold,population,policy,building],[job,trait,full,energy,mood,party,last]) {
  const scale=(x,k)=> Math.min(1,x/k)
  return [1,+(hour<6||hour>=22),+(hour>=9&&hour<17),
    scale(food,population*2),scale(wood,180),scale(gold,2000),building,
    +([0,1,3].includes(job)),+(job===2),+(job===5),
    ...onehot(trait,4),full/100,energy/100,mood/100,...onehot(party,4),...onehot(last,6),...onehot(policy,5)]
}
export function normalize(z,offset,n) {
  const m=Math.max(...z.slice(offset,offset+n))
  let s=0
  for(let i=offset;i<offset+n;i++) s+=z[i]=Math.exp(z[i]-m)
  for(let i=offset;i<offset+n;i++) z[i]/=s
}
export function forward(input,{a,b}) {
  const h=new Float64Array(H+1), y=new Float64Array(O)
  h[H]=1
  for(let i=0;i<H;i++) {
    let v=0
    for(let j=0;j<N;j++) v+=a[i*N+j]*input[j]
    h[i]=Math.tanh(v)
  }
  for(let i=0;i<O;i++) {
    for(let j=0;j<=H;j++) y[i]+=b[i*(H+1)+j]*h[j]
  }
  normalize(y,0,6)
  normalize(y,6,4)
  return {h,y}
}
export function infer(city,people,weights,rng=Math.random) {
  return people.map(p=>{
    const {y}=forward(features(city,p),weights)
    function sample(start,n) {
      let r=rng()
      for(let i=0;i<n-1;i++) if((r-=y[start+i])<0) return i
      return n-1
    }
    return [sample(0,6),sample(6,4)]
  })
}
