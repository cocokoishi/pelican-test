// Use the live player's timeline with an exact 30 Hz clock for export.
// Existing frames are retained. Each write is atomic, including key frames.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
import { fps } from '../src/encounters/timeline.js'
import { screening } from '../src/encounters/reels.js'

export async function renderReel(film) {
  const air = film === 'air'
  const sample = !!process.env.SAMPLE
  const folder =
    process.env.FILM_DIR ||
    (sample ? 'checks/' + film + '-samples' : air ? 'checks/air-film' : 'checks/frames')
  mkdirSync(folder, { recursive: true })
  const { duration, chapters } = screening(film)
  const cuts = [...chapters.map((c) => Math.round(c.at * fps)), duration * fps]
  const begin = Math.max(0, Number(process.env.FRAME_START || 0))
  const end = Math.min(duration * fps, Number(process.env.FRAME_END || duration * fps))
  const order = []
  for (let i = 0; i < chapters.length; i++) {
    const a = cuts[i],
      n = cuts[i + 1] - a
    const offsets = sample
      ? (air ? [0, 0.25, 0.5, 0.75] : [0, 0.5]).map((v) => Math.floor(n * v)).concat(n - 1)
      : Array.from({ length: n }, (_, j) => j)
    for (const f of offsets) {
      const index = a + f
      if (index < begin || index >= end) continue
      const file = folder + '/' + String(index).padStart(5, '0') + '.jpg'
      if (!existsSync(file)) order.push({ index, file, chapter: chapters[i], last: f === n - 1 })
    }
  }
  if (!order.length) return
  const fixture = `
    import { T } from './shape.js'
    import { createScene } from './scene.js'
    import { projection } from './encounters/reels.js'
    const renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
    const stage = {...createScene(renderer),renderer}
    renderer.setSize(1280,720)
    stage.camera.aspect=16/9
    stage.camera.updateProjectionMatrix()
    const draw = projection(stage)
    window.capture = index=>{
      draw(${JSON.stringify(film)},index/${fps})
      return renderer.domElement.toDataURL('image/jpeg',${air ? 0.973 : 0.975}).split(',')[1]
    }
  `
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
    const p = await browser.newPage({ offline: true })
    p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.addScriptTag({ content: bundle.outputFiles[0].text })
    for (const { index, file, chapter, last } of order) {
      const data = await p.evaluate((n) => window.capture(n), index)
      if (!data || data.length < 8000 || errors.length)
        throw Error(errors.join(', ') || 'No image for frame ' + index)
      writeFileSync(file + '.tmp', Buffer.from(data, 'base64'))
      renameSync(file + '.tmp', file)
      if (index % fps === 0 || last || sample || index + 1 === end)
        console.log(new Date().toISOString(), chapter.label, index + 1, duration * fps)
    }
  } finally {
    await browser.close()
  }
}
