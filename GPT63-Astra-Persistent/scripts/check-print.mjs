import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, existsSync } from 'node:fs'
mkdirSync('checks/print', { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  for (const [width, height, i] of [
    [960, 540, 2],
    [390, 844, 20],
  ]) {
    const file = 'checks/print/' + width + '.jpg'
    if (process.env.RESUME_SHOTS && existsSync(file)) continue
    const p = await b.newPage({ viewport: { width, height }, offline: true })
    p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 600000)
    p.on('pageerror', (e) => {
      console.error(e)
      errors.push(e)
    })
    p.on('console', (msg) => {
      if (msg.text().startsWith('Rendering')) console.log(msg.text())
      if (msg.type() === 'error') errors.push(msg.text())
    })
    await p.addInitScript((route) => {
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 2880 * route + 127 * 6 }))
      window.requestAnimationFrame = (cb) => {
        window.frame = cb
      }
    }, i)
    await p.goto(new URL('../index.html', import.meta.url).href)
    await p.keyboard.press('p')
    const start = () => p.evaluate(() => document.querySelector('.printLarge').click())
    await p.evaluate(() => {
      const button = document.querySelector('.printLarge')
      new MutationObserver(() => console.log('Rendering', button.textContent)).observe(button, {
        childList: true,
      })
    })
    await start()
    await p.waitForFunction(
      () =>
        document.querySelector('.printActions a') ||
        document.querySelector('.printLarge')?.textContent.includes('失败'),
      null,
      { polling: 400 },
    )
    const report = await p.evaluate(async () => {
      const [clean, high] = ['#content a:nth-of-type(2)', '.printActions a'].map(
        (q) => document.querySelector(q)?.href,
      )
      if (!high) throw Error(document.querySelector('.printLarge')?.textContent)
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const w = (ctx.canvas.width = 320),
        h = (ctx.canvas.height = 192)
      const image = async (url) => {
        const img = new Image()
        img.src = url
        await img.decode()
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, w, h)
        return { w: img.width, h: img.height, pixels: ctx.getImageData(0, 0, w, h).data }
      }
      const lo = await image(clean),
        hi = await image(high)
      let total = 0,
        dark = 0,
        peak = 0
      for (let i = 0; i < lo.pixels.length; i += 4) {
        for (let j = i; j < i + 3; j++) total += Math.abs(lo.pixels[j] - hi.pixels[j])
        if (hi.pixels[i] + hi.pixels[i + 1] + hi.pixels[i + 2] < 12) dark++
        peak = Math.max(peak, hi.pixels[i])
      }
      return { w: hi.w, h: hi.h, mae: total / (w * h * 3), dark, peak }
    })
    console.log('print', width, report)
    assert.equal(Math.max(report.w, report.h), 3840)
    assert.ok(Math.abs(report.w / report.h - width / height) < 0.001)
    assert.ok(report.peak > 100)
    assert.ok(report.mae < 10)
    assert.equal(report.dark, 0)
    const wait = p.waitForEvent('download')
    await p.evaluate(() => document.querySelector('.printActions a').click())
    const result = await wait
    await result.saveAs(file)
    await p.keyboard.press('Escape')
    await p.keyboard.press('p')
    await p.evaluate(() => {
      document.querySelector('.printLarge').click()
      document.querySelector('dialog').close()
    })
    await p.waitForFunction(() => !document.querySelector('.printActions'), null, { polling: 100 })
    await p.evaluate(() => window.frame(125))
    await p.close()
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
}
