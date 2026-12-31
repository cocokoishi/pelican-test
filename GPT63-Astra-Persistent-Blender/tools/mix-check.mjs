// Exercise the browser's own decoder, panning and automation on an
// offline timeline. The three takes include the seaplanes, station, surf
// and both tyre contacts. No music is recorded into these checks.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const sampleRate=48000
const length=11
const source=`
import {makeRail} from './src/ride/rail.js'
import {director} from './src/ride/director.js'
import {motor} from './src/ride/motor.js'
import {makeSound} from './src/ride/sound.js'
const rail=makeRail()
window.testMix=async ({sampleRate,start,speed,length})=>{
  const c=new OfflineAudioContext(2,sampleRate*length,sampleRate)
  let now=0
  // Schedule every event before rendering. Scheduled AudioParams use
  // scene time even though the offline context has not started yet.
  window.AudioContext=class {
    constructor(){
      return new Proxy(c,{get(ctx,key){
        if(key==='currentTime')return now
        if(key==='resume')return ()=>Promise.resolve()
        const v=ctx[key]
        return typeof v==='function'?v.bind(ctx):v
      }})
    }
  }
  const sound=makeSound(()=>{},rail),ride=motor(rail),lens=director(rail)
  sound.setMusic(false)
  sound.enable(true)
  for(let n=0;!sound.loaded&&n<500;n++)await new Promise(k=>setTimeout(k,8))
  if(!sound.loaded)throw Error('Effects failed to decode')
  for(let i=0;i<length*60;i++){
    now=i/60
    ride.seek(start+speed*now)
    const a=ride.state
    a.time=start/16.25+now
    a.speed=speed
    a.coast=a.airborne
    sound.update(a,lens.update(a,ride.here,1/60),ride.here)
  }
  const mix=await c.startRendering()
  const pcm=new Int16Array(mix.length*2)
  let peak=0,energy=0
  const levels=[]
  for(let ch=0;ch<2;ch++){
    const samples=mix.getChannelData(ch)
    let current=0
    for(let i=0;i<samples.length;i++){
      const v=samples[i]
      peak=Math.max(peak,Math.abs(v))
      energy+=v*v
      current+=v*v
      pcm[i*2+ch]=Math.round(Math.min(1,Math.max(-1,v))*32767)
      if((i+1)%sampleRate===0){
        levels.push(+(10*Math.log10(current/sampleRate)).toFixed(1))
        current=0
      }
    }
  }
  const bytes=new Uint8Array(pcm.buffer)
  let s=''
  for(let j=0;j<bytes.length;j+=16384)s+=String.fromCharCode(...bytes.subarray(j,j+16384))
  return {pcm:btoa(s),rms:Math.sqrt(energy/pcm.length),peak,levels}
}
`
const code=await build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,loader:{'.mp3':'dataurl'},write:false})
mkdirSync('.work/foley',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',
  args:['--no-sandbox','--disable-dev-shm-usage']})
try{
  const p=await browser.newPage({offline:true})
  p.on('pageerror',e=>console.error(e.message))
  await p.addScriptTag({content:code.outputFiles[0].text})
  for(const [start,speed,name] of [[4946,16,'arrival'],[5347,14.5,'concourse'],[735,17.2,'tide']]){
    const {rms,peak,pcm,levels}=await p.evaluate(opts=>window.testMix(opts),{start,speed,length,sampleRate})
    console.log(name,{rms,peak,levels})
    assert.ok(peak<.98&&peak>.025&&rms>.003)
    assert.ok(levels.every(v=>Number.isFinite(v)&&v>-65))
    execFileSync('ffmpeg',['-y','-v','error','-f','s16le','-ac','2','-ar',String(sampleRate),
      '-i','-','.work/foley/'+name+'.wav'],{input:Buffer.from(pcm,'base64')})
  }
}finally{await browser.close()}
