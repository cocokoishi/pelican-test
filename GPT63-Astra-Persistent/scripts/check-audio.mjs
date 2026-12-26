import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'

const fixture = await build({
  stdin: {
    contents: `
import {audio} from './audio.js'
const sound=audio()
let context
const create=AudioContext.prototype.createBufferSource
window.starts=[]
AudioContext.prototype.createBufferSource=function(){
 context=this
 const source=create.call(this)
 const start=source.start.bind(source),stop=source.stop.bind(source)
 const entry={}
 source.start=(...args)=>{
   entry.duration=source.buffer.duration
   entry.channels=source.buffer.numberOfChannels
   entry.when=context.currentTime
   if(entry.channels===2){
     window.starts.push(entry)
     const channels=source.buffer
     let max=0,rms=0
     const a=channels.getChannelData(0),b=channels.getChannelData(1)
     for(let i=0;i<a.length;i++){max=Math.max(max,Math.abs(a[i]),Math.abs(b[i]));rms+=(a[i]*a[i]+b[i]*b[i])*.5}
     entry.peak=max
     entry.rms=Math.sqrt(rms/a.length)
     entry.seam=Math.abs(a[0]-a.at(-1))
   }
   start(...args)
 }
 source.stop=when=>{entry.stop=when-context.currentTime;stop(when)}
 return source
}
window.toggle=()=>sound.toggle()
window.enter=i=>sound.tick(2,true,true,0,i)
window.togglePause=()=>sound.tick(0,false,false)
window.audible=()=>context?.state==='running'
`,
    resolveDir: process.cwd() + '/src',
  },
  loader: { '.mp3': 'dataurl' },
  bundle: true,
  write: false,
})
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-gpu', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await b.newPage({ offline: true })
  const errors = []
  p.setDefaultTimeout(180000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^http/.test(r.url())) errors.push('External audio request')
  })
  await p.addScriptTag({ content: fixture.outputFiles[0].text })
  await p.evaluate(() => window.enter(3))
  assert.equal(await p.evaluate(() => window.starts.length), 0)
  assert.equal(await p.evaluate(() => window.toggle()), true)
  await p.waitForFunction(() => window.audible())
  for (let i = 0; i < 8; i++) {
    await p.evaluate((n) => window.enter(n), i)
    await p.waitForFunction((n) => window.starts.length > n, i, { polling: 80 })
    await p.evaluate((n) => window.enter(n), i)
    assert.equal(await p.evaluate(() => window.starts.length), i + 1)
  }
  await p.evaluate(() => window.togglePause())
  const sounds = await p.evaluate(() => window.starts)
  for (let i = 0; i < sounds.length; i++) {
    const { channels, duration, peak, rms, seam, stop } = sounds[i]
    assert.equal(channels, 2)
    assert.ok(Math.abs(duration - 11.75) < 0.08)
    assert.ok(peak > 0.11 && peak < 1, 'peak ' + peak)
    assert.ok(rms > 0.043 && rms < 0.14, 'RMS ' + rms)
    assert.ok(seam < 0.25)
    assert.ok(i === 7 ? stop < 0.55 : stop > 3.6)
    console.log('Region', i + 1, 'peak', peak.toFixed(3), 'RMS', rms.toFixed(3), 'seam', seam.toFixed(4))
  }
  // An old decoder completion cannot restart playback after the user mutes.
  await p.evaluate(() => {
    window.enter(0)
    window.toggle()
    window.enter(0)
  })
  await p.waitForTimeout(450)
  assert.equal(await p.evaluate(() => window.starts.length), 8)
  assert.deepEqual(errors, [])
  console.log('All eight offline ambience loops, boundaries, crossfades and mute checked.')
} finally {
  await b.close()
}
