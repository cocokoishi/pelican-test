// Compose a vertical, lossless print from a live landscape encounter.
// The clock stays still. Only the actual export calls the tile renderer.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync, statSync, readFileSync } from 'node:fs'
const out = 'checks/viewfinder'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  const p = await b.newPage({ viewport: { width: 960, height: 580 }, offline: true, hasTouch: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 900000)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.addInitScript(() => {
    localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 2880 * 2 + 130 * 6 }))
    window.requestAnimationFrame = (cb) => (window.advance = cb)
  })
  const click = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
  const key = (k) => p.keyboard.press(k)
  const photo = async (label) => {
    await p.screenshot({ path: out + '/' + label + '.jpg', quality: 94 })
    console.log(label)
  }
  await p.goto(new URL('../index.html', import.meta.url).href)
  await key('p')
  await click('.compose')
  assert.equal(await p.innerText('h2'), '自由取景')
  assert.equal(await p.isVisible('.snapshot'), false)
  assert.equal(await p.locator('[data-format]').count(), 5)
  await p.evaluate(async () => await document.querySelector('.vfWindow img').decode())
  await click('[data-format="2"]')
  assert.equal(await p.innerText('.vfSize'), '2160 × 3840')
  const bounds = () =>
    p.evaluate(() => {
      const rect = document.querySelector('.vfWindow').getBoundingClientRect()
      const m = document.querySelector('.vfSelection').getBoundingClientRect()
      return {
        x: rect.x,
        y: rect.y,
        w: rect.width,
        h: rect.height,
        cx: (m.x + m.width * 0.5 - rect.x) / rect.width,
        cy: (m.y + m.height * 0.5 - rect.y) / rect.height,
        ratio: m.width / m.height,
      }
    })
  let rect = await bounds()
  assert.ok(Math.abs(rect.ratio - 9 / 16) < 0.001)
  await p.mouse.move(rect.x + rect.w * 0.5, rect.y + rect.h * 0.5)
  await p.mouse.down()
  await p.mouse.move(rect.x + rect.w * 0.61, rect.y + rect.h * 0.55, { steps: 3 })
  await p.mouse.up()
  rect = await bounds()
  assert.ok(Math.abs(rect.cx - 0.61) < 0.004)
  assert.ok(Math.abs(rect.cy - 0.5) < 0.002)
  await p.evaluate(() => document.querySelector('.vfWindow').focus())
  await key('ArrowRight')
  await key('=')
  assert.ok(Math.abs((await bounds()).cx - 0.62) < 0.004)
  const scale = () => p.locator('.vfZoom input').inputValue().then(Number)
  assert.equal(await scale(), 1.1)
  // Exercise real pointer capture on a multi-touch target.
  const session = await p.context().newCDPSession(p)
  const pinch = (type, d) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: d
        ? [1, -1].map((s, id) => ({ id, x: rect.x + rect.w * 0.62 + s * d, y: rect.y + rect.h * 0.5 }))
        : [],
    })
  await pinch('touchStart', 20)
  await pinch('touchMove', 34)
  await pinch('touchEnd', 0)
  assert.ok((await scale()) > 1.4)
  await click('.vfReset')
  assert.equal(await scale(), 1)
  assert.equal(await p.innerText('.vfSize'), '3840 × 2320')
  await click('[data-format="2"]')
  await p.evaluate(() => document.querySelector('.vfWindow').focus())
  for (let i = 0; i < 12; i++) await key('ArrowRight')
  await click('.vfFooter input')
  const anchor = await bounds()
  assert.ok(Math.abs(anchor.cx - 0.62) < 0.003)
  await photo('composition')
  const buffer = () =>
    p.evaluate(() => {
      const canvas = document.querySelector('body > canvas')
      return [canvas.width, canvas.height]
    })
  assert.deepEqual(await buffer(), [960, 580])
  async function expose() {
    await click('.vfRender')
    await p.waitForFunction(
      () =>
        document.querySelector('.vfSave a') ||
        document.querySelector('.vfRender').textContent.includes('失败'),
      null,
      { polling: 400 },
    )

    assert.ok(await p.isVisible('.vfSave a'))
  }
  const before = out + '/before-rotation.png'
  await expose()
  const firstPrint = p.waitForEvent('download')
  await click('.vfSave a')
  await (await firstPrint).saveAs(before)
  // Invalidate the first file while preserving the framing.
  await click('.vfFooter input')
  await click('.vfFooter input')
  assert.equal(await p.locator('.vfSave a').count(), 0)
  console.log('First print before rotation')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.evaluate(() => window.advance(100))
  assert.ok(Math.abs((await bounds()).cx - anchor.cx) < 0.001)
  await photo('rotated')
  assert.deepEqual(await buffer(), [960, 580])
  await expose()
  const report = await p.evaluate(async () => {
    const link = document.querySelector('.vfSave a')
    if (!link) throw Error(document.querySelector('.vfRender').textContent)
    const original = document.querySelector('.vfWindow img')
    const box = document.querySelector('.vfSelection').style
    const result = new Image()
    result.src = link.href
    await result.decode()
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const w = (c.canvas.width = 108),
      h = (c.canvas.height = 192)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    const x = (parseFloat(box.left) / 100) * original.naturalWidth
    const y = (parseFloat(box.top) / 100) * original.naturalHeight
    const dw = (parseFloat(box.width) / 100) * original.naturalWidth
    const dh = (parseFloat(box.height) / 100) * original.naturalHeight
    c.drawImage(original, x, y, dw, dh, 0, 0, w, h)
    const a = c.getImageData(0, 0, w, h).data
    c.drawImage(result, 0, 0, w, h)
    const b = c.getImageData(0, 0, w, h).data
    let err = 0,
      opaque = 0
    for (let i = 0; i < b.length; i += 4) {
      for (let k = i; k < i + 3; k++) err += Math.abs(b[k] - a[k])
      if (b[i + 3] === 255) opaque++
    }
    return {
      width: result.width,
      height: result.height,
      name: link.download,
      mae: err / (3 * w * h),
      opaque: opaque === w * h,
    }
  })
  console.log(report)
  assert.equal(report.width, 2160)
  assert.equal(report.height, 3840)
  assert.match(report.name, /2160x3840\.png$/)
  assert.ok(report.opaque && report.mae < 10)
  const save = p.waitForEvent('download')
  await click('.vfSave a')
  const file = out + '/portrait.png'
  await (await save).saveAs(file)
  assert.ok(statSync(file).size > 100000)
  assert.ok(readFileSync(before).equals(readFileSync(file)), 'Composed pixels changed after rotating')
  console.log('PNG files before and after rotation are byte-identical')
  await click('[data-format="4"]')
  assert.equal(await p.locator('.vfSave a').count(), 0)
  await click('.vfRender')
  await click('.vfBack')
  assert.equal(await p.isVisible('.snapshot'), true)
  assert.equal(await p.innerText('h2'), '沿途快照')
  assert.equal(await p.locator('.printQuick button').count(), 2)
  await click('.compose')
  await key('Escape')
  await p.waitForFunction(() => !document.querySelector('.printActions'), null, { polling: 100 })
  await p.evaluate(() => window.advance(200))
  assert.deepEqual(await buffer(), [390, 844])
  assert.deepEqual(errors, [])
  console.log('Composition, touch, rotation, PNG download, cancellation and return passed')
} finally {
  await b.close()
}
