// One minute of in-engine photography. 30 fps, 25 shots. Resumable at any frame.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
const fps = 30
// Frame count, starting second in the story, then the two camera keys.
// Each key sets yaw, pitch, focus distance, aim height and horizontal lead.
const shots = [
  [75, 13.388, [0.104, 0.051, 8.719, 2.775, 0.031], [0.421, 0.274, 15.167, 2.135, -1.574]],
  [60, 14.88, [0.462, 0.337, 17.048, 2.074, -2.627], [0.112, 0.177, 14.458, 2.417, -1.579]],
  [90, 12.516, [0.138, 0.201, 16.718, 2.587, -2.138], [0.32, 0.121, 14.827, 2.674, -1.728]],
  [60, 16.967, [0.159, 0.006, 13.331, 2.601, -2.141], [0.279, 0.219, 15.931, 2.372, -1.719]],
  [75, 13.33, [0.274, 0.101, 14.963, 2.725, -1.851], [0.06, 0.048, 15.694, 2.956, -2.165]],
  [60, 15.643, [0.094, 0.166, 15.998, 2.393, -2.847], [0.394, 0.321, 12.52, 2.041, -1.341]],
  [60, 15.629, [0.13, 0.265, 15.316, 2.353, -1.92], [0.309, 0.125, 14.169, 2.537, -1.272]],
  [60, 14.696, [0.716, 0.07, 11.192, 2.619, -0.268], [0.253, 0.041, 16.513, 2.771, -1.582]],
  [90, 18.366, [0.298, 0.18, 15.97, 2.68, -1.66], [0.173, 0.073, 13.335, 2.706, -1.798]],
  [60, 14.174, [0.097, 0.242, 16.017, 2.178, -2.823], [0.263, 0.095, 14.371, 2.437, -1.813]],
  [60, 14.644, [0.19, 0.074, 13.513, 2.384, -1.795], [0.422, 0.164, 15.376, 2.482, -1.265]],
  [90, 14.815, [0.354, 0.071, 13.26, 2.35, -1.428], [0.146, 0.196, 17.044, 2.435, -2.683]],
  [60, 15.583, [0.3, 0.25, 16.97, 2.44, -1.88], [0.107, 0.149, 15.24, 2.133, -1.777]],
  [60, 12.876, [0.064, 0.18, 14.274, 2.397, -2.518], [0.278, 0.138, 14.794, 2.151, -1.775]],
  [75, 14.627, [0.454, 0.324, 16.917, 2.316, -1.705], [0.097, 0.071, 14.516, 2.481, -2.329]],
  [75, 14.813, [0.095, 0.041, 15.26, 2.635, -2.232], [0.337, 0.192, 14.166, 2.424, -1.512]],
  [75, 11.44, [0.293, 0.113, 15.882, 2.773, -2.293], [0.149, 0.306, 16.291, 2.694, -2.453]],
  [75, 14.415, [0.031, 0.087, 16.195, 2.703, -2.996], [0.269, 0.179, 14.484, 2.473, -1.445]],
  [60, 14.881, [0.378, 0.176, 14.203, 2.559, -1.142], [0.018, 0.127, 15.793, 2.567, -2.074]],
  [75, 14.631, [0.047, 0.281, 16.077, 2.198, -2.015], [0.362, 0.117, 13.86, 2.11, -1.193]],
  [90, 14.376, [0.382, 0.072, 15.128, 2.857, -1.164], [0.11, 0.035, 14.783, 2.865, -2.189]],
  [60, 12.371, [0.185, 0.128, 15.261, 2.376, -2.457], [0.322, 0.25, 15.667, 2.263, -1.61]],
  [60, 15.444, [0.46, 0.385, 16.291, 2.025, -1.836], [0.211, 0.218, 13.319, 2.527, -1.399]],
  [90, 9.619, [0.24, 0.142, 15.106, 2.776, -2.515], [0.07, 0.042, 15.157, 2.638, -2.381]],
  [105, 473.061, [0.554, 0.153, 14.029, 2.692, 0.697], [0.161, 0.057, 12.814, 2.219, 0.874]],
]
let start = 0
for (const shot of shots) {
  shot.offset = start
  start += shot[0]
}
if (start !== 60 * fps) throw new Error('Incorrect timeline')
if (process.env.LIST_CUTS) {
  console.log(JSON.stringify([...shots.map((s) => s.offset), start]))
  process.exit(0)
}
const fixture = `
import {T} from './shape.js'
import {createScene} from './scene.js'
import {moment,LEG,SPEED} from './routes.js'
import {encounterAt,intervals} from './encounters/schedule.js'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const {scene,camera,pose,landscape}=createScene(renderer)
camera.aspect=16/9
camera.updateProjectionMatrix()
renderer.setSize(${process.env.SAMPLE ? 640 : 1280},${process.env.SAMPLE ? 360 : 720})
window.film=([id,at,key])=>{
 const d=id===24 ? 23*LEG+at*SPEED : id*LEG+(intervals[0]+at)*SPEED
 const s={...moment(d),d}
 s.encounter=encounterAt(s)
 const t=d/SPEED
 const [az,el,r,h,x]=key
 camera.position.set(x+r*Math.sin(az)*Math.cos(el),h+r*Math.sin(el),r*Math.cos(az)*Math.cos(el))
 camera.lookAt(x,h,0)
 const chirp=id===0?Math.sin(Math.PI*Math.max(0,Math.min(1,(at-13.688)/.636))):0
 pose(s,t,-d*.625-.9,0,chirp)
 landscape(s,t,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.974).split(',')[1]
}
`
const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src', contents: fixture },
  bundle: true,
  write: false,
})
const target = process.env.FILM_DIR || (process.env.SAMPLE ? 'checks/story-samples' : 'checks/story-film')
mkdirSync(target, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const page = await b.newPage({ offline: true })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const [id, shot] of shots.entries()) {
    const [n, sec, first, last] = shot
    const indices = process.env.SAMPLE
      ? [0, Math.floor(n / 2), n - 1]
      : Array.from({ length: n }, (_, i) => i)
    for (const i of indices) {
      const frame = shot.offset + i
      if (frame < +(process.env.FRAME_START || 0) || frame >= +(process.env.FRAME_END || start)) continue
      const path = target + '/' + String(frame).padStart(5, '0') + '.jpg'
      if (existsSync(path)) continue
      const u = i / (n - 1)
      const k = id === 0 ? 1 - (1 - u) ** 2.593 : 0.636 * u + 0.364 * u * u * (3 - 2 * u)
      const cam = first.map((a, j) => a + (last[j] - a) * k)
      const data = await page.evaluate((args) => window.film(args), [id, sec + i / fps, cam])
      if (!data || data.length < 8000 || errors.length)
        throw new Error(errors.join(',') || 'Missing film frame ' + frame)
      writeFileSync(path + '.tmp', Buffer.from(data, 'base64'))
      renameSync(path + '.tmp', path)
      if (!i || frame % 30 === 0 || i === n - 1)
        console.log(new Date().toISOString(), 'shot', id + 1, frame + 1, start)
    }
  }
} finally {
  await b.close()
}
