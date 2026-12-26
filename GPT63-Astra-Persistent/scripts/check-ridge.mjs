import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync, statSync } from 'node:fs'
import { layout, hz } from '../src/ridge/road.js'
const path = 'checks/trail/'
mkdirSync(path, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1080, height: 675 }, offline: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 420000)
  const errors = []
  p.on('request', (r) => {
    if (/^http/.test(r.url())) errors.push(r.url())
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(-1200))
    }
  })
  await p.addInitScript(() => {
    window.requestAnimationFrame = (cb) => {
      window.step = cb
    }
    window.clock = 0
    window.skipRaster = true
    localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 398, stamps: [0] }))
    for (const name of [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
      'clear',
    ]) {
      const draw = WebGL2RenderingContext.prototype[name]
      WebGL2RenderingContext.prototype[name] = function (...args) {
        if (!window.skipRaster) return draw.apply(this, args)
      }
    }
  })
  await p.goto(new URL('../index.html', import.meta.url).href)
  const key = (k) => p.keyboard.press(k)
  const click = (s) => p.evaluate((s) => document.querySelector(s).click(), s)
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')))
  const tick = (dt = 0, draw = false) =>
    p.evaluate(
      ([seconds, raster]) => {
        const frames = Math.max(1, Math.ceil(seconds * 4))
        for (let i = 0; i < frames; i++) {
          window.skipRaster = !raster || i < frames - 1
          if (!window.skipRaster) document.dispatchEvent(new Event('pointermove'))
          window.step((window.clock += (1000 * seconds) / frames))
        }
        window.skipRaster = false
      },
      [dt, draw],
    )
  const shot = async (name) => {
    const file = path + name + '.jpg'
    await p.screenshot({ path: file, quality: 94 })
    assert.ok(statSync(file).size > 18000, 'empty screenshot ' + name)
    console.log(name)
  }
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height })
    await p.waitForFunction((w) => document.querySelector('canvas').width === w, width, { polling: 80 })
  }
  await key('r')
  assert.equal(await p.innerText('h2'), '山海越野')
  assert.equal(await p.locator('[data-trail=pick]').count(), 3)
  await shot('menu')
  await click('[data-trail=start]')
  await tick()
  assert.ok(await p.isVisible('#ridge'))
  const c = layout(0),
    first = c.beats[0]
  await tick(first.start / hz - 0.53, true)
  await shot('pad')
  assert.equal(await p.innerText('#trailCommand'), '短按起跳')
  await tick(0.531)
  await p.keyboard.down('Space')
  await tick(0.091)
  await p.keyboard.up('Space')
  await tick(0.105, true)
  await shot('jump')
  await tick(0.557, true)
  assert.equal(await p.innerText('#trailPoints'), '100 分')
  await shot('caught')
  await key('p')
  assert.equal(await p.innerText('h2'), '越野快照')
  assert.equal(await p.locator('#content a[download]').count(), 2)
  await key('Escape')
  await key('Escape')
  assert.equal(await p.innerText('h2'), '越野暂停')
  const time = await p.innerText('#trailTime')
  await tick(1)
  assert.equal(await p.innerText('#trailTime'), time)
  await click('[data-trail=resume]')
  await key('c')
  await tick(2.35, true)
  await shot('shoulder')
  await tick(c.duration)
  assert.equal(await p.innerText('h2'), '越野完成')
  const firstScore = await save()
  assert.equal(firstScore.distance, 398)
  assert.ok(firstScore.ridges[0] >= 100)
  assert.deepEqual(firstScore.stamps, [0])
  assert.equal(await p.locator('.gateReport span').count(), 24)
  await shot('score')
  await click('[data-trail=menu]')
  await click('[data-trail=scores]')
  assert.equal(await p.locator('[data-trail=pick]').count(), 24)
  await click('[data-trail=pick][data-number="20"]')
  await resize(390, 844)
  await shot('phone-menu')
  await click('[data-trail=start]')
  const other = layout(20)
  assert.equal(other.beats[0].kind, 'W')
  await tick()
  await tick(other.beats[0].start / hz + 0.001)
  await p.mouse.move(332, 777)
  await p.mouse.down()
  await tick(0.608, true)
  await shot('soar')
  await tick(0.61)
  await p.mouse.up()
  assert.equal(await p.innerText('#trailPoints'), '100 分')
  await key('Escape')
  await click('[data-trail=menu]')
  await click('[data-trail=watch]')
  await tick()
  assert.equal(await p.isVisible('#trailJump'), false)
  await tick(100)
  assert.equal(await p.innerText('h2'), '示范结束')
  assert.equal((await save()).ridges[20], 0)
  await click('[data-trail=exit]')
  await tick(0.1, true)
  assert.ok(!(await p.isVisible('#ridge')))
  assert.match(await p.innerText('#route'), /晴湾灯塔/)
  await shot('return')
  await key('j')
  await click('[data-action=ridge]')
  assert.equal(await p.innerText('h2'), '山海越野')
  assert.deepEqual(errors, [])
  console.log(
    'Keyboard, short press, mobile hold, landing, demo, camera, scores and return verified offline',
  )
} finally {
  await b.close()
}
