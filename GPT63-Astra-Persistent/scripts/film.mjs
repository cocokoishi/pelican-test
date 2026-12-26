// Render a deterministic, HUD-free filmstrip from the production scene.
// FRAME_START, FRAME_END and FILM_DIR allow resuming an interrupted render.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
const folder = process.env.FILM_DIR || 'checks/frames'
mkdirSync(folder, { recursive: true })
const fps = 30
// duration, route, initial route time, camera at start and finish [azimuth, elevation, distance, target y, target x]
const cuts = [
  [5, 0, 0, [0.34, 0.087, 12.66, 2.31, 0], [0.634, 0.051, 11.48, 2.34, 0.18]],
  [2, 0, 5, [-0.108, 0.042, 6.75, 1.225, -0.32], [0.17, 0.081, 6.15, 1.34, 0.2]],
  [4, 0, 64, [0.371, 0.06, 13.2, 2.405, -0.517], [0.272, 0.139, 11.79, 2.38, -0.78]],
  [3, 4, 0, [-0.548, 0.29, 13.235, 2.141, 0], [-0.156, 0.106, 12.55, 2.236, 0.26]],
  [3, 7, 0, [0.305, 0.145, 13.48, 2.27, 0], [0.465, 0.091, 12.48, 2.12, 0.21]],
  [4, 11, 0, [0.213, 0.126, 12.58, 2.238, 0.13], [0.543, 0.107, 11.998, 2.251, 0]],
  [3, 12, 10, [0.518, 0.11, 8.18, 3.131, 0.337], [0.211, 0.05, 7.178, 3.34, 0.268]],
  [3, 15, 0, [0.12, 0.349, 14.22, 2.13, 0.34], [0.396, 0.084, 12.28, 2.243, 0.176]],
  [4, 20, 0, [0.527, 0.064, 12.24, 2.372, 0.151], [0.222, 0.043, 13.455, 2.56, 0.1]],
  [3, 22, 0, [-0.874, 0.142, 12.26, 2.243, 0], [-0.381, 0.029, 11.29, 2.245, 0.14]],
  [5, 23, 475, [0.774, 0.108, 12.523, 2.124, 0], [0.293, 0.078, 13.776, 2.32, 0.02]],
]
const total = cuts.reduce((n, c) => n + c[0] * fps, 0)
const start = +(process.env.FRAME_START || 0),
  end = Math.min(total, +(process.env.FRAME_END || total))
const fixture = `
import {T} from './shape.js'
import {createScene} from './scene.js'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const {scene,camera,pose:animate,landscape}=createScene(renderer)

camera.aspect=16/9;camera.updateProjectionMatrix()
renderer.setSize(1280,720)
window.capture=(leg,local,pose)=>{
 const d=(leg*480+local)*6,t=d/6,a=-d*.625-.9
 const state={...moment(d),d}
 const [y,p,dist,h,x]=pose
 camera.position.set(x+Math.sin(y)*Math.cos(p)*dist,h+Math.sin(p)*dist,Math.cos(y)*Math.cos(p)*dist)
 camera.lookAt(x,h,0)
 animate(state,t,a,0,leg===0&&local>65&&local<65.65?Math.sin((local-65)*Math.PI/.65):0)
 landscape(state,t,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.975).split(',')[1]
}
import {moment} from './routes.js'`
const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src', contents: fixture },
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const keys = []
  let off = 0
  for (const [duration] of cuts) {
    keys.push(off, off + Math.floor((duration * fps) / 2), off + duration * fps - 1)
    off += duration * fps
  }
  const order = [...keys, ...Array.from({ length: total }, (_, n) => n)]
  for (const n of order) {
    if (n < start || n >= end) continue
    const out = folder + '/' + String(n).padStart(5, '0') + '.jpg'
    if (existsSync(out)) continue
    let i = 0,
      f = n
    while (f >= cuts[i][0] * fps) f -= cuts[i++][0] * fps
    const [duration, route, begin, a, b] = cuts[i]
    const k = f / (fps * duration - 1)
    const v = k * k * (3 - 2 * k)
    const pose = a.map((x, j) => x + (b[j] - x) * v)
    const frame = await page.evaluate((args) => window.capture(...args), [route, begin + f / fps, pose])
    if (!frame || frame.length < 8000) throw new Error('Invalid frame ' + n)
    writeFileSync(out, Buffer.from(frame, 'base64'))
    if (n < 5 || n % 20 === 0 || n === end - 1) console.log(new Date().toISOString(), n + 1, '/', total)
  }
} finally {
  await browser.close()
}
