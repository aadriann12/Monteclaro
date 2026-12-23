// Paisaje sonoro procedural con Web Audio API (sin archivos externos).
let ctx=null,master=null,filter=null,ambientGain=null,enabled=false

function ensure(){
  if(ctx)return true
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return false
  try{
    ctx=new AC()
    master=ctx.createGain()
    master.gain.value=0.055
    master.connect(ctx.destination)

    const len=ctx.sampleRate*2
    const buf=ctx.createBuffer(1,len,ctx.sampleRate)
    const data=buf.getChannelData(0)
    let last=0
    for(let i=0;i<len;i++){
      const white=Math.random()*2-1
      last=(last+0.04*white)/1.04
      data[i]=last*3
    }
    const src=ctx.createBufferSource()
    src.buffer=buf
    src.loop=true

    filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=340

    ambientGain=ctx.createGain()
    ambientGain.gain.value=0.25

    src.connect(filter)
    filter.connect(ambientGain)
    ambientGain.connect(master)
    src.start()
    return true
  }catch{return false}
}

export const sound={
  setEnabled(on){
    enabled=!!on
    if(!enabled){
      if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})
      return
    }
    if(ensure()&&ctx.state==='suspended')ctx.resume().catch(()=>{})
  },
  update(camera,w,roomOpen,winter){
    if(!enabled||!ctx||ctx.state!=='running')return
    const now=ctx.currentTime
    const river=camera.x>=1250
    const freq=roomOpen?260:river?640:winter?420:320
    const gain=roomOpen?0.18:river?0.45:winter?0.28:0.2
    filter.frequency.setTargetAtTime(freq,now,0.35)
    ambientGain.gain.setTargetAtTime(gain,now,0.35)
  },
  chime(kind='noon'){
    if(!enabled||!ctx||ctx.state!=='running')return
    const now=ctx.currentTime
    const freqs=kind==='dawn'?[392,523.25]:kind==='task'?[523.25,659.25]:[329.63,440]
    freqs.forEach((f,i)=>{
      const osc=ctx.createOscillator()
      const g=ctx.createGain()
      osc.type='sine'
      osc.frequency.value=f
      g.gain.setValueAtTime(0.0001,now+i*0.18)
      g.gain.exponentialRampToValueAtTime(0.22,now+i*0.18+0.03)
      g.gain.exponentialRampToValueAtTime(0.0001,now+i*0.18+1.2)
      osc.connect(g);g.connect(master)
      osc.start(now+i*0.18)
      osc.stop(now+i*0.18+1.25)
    })
  }
}
