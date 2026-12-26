// Compare radiance at the end of a blend with the same bearing after
// crossing into the new sector; exercise sky, PMREM and specular shading.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { assetTable } from './assets.mjs'
import assert from 'node:assert/strict'

const source = await build({
  bundle: true,
  write: false,
  minify: true,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
   import {daylight} from './wild/lib/daylight.js'
   import {T} from './wild/lib/space.js'
   import {installAssets} from './wild/lib/stock.js'
   window.study=async media=>{
     installAssets(media)
     const scene=new T.Scene()
     const renderer=new T.WebGLRenderer({antialias:false})
     renderer.setSize(112,72)
     const view=new T.PerspectiveCamera(72,112/72,.1,160)
     view.position.set(0,0,4)
     const ball=new T.Mesh(new T.SphereGeometry(1,42,24),new T.MeshStandardMaterial({metalness:.96,roughness:.163}))
     scene.add(ball)
     const sun=daylight(renderer,scene)
     const gl=renderer.getContext()
     const pixels=new Uint8Array(112*72*4)
     const info=[]
     function frame(tag) {
       sun.center()
       renderer.render(scene,view)
       gl.readPixels(0,0,112,72,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
       const measure=(fromX,toX,fromY,toY)=>{
         let sum=0
         for(let y=fromY;y<toY;y++)for(let x=fromX;x<toX;x++) {
            const k=(y*112+x)*4
            sum+=pixels[k]+pixels[k+1]+pixels[k+2]
         }
         return sum/(3*(toX-fromX)*(toY-fromY))
       }
       const spec=sun.current
       const light=measure(3,109,55,68)
       const metal=measure(50,62,32,43)
       info.push({tag,light,metal,exposure:spec.exposure,change:sun.sky.skyChange.value,night:sun.sky.nightTime.value,env:scene.environment.name,err:gl.getError()})
     }
     await sun.set('shore')
     frame('afternoon')
     await sun.prepare('stars')
     frame('prepared')
     for(const w of [.25,.5,.75,1]){
       sun.blend('shore','stars',w)
       frame('blend')
     }
     await sun.set('stars')
     frame('night')
     await sun.prepare('shore')
     sun.blend('stars','shore',.5)
     frame('return')
     await sun.set('shore')
     frame('day')
     await sun.set('stars')
     ball.visible=false
     view.position.set(0,0,0)
     view.fov=3.67
     view.lookAt(sun.sky.lunarAxis.value)
     view.updateProjectionMatrix()
     sun.sky.phaseAngle.value=.22
     frame('full')
     sun.sky.phaseAngle.value=2.29
     frame('crescent')
     view.fov=36
     view.updateProjectionMatrix()
     sun.advance(4327.813,{route:{i:20},change:0})
     sun.sky.polar.value=0
     frame('clear sky')
     sun.sky.polar.value=1
     frame('aurora')
     await sun.set('shore')
     // Back-to-back probes against black targets of equal radiance.
     const card=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide}))
     scene.add(card)
     view.fov=3
     view.far=1860
     view.updateProjectionMatrix()
     for(const [d,y] of [[6,0],[173,0],[460,0],[460,93],[460,163],[1660,0]]){
       card.position.set(0,y,-Math.sqrt(d*d-y*y))
       view.lookAt(card.position)
       frame('mist '+d+'m / '+y+'m')
     }
     renderer.dispose()
     return info
   }
  `,
  },
})
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const page = await b.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 412)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-1050))
  })
  const sources = assetTable('wild/assets', (key) =>
    /^(sky\/(qwantani_night|table_mountain_2)|astronomy\/)/.test(key),
  )
  await page.addScriptTag({ content: source.outputFiles[0].text })
  const samples = await page.evaluate((media) => window.study(media), sources)
  console.log('Shader diagnostics', errors)
  console.table(samples)
  assert.deepEqual(errors, [])
  assert.ok(samples[9].light < 154 && samples[11].light < 136)
  assert.ok(samples[9].metal > samples[10].metal + 26)
  assert.ok(samples[12].light + samples[12].metal > samples[11].light + samples[11].metal + 0.7)
  const [close, road, ground, low, loft, edge] = samples.slice(13).map((m) => m.metal)
  assert.ok(close < 0.5 && road > 26 && road < 109)
  assert.ok(ground > road + 59 && edge > ground + 15)
  assert.ok(low < ground - 31 && loft < low - 9)
  assert.ok(samples.every((m) => m.err === 0))
  for (const [i, j] of [
    [0, 1],
    [0, 8],
    [3, 7],
    [5, 6],
  ]) {
    assert.ok(Math.abs(samples[i].light - samples[j].light) < 0.12)
    assert.ok(Math.abs(samples[i].metal - samples[j].metal) < 0.24)
  }
  for (const k of [2, 3, 4]) {
    assert.equal(samples[k].env, 'PMREM.rollingSky')
    assert.ok(samples[k].light < samples[k - 1].light)
    assert.ok(samples[k].night > samples[k - 1].night)
  }
  assert.ok(samples[0].light > samples[6].light * 1.72 && samples[0].metal > samples[6].metal)
} finally {
  await b.close()
}
