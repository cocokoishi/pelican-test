import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'

mkdirSync('checks/flight', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 750 }, offline: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 180000)
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text())
      errors.push(m.text())
    }
  })
  await p.addInitScript(() => {
    window.requestAnimationFrame = (cb) => {
      window.step = cb
    }
    // Exercise normal simulation frames. Skip GPU work on unobserved intermediate frames in CI.
    const proto = WebGL2RenderingContext.prototype
    for (const method of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
      'clear',
    ]) {
      const draw = proto[method]
      proto[method] = function (...args) {
        if (!window.skipRaster) return draw.apply(this, args)
      }
    }
    window.clock = 0
    if (!localStorage.getItem('pelican-coast-v1'))
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 158 }))
  })
  await p.goto(new URL('../index.html', import.meta.url).href)
  const shot = async (n) => {
    await p.screenshot({ path: 'checks/flight/' + n + '.png' })
    console.log(n)
  }
  const tick = (dt = 0, draw = true) =>
    p.evaluate(
      ([dt, draw]) => {
        const n = Math.max(1, Math.ceil(dt * 4))
        for (let i = 0; i < n; i++) {
          window.skipRaster = !draw || i < n - 1
          window.step((window.clock += (dt * 1000) / n))
        }
        window.skipRaster = false
      },
      [dt, draw],
    )
  const key = (k) => p.keyboard.press(k)
  const click = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
  await shot('cover')
  await click('#dispatch')
  assert.equal(await p.innerText('h2'), '飞邮挑战')
  await shot('menu')
  await click('[data-fly=start]')
  await tick()
  assert.ok(await p.isVisible('#air'))
  await tick(3.5)
  await shot('launch')
  await tick(4.2)
  await shot('air')
  await tick(1.9)
  await shot('precise')
  assert.equal(await p.innerText('#points'), '100 分')
  await p.keyboard.down('ArrowRight')
  await tick(0.87)
  await p.keyboard.up('ArrowRight')
  await shot('lean')
  await key('Space')
  assert.equal(await p.innerText('h2'), '飞行暂停')
  const before = await p.innerText('#airTime')
  await tick(1, false)
  assert.equal(await p.innerText('#airTime'), before)
  await click('[data-fly=resume]')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.mouse.move(200, 495)
  await p.mouse.down()
  await p.mouse.move(146, 437)
  await tick(0.45)
  await shot('mobile')
  await p.mouse.up()
  await tick(94)
  await shot('result')
  assert.equal(await p.innerText('h2'), '飞行完成')
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')))
  assert.ok((await saved()).flights[0] >= 100)
  assert.equal((await saved()).distance, 158)
  const record = await saved()
  assert.ok(record.reels[0])
  await click('[data-fly=replay]')
  await tick(0, false)
  assert.ok(await p.isVisible('#airTimeline'))
  assert.equal(await p.isVisible('#stick'), false)
  const seek = async (t) =>
    p.evaluate((t) => {
      const el = document.querySelector('#airScrub')
      el.value = t
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, t)
  await seek(56.5)
  await tick(0, false)
  assert.match(await p.innerText('#airTime'), /回放 · 0:56/)
  await seek(9.65)
  await tick(0, false)
  assert.equal(await p.innerText('#points'), '100 分')
  assert.equal(await p.locator('#gateMarks i[class]:not([class=""])').count(), 1)
  await tick(1.1, false)
  await key('c')
  await tick()
  const heldTime = await p.innerText('#airTime')
  assert.match(heldTime, /回放 · 0:09/)
  await shot('replay')
  await key('p')
  assert.equal(await p.innerText('h2'), '飞行快照')
  await key('Escape')
  await click('#airRate')
  assert.equal(await p.innerText('#airRate'), '0.5×')
  await click('#airHold')
  await tick(4, false)
  assert.match(await p.innerText('#airTime'), /回放 · 0:11/)
  await click('#airRate')
  await tick(45, false)
  assert.equal(await p.innerText('h2'), '回放结束')
  assert.match(await p.innerText('.airIntro b'), new RegExp('^' + record.flights[0] + ' 分'))
  assert.deepEqual(await saved(), record)
  // A second tab publishes a higher score without a tape between the
  // appearance of the replay button and the user pressing that button.
  await p.evaluate(() => {
    const name = 'pelican-coast-v1'
    const state = JSON.parse(localStorage.getItem(name))
    state.flights[0] = 2400
    state.reels[0] = null
    localStorage.setItem(name, JSON.stringify(state))
  })
  await click('[data-fly=replay]')
  await tick(0, false)
  await seek(50)
  await tick(0, false)
  assert.match(await p.innerText('#airTime'), /回放 · 0:50/)
  await key('Space')
  await click('[data-fly=again]')
  await tick(102, false)
  assert.equal(await p.innerText('h2'), '回放结束')
  assert.match(await p.innerText('.airIntro b'), new RegExp('^' + record.flights[0] + ' 分'))
  assert.equal((await saved()).flights[0], 2400)
  assert.equal((await saved()).reels[0], null)
  assert.equal(await p.locator('[data-fly=replay]').count(), 0)
  await click('[data-fly=menu]')
  await shot('mobile-menu')
  await click('[data-fly=region][data-to="7"]')
  await click('[data-fly=region][data-to="6"]')
  await click('[data-fly=select][data-to="20"]')
  await p.setViewportSize({ width: 1200, height: 750 })
  await click('[data-fly=tour]')
  await tick(0, false)
  await key('c')
  await tick(7.55)
  await shot('aurora')
  assert.match(await p.innerText('#airName'), /极光小屋/)
  await key('p')
  assert.equal(await p.innerText('h2'), '飞行快照')
  await key('Escape')
  await tick(100)
  assert.equal(await p.innerText('h2'), '观光结束')
  assert.equal((await saved()).flights[20], 0)
  await click('[data-fly=return]')
  await tick()
  assert.equal(await p.isVisible('#air'), false)
  await shot('returned')
  assert.equal((await saved()).distance, 158)
  assert.deepEqual(errors, [])
  console.log('Flight checks passed')
} finally {
  await browser.close()
}
