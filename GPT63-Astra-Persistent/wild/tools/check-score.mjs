// Decode shipped MP3s with Chromium and render one complete programme via
// the same AudioParam scheduling path as the race. No loudspeakers needed.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
const result = await build({
  stdin: {
    contents: `
 import {cues,mix} from './wild/sound/score.js'
 import {decodeTrack} from './wild/sound/decode.js'
 import {schedule,interval,length} from './wild/sound/program.js'
 import rush from './wild/sound/rush.mp3'
 window.doMix=async function(sampleRate,listen){
   const ctx=new OfflineAudioContext(2,(cues.length*interval+7)*sampleRate,sampleRate)
   const spine=ctx.createGain()
   spine.gain.value=.818*.895
   spine.connect(ctx.destination)
   const durations=[]
   let t=0,first=null
   for(let i=0;i<cues.length;i++){
    const wave=await decodeTrack(ctx,cues[i])
    if(i===0)first=wave
    durations.push(wave.duration)
    t=schedule(ctx,wave,spine,t,mix[i],i===0).next
   }
   schedule(ctx,first,spine,t,mix[0])
   const pass=await decodeTrack(ctx,rush)
   const wind=ctx.createBufferSource()
   wind.buffer=pass
   const pan=ctx.createStereoPanner()
   pan.pan.value=-.65
   wind.connect(pan).connect(spine)
   wind.start(3.5)
   const wave=await ctx.startRendering()
   let smallest=1,peak=0
   const meter=[],inspect=[]
   for(const ch of [0,1]){
    const data=wave.getChannelData(ch)
    let sum=0
    for(let i=0;i<data.length;i++){
     const value=data[i]
     peak=Math.max(peak,Math.abs(value))
     sum+=value*value
     if(i%sampleRate===sampleRate-1){
      const rms=Math.sqrt(sum/sampleRate)
      if(ch===0)meter.push(rms)
      smallest=Math.min(smallest,rms)
      sum=0
     }
    }
   }
   const channel=wave.getChannelData(0),other=wave.getChannelData(1)
   for(let i=0;i<=cues.length;i++){
    const firstSample=Math.max(0,i*interval-3)*sampleRate
    let min=1
    const windows=9*20
    const step=sampleRate/20
    let joined=''
    const stride=sampleRate===48000?2:1
    for(let j=0;j<windows;j++){
     let sum=0
     for(let x=0;x<step;x++){
      const p=firstSample+j*step+x
      const a=channel[p],b=other[p]
      sum+=a*a+b*b
      if(listen&&x%stride===0){
       const s=Math.round((a+b)*16384)
       joined+=String.fromCharCode(s&255,(s>>8)&255)
      }
     }
     min=Math.min(min,Math.sqrt(sum/(step*2)))
    }
    if(listen)await window.hear(btoa(joined))
    inspect.push(min)
   }
   return {durations,rush:pass.duration,length,peak,smallest,inspect,seconds:meter.length}
 }`,
    resolveDir: process.cwd(),
  },
  loader: { '.mp3': 'dataurl' },
  write: false,
  bundle: true,
  minify: true,
  platform: 'browser',
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ offline: true })
  const listen = !!process.env.MIX_PCM
  const segments = []
  if (listen) await page.exposeFunction('hear', (entry) => segments.push(Buffer.from(entry, 'base64')))
  await page.addScriptTag({ content: result.outputFiles[0].text })
  const report = await page.evaluate((yes) => window.doMix(48000, yes), listen)
  console.log(report)
  assert.equal(report.durations.length, 7)
  assert.equal(report.seconds, 658)
  assert.ok(report.peak > 0.05 && report.peak < 0.99)
  assert.ok(report.smallest > 0.004)
  assert.ok(report.inspect.every((level) => level > 0.0001))
  assert.ok(report.durations.every((value) => Math.abs(value - report.length) < 0.054))
  assert.ok(Math.abs(report.rush - 2.7) < 0.055)
  if (listen) writeFileSync(process.env.MIX_PCM, Buffer.concat(segments))
} finally {
  await browser.close()
}
