import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const path = 'checks/shows'
mkdirSync(path, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const url = new URL('../index.html', import.meta.url).href
const errors = []
async function open(gpu) {
  const p = await b.newPage({ offline: true, viewport: { width: 1320, height: 816 } })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('network')
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.addInitScript((gpu) => {
    if (!gpu) {
      HTMLCanvasElement.prototype.getContext = () => null
      return
    }
    const gl = WebGL2RenderingContext.prototype
    for (const key of [
      'drawElements',
      'drawArrays',
      'drawElementsInstanced',
      'drawArraysInstanced',
      'clear',
    ]) {
      const render = gl[key]
      gl[key] = function (...args) {
        if (!window.skipRaster) return render.apply(this, args)
      }
    }
    window.requestAnimationFrame = (cb) => {
      window.frame = cb
    }
    window.clock = 0
    localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 3457 }))
  }, gpu)
  await p.goto(url)
  return p
}
try {
  let p = await open(false)
  const shot = async (n) => {
    await p.screenshot({ path: path + '/' + n + '.png' })
    console.log(n)
  }
  const click = (q) => p.locator(q).first().click()
  const press = (k) => p.keyboard.press(k)
  const ready = async () => {
    const size = await p.evaluate(async () => {
      const img = document.getElementById('storyImage')
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    })
    assert.deepEqual(size, [1440, 864])
  }
  assert.match(await p.innerText('#cover'), /WebGL 2/)
  await click('#openStills')
  assert.equal(await p.locator('#close svg').count(), 1)
  assert.equal(await p.locator('[data-story]').count(), 24)
  assert.equal(await p.locator('[data-show=one]').count(), 0)
  for (let i = 0; i < 24; i++) {
    await ready()
    assert.equal(await p.getAttribute('[data-story][aria-current]', 'data-story'), String(i))
    if (i === 2) await shot('gpu-disabled')
    await press('ArrowRight')
  }
  await click('[data-story="15"]')
  await click('#enlarge')
  await ready()
  assert.ok(await p.locator('#storyBook.expanded').isVisible())
  assert.match(await p.getAttribute('#saveStill', 'download'), /云海锦鲤/)
  const file = p.waitForEvent('download')
  await click('#saveStill')
  assert.equal(await (await file).failure(), null)
  await click('#enlarge')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('phone-fallback')
  await press('Escape')
  await p.close()
  if (!process.env.ONLY_STILLS) {
    p = await open(true)
    const tick = (seconds, render = true) =>
      p.evaluate(
        ([seconds, render]) => {
          const n = Math.max(1, Math.ceil(seconds * 4))
          for (let i = 0; i < n; i++) {
            window.skipRaster = !render || i < n - 1
            window.frame((window.clock += (1000 * seconds) / n))
          }
          window.skipRaster = false
        },
        [seconds, render],
      )
    const jsClick = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
    const key = 'pelican-coast-v1'
    const distance = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).distance, key)
    await shot('header')
    await press('k')
    assert.equal(await p.innerText('h2'), '沿途奇遇')
    await jsClick('[data-story="2"]')
    await ready()
    await shot('desktop')
    await jsClick('[data-show="one"]')
    await tick(14.6)
    assert.match(await p.innerText('#route'), /鲸的彩虹/)
    await shot('whales')
    await press('p')
    assert.equal(await p.innerText('h2'), '沿途快照')
    await press('Escape')
    await tick(19.45, false)
    assert.equal(await p.innerText('h2'), '本场放映结束')
    assert.equal(await distance(), 3457)
    await jsClick('[data-story="23"]')
    await jsClick('[data-show="all"]')
    await tick(35, false)
    assert.match(await p.innerText('#route'), /海豚领航/)
    assert.equal(await p.isVisible('#arrived'), false)
    await press('Escape')
    await tick(0, false)
    assert.match(await p.innerText('#route'), /白帆海峡/)
    assert.equal(await distance(), 3457)
    await press('Space')
    for (const [width, height] of [
      [320, 580],
      [360, 792],
      [390, 844],
      [568, 320],
      [730, 540],
      [812, 390],
      [844, 390],
      [960, 540],
      [1024, 712],
      [1188, 768],
    ]) {
      await p.setViewportSize({ width, height })
      // Viewport emulation can resolve before the page's resize event.
      // Wait until the renderer and the cue layout receive the new size.
      await p.waitForFunction(
        ([w, h]) => {
          const canvas = document.querySelector('body > canvas')
          return canvas.width === w && canvas.height === h
        },
        [width, height],
        { polling: 50 },
      )
      const fits = await p.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect()
        const event = box('#event'),
          buttons = box('header nav')
        return (
          box('#logo').right <= box('#dispatch').left &&
          buttons.right <= innerWidth &&
          (event.top >= buttons.bottom || event.bottom <= buttons.top || event.right <= buttons.left)
        )
      })
      assert.ok(fits, 'Header must fit ' + width + 'x' + height)
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForFunction(() => document.querySelector('canvas').width === 390, null, { polling: 100 })
    await tick(0)
    await shot('phone')
    await jsClick('#theater')
    await jsClick('[data-story="20"]')
    await ready()
    await shot('phone-menu')
    await jsClick('[data-show="one"]')
    await tick(16)
    await shot('phone-whale')
    await press('k')
    await jsClick('[data-show="stop"]')
    await tick(1, false)
    assert.match(await p.innerText('#route'), /白帆海峡/)
    assert.equal(await distance(), 3457)
    await press('j')
    await jsClick('[data-action=letters]')
    await jsClick('[data-action="delivery"]')
    await tick(6.77)
    await shot('delivery')
    await tick(4.3, false)
    assert.equal(await p.innerText('h2'), '送出的明信片')
    await press('Escape')
    await tick(3, false)
    assert.match(await p.innerText('#route'), /白帆海峡/)
    assert.equal(await distance(), 3457)
  }
  assert.deepEqual(errors, [])
  console.log('Story checks passed')
} finally {
  await b.close()
}
