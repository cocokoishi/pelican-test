// Photographs from the same fixed-step physics as the one-button challenge.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
const dest = process.env.TRAIL_DIR || 'checks/ridge'
mkdirSync(dest, { recursive: true })
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import {T} from './shape.js'
import {createScene} from './scene.js'
import {stage,runTrail} from './ridge/rider.js'
import {ridgeScene} from './ridge/stage.js'
import {hz} from './ridge/road.js'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"})
const theater={renderer,...createScene(renderer,{instanceRider:true})}
const trail=ridgeScene(theater)
let course
window.picture=([i,k,offset,shot,width,height,byId])=>{
 if(course?.i!==i)course=stage(i)
 renderer.setSize(width,height)
 theater.camera.aspect=width/height
 theater.camera.updateProjectionMatrix()
 const run=runTrail(course,true)
 const b=typeof k==='number'?course.beats[Math.min(23,k)]:course.beats.find(b=>b.kind===k)
 if(!b)throw Error('missing cue')
 const time=k===99?course.duration-2.61:(byId?b.aim:b.start)/hz+offset
 const s=run.advance(time)
 trail.draw(s,shot)
 return [renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1],Math.round(s.cy*100)/100,renderer.info.render]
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
  p.setDefaultTimeout(300000)
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(-2000))
      errors.push(m.text().slice(-500))
    }
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  if (errors.length) throw Error(errors.join(', '))
  const shots = [
    ['first', 0, 0, -0.613, 0],
    ['hop', 0, 'J', 0.239, 0],
    ['hit', 0, 'J', 0.182, 0, false, true],
    ['glide', 2, 'W', 0.528, 0],
    ['high', 6, 'W', 0.606, 1],
    ['wind', 7, 'J', -0.326, 0],
    ['valley', 11, 10, 0.573, 2],
    ['cabin', 13, 'T', -0.426, 0],
    ['cherry', 15, 'W', 0.356, 0, true],
    ['dusk', 17, 'W', 0.487, 0],
    ['polar', 20, 'W', -0.124, 1, true],
    ['finale', 23, 99, 0, 0],
  ]
  if (process.env.ALL)
    for (let i = 0; i < 24; i++)
      shots.push(['gallery-' + String(i).padStart(2, '0'), i, 'W', 0.443, i % 3 === 2 ? 2 : 0])
  for (const [name, i, cue, dt, shot, portrait = false, aim = false] of shots) {
    const path = dest + '/' + name + '.jpg'
    if (process.env.RESUME && existsSync(path)) continue
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue
    const [w, h] = portrait ? [420, 879] : [960, 540]
    const [pic, y, stats] = await p.evaluate((data) => window.picture(data), [i, cue, dt, shot, w, h, aim])
    if (errors.length || !pic || pic.length < 8000) throw Error(errors.join('\n') || 'No raster')
    writeFileSync(path, Buffer.from(pic, 'base64'))
    console.log(name, 'axle', y, stats.calls, 'draws', stats.triangles, 'faces')
  }
} finally {
  await b.close()
}
