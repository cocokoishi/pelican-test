// Inspect fixed instants directly from WebGL, including physical shading,
// shadow maps, the floating-point lens buffer and the final colour transform.
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { deepStrictEqual, ok } from 'node:assert'
import { existsSync, mkdirSync, writeFileSync, renameSync } from 'node:fs'
import { assetTable } from './assets.mjs'
const target = process.env.OUT_DIR || 'checks/study'
const inputs = JSON.parse(process.env.SHOTS || '[{"name":"studio"}]')
mkdirSync(target, { recursive: true })
const shots = inputs.filter((s) => !(process.env.RESUME && existsSync(target + '/' + s.name + '.jpg')))
if (!shots.length) process.exit(0)
const log = (...v) => console.log(new Date().toISOString(), ...v)
const js = await build({
  entryPoints: ['wild/tools/stage.js'],
  bundle: true,
  write: false,
  minify: false,
  loader: { '.mp3': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl' },
})
const textures = assetTable()
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--disable-background-timer-throttling'],
})
try {
  const p = await b.newPage({ offline: true })
  p.setDefaultTimeout(2400000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (ev) => {
    if (ev.type() === 'error') {
      errors.push(ev.text())
      console.error(ev.text().slice(-4800))
    } else if (ev.type() === 'log' || ev.text().includes('GL_INVALID')) log(ev.text().slice(0, 470))
  })
  await p.addScriptTag({ content: js.outputFiles[0].text })
  log('Scene builder loaded')
  for (const shot of shots) {
    log('Exposing', shot.name)
    const keys = await p.evaluate((s) => window.studyAssets(s), shot)
    const requested = {}
    for (const key of keys) {
      ok(textures[key], key)
      requested[key] = textures[key]
    }
    const response = await p.evaluate(([s, images]) => window.study(s, images), [shot, requested])
    const { encoded, ...info } = response
    log(shot.name, info)
    deepStrictEqual(errors, [])
    ok(encoded.length > 5400)
    const file = target + '/' + shot.name + '.jpg'
    writeFileSync(file + '.tmp', Buffer.from(encoded, 'base64'))
    renameSync(file + '.tmp', file)
  }
} finally {
  await b.close()
}
