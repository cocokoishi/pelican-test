// Original bicycle bell, freewheel clicks, surf and wind. No external audio.
export function audio(){
 let ctx,wind,surf,enabled=false,last=-1
 function init(){
  if(!ctx){
   ctx=new AudioContext()
   const buf=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
   const data=buf.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   function breeze(hz){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    src.buffer=buf;src.loop=true;filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.48
    gain.gain.value=0;src.connect(filter).connect(gain).connect(ctx.destination);src.start()
    return gain.gain
   }
   wind=breeze(314);surf=breeze(1250)
  }
  ctx.resume()
 }
 function note(hz,n,d,delay){
  const at=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain()
  osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,at)
  gain.gain.exponentialRampToValueAtTime(n,at+.003)
  gain.gain.exponentialRampToValueAtTime(.0001,at+d)
  osc.connect(gain).connect(ctx.destination);osc.start(at);osc.stop(at+d+.02)
 }
 function bell(){
  init()
  for(const dt of [0,.118]){
   note(1184,.081,.98,dt);note(1632,.045,.64,dt);note(3375,.031,.376,dt)
  }
 }
 function tick(t,active,water){
  if(!ctx)return
  const on=enabled&&active
  wind.setTargetAtTime(on?.083+.019*Math.sin(t*.53):0,ctx.currentTime,.26)
  surf.setTargetAtTime(on&&water?.026+.018*Math.sin(t*1.1):0,ctx.currentTime,.35)
  if(on&&Math.floor(t*6)!==last){
   last=Math.floor(t*6);note(572+Math.random()*70,.005,.017,0)
  }
 }
 return {bell,tick,toggle(){init();enabled=!enabled;return enabled}}
}
