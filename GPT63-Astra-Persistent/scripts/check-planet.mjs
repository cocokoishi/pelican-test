import { chromium } from 'playwright-core'
import { mkdirSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('checks/globe', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1140, height: 754 }, offline: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  p.on('request', (r) => {
    if (/^http/.test(r.url())) errors.push('Unexpected web request')
  })
  await p.addInitScript(() => {
    window.requestAnimationFrame = (fn) => {
      window.step = fn
    }
    window.clock = 0
    window.skip = true
    const proto = WebGL2RenderingContext.prototype
    for (const key of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
      'clear',
    ]) {
      const fn = proto[key]
      proto[key] = function (...args) {
        if (!window.skip) return fn.apply(this, args)
      }
    }
    localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 158, stamps: [0], gold: [0] }))
  })
  await p.goto(new URL('../index.html', import.meta.url).href)
  const key = (k) => p.keyboard.press(k)
  const click = (s) => p.evaluate((s) => document.querySelector(s).click(), s)
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')))
  const advance = async (seconds = 0, draw = false) =>
    p.evaluate(
      ([s, d]) => {
        const n = Math.max(1, Math.ceil(s * 4))
        for (let i = 0; i < n; i++) {
          window.skip = !d || i < n - 1
          // A paused screen may settle on a skipped frame. Request a redraw
          // for the photographed frame, exactly like a pointer entering it.
          if (!window.skip) document.dispatchEvent(new Event('pointermove'))
          window.step((window.clock += (s * 1000) / n))
        }
        window.skip = false
      },
      [seconds, draw],
    )
  const shot = async (name) => {
    await p.screenshot({ path: 'checks/globe/' + name + '.jpg', quality: 95 })
    assert.ok(statSync('checks/globe/' + name + '.jpg').size > 42000, 'Empty frame ' + name)
    console.log(name)
  }
  const noOverlap = async (selectors) => {
    const rects = await p.evaluate(
      (qs) => qs.map((q) => document.querySelector(q).getBoundingClientRect().toJSON()),
      selectors,
    )
    rects.sort((a, b) => a.left - b.left)
    for (let i = 1; i < rects.length; i++)
      assert.ok(rects[i - 1].right <= rects[i].left + 1, selectors.join(',') + ' should not overlap')
  }
  const bounds = async () => {
    const q = await p.evaluate(() =>
      [...document.querySelectorAll('.orbitPin:not([hidden])')].map((m) =>
        m.getBoundingClientRect().toJSON(),
      ),
    )
    assert.ok(q.length === 8 || q.length === 24)
    assert.ok(await p.isVisible('.orbitPin.here'))
    for (let i = 0; i < q.length; i++)
      for (let j = 0; j < i; j++) {
        const d = Math.hypot(q[i].x - q[j].x, q[i].y - q[j].y)
        assert.ok(d > q[i].width - 1, 'Overlapping stop labels ' + i + ' and ' + j + ' at ' + d)
      }
  }
  const selected = () => p.innerText('#orbitPlace')
  await noOverlap(['#logo', '#globe', '#dispatch', '#theater', '#sound', '#light', '#full'])
  await key('o')
  assert.ok(await p.isVisible('#planetary'))
  await advance(0, true)
  await shot('coast')
  assert.equal(await selected(), '晴湾灯塔')
  await advance(3)
  assert.equal(await selected(), '白帆海峡')
  await key('c')
  await advance(1.25, true)
  await shot('map')
  await bounds()
  await click('.orbitPin[data-stop="20"]')
  await advance(2)
  assert.equal(await selected(), '极光小屋')
  await key('ArrowRight')
  await advance(2)
  assert.equal(await selected(), '月牙海湾')
  await key('p')
  assert.equal(await p.innerText('h2'), '星球快照')
  assert.equal(await p.locator('#content a[download]').count(), 2)
  assert.ok(await p.isVisible('#content .printLarge'))
  await key('Escape')
  await key('h')
  assert.equal(await p.isVisible('#orbitTop'), false)
  await key('h')
  await key('s')
  assert.equal(await p.innerText('#planetSpeed'), '2×')
  await p.setViewportSize({ width: 390, height: 844 })
  // Viewport changes deliver a queued resize event. It resets the drawing
  // buffer, so the exposure must occur after the renderer has resized.
  await p.waitForFunction(() => document.querySelector('canvas').width === 390, null, { polling: 100 })
  await advance(2)
  await advance(0, true)
  await shot('mobile-map')
  await bounds()
  await noOverlap(['#planetExit', '#orbitTools'])
  await noOverlap(['#orbitLocation', '#planetVisit'])
  await p.mouse.move(245, 294)
  await p.mouse.down()
  await p.mouse.move(135, 316, { steps: 5 })
  await p.mouse.up()
  await advance(3)
  assert.notEqual(await selected(), '月牙海湾')
  await click('#planetView')
  await advance(1.5, true)
  await shot('mobile-close')
  await key('Escape')
  assert.ok(!(await p.isVisible('#planetary')))
  assert.equal((await save()).distance, 158)
  await key('j')
  await click('[data-action=planet]')
  await click('#planetExit')
  assert.ok(await p.isVisible('dialog[open] [data-action=planet]'))
  await click('[data-action=planet]')
  await p.evaluate(() => {
    const s = document.getElementById('orbitDirectory')
    s.value = '13'
    s.dispatchEvent(new Event('change'))
  })
  await advance(3)
  assert.equal(await selected(), '松果营地')
  await click('#planetVisit')
  await advance(0.25)
  assert.match(await p.innerText('#route'), /松果营地/)
  await key('j')
  await click('[data-action=back]')
  await advance(0.25)
  assert.match(await p.innerText('#route'), /晴湾灯塔/)
  assert.deepEqual((await save()).gold, [0])
  assert.equal((await save()).distance, 158)
  assert.deepEqual(errors, [])
  console.log('Offline planet, camera controls, pins, pointer navigation, pictures and return checked')
} finally {
  await browser.close()
}
