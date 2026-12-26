// Render reproducible instants from the actual courier and world code.
// No render loop, developer switches or external servers are required.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, writeFileSync, rmSync, mkdirSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { deepStrictEqual, ok } from 'node:assert/strict'
import { assetTable } from './assets.mjs'
const out = process.env.OUT_DIR || 'checks/field'
const files = JSON.parse(process.env.SHOTS || '[{"name":"start","opening":true,"width":1280,"height":800}]')
const shots = files.filter((x) => !existsSync(join(out, x.name + '.jpg')))
if (!shots.length) process.exit(0)
mkdirSync(out, { recursive: true })
const html = join(tmpdir(), 'tide-field-' + process.pid + '.html')
const js = await build({
  entryPoints: ['wild/tools/field-stage.js'],
  write: false,
  bundle: true,
  minify: true,
  target: 'es2022',
})
const script = js.outputFiles[0].text.replaceAll('</script', '<\\/script')
const media = assetTable('wild/assets', (name) => !name.startsWith('type/'))
writeFileSync(
  html,
  '<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><canvas></canvas><script type="application/json" id="media">' +
    JSON.stringify(media) +
    '</script><script>' +
    script +
    '</script>',
)
const stamp = (...a) => console.log(new Date().toISOString(), ...a)
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--disable-background-timer-throttling'],
})
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: shots[0].width, height: shots[0].height },
  })
  page.setDefaultTimeout(2700000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 4200))
    } else if (m.type() === 'log') stamp(m.text())
  })
  await page.goto(pathToFileURL(html).href)
  rmSync(html)
  for (const shot of shots) {
    stamp('Studying', shot.name)
    const frame = await page.evaluate((o) => window.proof(o), shot)
    const { result, ...info } = frame
    stamp(shot.name, info)
    ok(result.length > 8072)
    deepStrictEqual(errors, [])
    const file = join(out, shot.name + '.jpg')
    writeFileSync(file + '.tmp', Buffer.from(result, 'base64'))
    renameSync(file + '.tmp', file)
  }
} finally {
  rmSync(html, { force: true })
  await browser.close()
}
