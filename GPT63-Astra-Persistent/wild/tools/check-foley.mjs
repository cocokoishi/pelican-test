// Check localisation and moving contact using the production Web Audio graph.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {seed} from './wild/lib/space.js'
import {racer} from './wild/race/motion.js'
import {packNoise,noiseBank} from './wild/sound/field.js'
window.run=async function(rate){
 const ctx=new OfflineAudioContext(2,rate*9,rate)
 const route=ctx.createGain()
 route.gain.value=.818
 route.connect(ctx.destination)
 const {loop}=noiseBank(ctx,route,seed(773))
 const echo=ctx.createGain()
 const field=packNoise(ctx,route,loop,echo)
 const rider=racer(0,310)
 rider.v=34
 const other=racer(1,310)
 rider.pack=[other]
 other.v=34
 for(let i=0;i<270;i++){
    const t=i/30
    rider.clock=t
    other.clock=t
    other.d=t<2?310:377
    other.lane=t<1?-1.54:1.54
    rider.flight=t>=3&&t<5||t>=7?1:0
    rider.air=!!rider.flight
    rider.braking=t>=5&&t<6?1:0
    rider.slide=.913*rider.braking
    field(rider,.613,t)
 }
 const mix=await ctx.startRendering()
 let peak=0
 const powers=[]
 for(let i=0;i<9;i++){
   const channels=[]
   for(let j=0;j<2;j++){
     const wave=mix.getChannelData(j)
     let energy=0
     for(let k=i*rate+Math.ceil(rate*.29);k<(i+1)*rate;k++){
       const x=wave[k]
       energy+=x*x
       peak=Math.max(peak,Math.abs(x))
     }
     channels.push(Math.sqrt(energy/(.71*rate)))
   }
   powers.push(channels)
 }
 return {powers,peak}
}
`,
  },
  bundle: true,
  platform: 'browser',
  minify: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-gpu', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ offline: true })
  await page.addScriptTag({ content: result.outputFiles[0].text })
  for (const rate of [44100, 48000]) {
    const { powers, peak } = await page.evaluate((rate) => window.run(rate), rate)
    const [left, right, far, up, down, braking, free, driveA, driveB] = powers
    console.log({ rate, peak, left, right, far, up, down, braking, free })
    assert.ok(peak > 0.012 && peak < 0.73)
    assert.ok(left[0] > left[1] * 3)
    assert.ok(right[1] > right[0] * 3)
    assert.ok(far[0] < left[0] * 0.2)
    assert.ok(up[0] + down[0] > 4 * far[0])
    assert.ok(braking[0] > free[0] * 6)
    assert.ok(driveA[0] + driveB[0] > 2 * (up[0] + down[0]))
  }
} finally {
  await browser.close()
}
