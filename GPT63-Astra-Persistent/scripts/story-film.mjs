// One minute of in-engine photography. 30 fps, 25 shots. Resumable at any frame.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import { shots, frames as start, fps } from '../src/encounters/timeline.js'
if (start !== 60 * fps) throw Error('Unexpected duration')
if (process.env.LIST_CUTS) {
  console.log(JSON.stringify([...shots.map((s) => s.offset), start]))
  process.exit(0)
}
const fixture = `
import {T} from './shape.js'
import {createScene} from './scene.js'
import {shoot} from './encounters/timeline.js'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const stage={...createScene(renderer),renderer}
const camera=stage.camera
camera.aspect=16/9
camera.updateProjectionMatrix()
renderer.setSize(${process.env.SAMPLE ? 640 : 1280},${process.env.SAMPLE ? 360 : 720})
window.film=frame=>{
 shoot(stage,frame)
 return renderer.domElement.toDataURL(${process.env.POSTCARD ? "'image/webp',.905" : "'image/jpeg',.974"}).split(',')[1]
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
  if (process.env.POSTCARD) {
    const data = await page.evaluate(() => window.film(1756))
    if (errors.length || !data || data.length < 8000) throw Error('Missing letter still')
    writeFileSync('src/encounters/letter.webp', Buffer.from(data, 'base64'))
  } else
    for (const [id, shot] of shots.entries()) {
      const [n] = shot
      const indices = process.env.SAMPLE
        ? [0, Math.floor(n / 2), n - 1]
        : Array.from({ length: n }, (_, i) => i)
      for (const i of indices) {
        const frame = shot.offset + i
        if (frame < +(process.env.FRAME_START || 0) || frame >= +(process.env.FRAME_END || start)) continue
        const path = target + '/' + String(frame).padStart(5, '0') + '.jpg'
        if (existsSync(path)) continue
        const data = await page.evaluate((f) => window.film(f), frame)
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
