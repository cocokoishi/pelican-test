// Traverse all 24 stations in Chromium. Rendering is exercised separately by
// check-flight.mjs. This checks navigation, automatic hand-offs and the log.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
mkdirSync('checks/flight', { recursive: true })
const html = readFileSync('index.html', 'utf8')
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
 import {flightDeck} from './flight/controller.js'
 import {journey} from './journey.js'
 import {ui} from './ui.js'
 import {T} from './shape.js'
 const trip=journey(),sound={tick(){},gate(){}}
 const hud=ui(trip,{paused:false},sound)
 window.trip=trip
 window.deck=flightDeck({camera:new T.PerspectiveCamera(30,16/9,.1,220),renderer:{render(){}},scene:{},sound,trip,hud,options:{light:0},pose(){},landscape(){}})
`,
  },
  bundle: true,
  write: false,
})
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN || '/usr/bin/chromium' })
try {
  const p = await b.newPage({ viewport: { width: 1248, height: 795 }, offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e))
  await p.setContent(html.slice(0, html.indexOf('<script>')) + '</body></html>')
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const select = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
  await select('#dispatch')
  await p.evaluate(() => Promise.all([...document.images].map((img) => img.decode())))
  await p.screenshot({ path: 'checks/flight/desk.png' })
  await select('[data-fly=grand]')
  const log = await p.evaluate(() => {
    const list = []
    for (let i = 0; i < 24; i++) {
      window.deck.draw(0, true)
      list.push(document.querySelector('#airName').textContent)
      window.deck.draw(110, true)
    }
    return {
      list,
      d: window.trip.progress,
      summary: document.querySelector('h2').textContent,
      scores: window.trip.records,
    }
  })
  assert.equal(log.d, 0)
  assert.equal(new Set(log.list).size, 24)
  assert.ok(log.scores.every((v) => !v))
  assert.equal(log.summary, '环岛观光完成')
  await select('[data-fly=menu]')
  await p.evaluate(() =>
    window.trip.records.forEach((_, i) => window.trip.logFlight(i, [900, 1900, 2400][i % 3])),
  )
  await select('[data-fly=log]')
  assert.equal(await p.locator('[data-fly=select]').count(), 24)
  await select('[data-fly=export]')
  await p.waitForSelector('[download="Pelican-飞行日志.jpg"]')
  const url = await p.getAttribute('#content a[download]', 'href')
  assert.ok(url.startsWith('data:image/jpeg;base64,'))
  writeFileSync('checks/flight/flight-log.jpg', Buffer.from(url.split(',')[1], 'base64'))
  await select('[data-fly=log]')
  await select('[data-to="19"]')
  assert.equal(await p.innerText('.airIntro b'), '冰川港口')
  assert.deepEqual(errors, [])
  console.log('All 24 stations visited, progress preserved, records and airborne poster checked.')
} finally {
  await b.close()
}
