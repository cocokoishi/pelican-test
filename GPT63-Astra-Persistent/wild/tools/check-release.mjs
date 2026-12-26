// Open the exact distribution file with network access disabled. A test
// clock holds the next animation callback only after the normal title-free
// launch. There are no verification hooks inside the distributed game.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { statSync } from 'node:fs'
const file = resolve(process.env.HTML || 'index.html')
const width = Number(process.env.WIDTH || 1440)
const height = Number(process.env.HEIGHT || 900)
const hold = process.env.LIVE !== '1'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--disable-background-timer-throttling'],
})
const stamp = (...args) => console.log(new Date().toISOString(), ...args)
const issues = []
try {
  stamp('Checking', statSync(file).size, 'bytes at', width, height)
  const page = await browser.newPage({ offline: true, viewport: { width, height } })
  page.setDefaultTimeout(65 * 60 * 1000)
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push(msg.text().slice(-1300))
    if (['log', 'error'].includes(msg.type())) stamp(msg.text().slice(-1600))
  })
  page.on('pageerror', (err) => {
    issues.push(err.message.slice(0, 740))
    stamp(issues.at(-1))
  })
  page.on('request', (r) => {
    if (!/^(data:|blob:|file:)/.test(r.url())) issues.push('External request')
  })
  await page.addInitScript((pause) => {
    const frame = window.requestAnimationFrame.bind(window)
    const waiting = []
    let clock = 1000
    if (pause) {
      window.requestAnimationFrame = (fn) => {
        if (document.body?.dataset.mode === 'run') {
          waiting.push(fn)
          return -waiting.length
        }
        return frame(fn)
      }
    }
    window.testFrame = () =>
      new Promise((ok) =>
        frame(() => {
          clock += 100
          for (const f of waiting.splice(0)) f(clock)
          ok(document.querySelector('#clock').textContent)
        }),
      )
    document.addEventListener('DOMContentLoaded', () => {
      const preparing = document.querySelector('#preparing')
      new MutationObserver(() => console.log(preparing.textContent)).observe(preparing, {
        subtree: true,
        childList: true,
      })
    })
  }, hold)
  await page.goto(pathToFileURL(file).href, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(
    () => document.body.dataset.mode === 'run' || !document.querySelector('#failure').hidden,
    null,
    { polling: 250 },
  )
  const result = await page.evaluate(() => {
    const text = (id) => document.getElementById(id).textContent
    const canvas = document.querySelector('canvas')
    const gl = canvas.getContext('webgl2')
    return {
      error: text('error'),
      mode: document.body.dataset.mode,
      name: document.title,
      venue: text('venue'),
      velocity: text('speed'),
      cue: text('hint'),
      clock: text('clock'),
      count: document.querySelectorAll('canvas').length,
      width: canvas.width,
      height: canvas.height,
      gl: gl?.getError(),
      version: gl?.getParameter(gl.VERSION),
      loading: !document.getElementById('load').hidden,
      prompt: document.getElementById('hud').hidden,
      fonts: Array.from(document.fonts).map((f) => f.status),
    }
  })
  stamp('First active frame', result)
  assert.deepEqual(issues, [])
  assert.equal(result.error, '')
  assert.equal(result.mode, 'run')
  assert.equal(result.count, 1)
  assert.equal(result.gl, 0)
  assert.equal(result.width, width)
  assert.equal(result.height, height)
  assert.ok(Number(result.velocity) >= 75)
  assert.ok(result.cue.includes('冲刺'))
  assert.ok(!result.loading && !result.prompt)
  if (process.env.PICTURE)
    await page.screenshot({
      path: resolve(process.env.PICTURE),
      type: 'jpeg',
      quality: 96,
      animations: 'disabled',
      timeout: 180000,
    })
  if (hold && process.env.STEP === '1') {
    await page.keyboard.down('KeyW')
    await page.evaluate(() => window.testFrame())
    await page.evaluate(() => window.testFrame())
    const state = await page.evaluate(() => [
      document.getElementById('clock').textContent,
      document.body.hasAttribute('data-boost'),
      document.getElementById('speed').textContent,
    ])
    stamp('After holding W', state)
    assert.equal(state[0], '0:00.1')
    assert.equal(state[1], true)
    await page.keyboard.up('KeyW')
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#stop').isVisible(), true)
  await page.keyboard.press('Escape')
  const resumed = await page.evaluate(() => ({
    mode: document.body.dataset.mode,
    panel: !document.getElementById('stop').hidden,
    timer: document.getElementById('clock').textContent,
    speed: document.getElementById('speed').getBoundingClientRect().width,
    dashboard: document.getElementById('hud').getBoundingClientRect().height,
  }))
  stamp('After resuming', resumed)
  assert.equal(resumed.mode, 'run')
  assert.equal(resumed.panel, false)
  assert.equal(resumed.dashboard, height)
  assert.ok(resumed.speed > 0)
  assert.equal(await page.locator('#hud').isVisible(), true)
  assert.equal(await page.locator('#speed').isVisible(), true)
  assert.deepEqual(issues, [])
  stamp('Offline distribution OK')
} finally {
  await browser.close()
}
