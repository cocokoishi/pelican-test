// Still photography of the clockwork diorama using the interactive camera.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
const target = process.env.PLANET_DIR || 'checks/planet'
const variant = process.env.FAST ? 0.66 : 1
mkdirSync(target, { recursive: true })
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
   import {T} from './shape.js'
   import {littlePlanet} from './planet/stage.js'
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
   renderer.shadowMap.enabled=true
   renderer.shadowMap.type=T.PCFSoftShadowMap
   const set=littlePlanet()
   window.record=([position,view,w,h,zoom=1,time=3*position,outfit=0])=>{
    renderer.setSize(w,h)
    set.draw({position,view,time,aspect:w/h,zoom,delivered:8,outfit})
    renderer.render(set.scene,set.camera)
    return [renderer.info.render,renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]]
   }
 `,
  },
  bundle: true,
  write: false,
})
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ offline: true })
  const errors = []
  p.setDefaultTimeout(300000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-1400))
    }
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const shots = [
    ['coast', 0, 0, 1280, 768, 1, 0],
    ['wide', 1, 1, 1280, 800, 1, 2.7],
    ['sun', 7.22, 2, 1280, 720, 1, 22.66],
    ['maple', 13, 0, 576, 1038, 1, 5.2],
    ['polar', 20, 1, 576, 1038, 1, 11.73],
    ['home', 22.8, 0, 1280, 720, 1, 50.83],
    ['tea', 15.72, 0, 1280, 720, 1, 36.12],
    ['train', 11.02, 0, 1280, 720, 0.896, 32],
  ]
  for (const [name, position, view, w, h, zoom, time] of shots) {
    const file = target + '/' + name + '.jpg'
    if (process.env.RESUME && existsSync(file)) continue
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
    const [stats, data] = await p.evaluate(
      (args) => window.record(args),
      [position, view, Math.round(variant * w), Math.round(variant * h), zoom, time],
    )
    if (errors.length || !data || data.length < 8000) throw Error(errors.join(',') || 'No picture received')
    console.log(name, stats.triangles, 'triangles', stats.calls, 'draw calls')
    writeFileSync(file, Buffer.from(data, 'base64'))
  }
} finally {
  await b.close()
}
