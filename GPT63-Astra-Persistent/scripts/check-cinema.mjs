import { chromium } from 'playwright-core'
import { mkdirSync, statSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
mkdirSync('checks/cinema', { recursive: true })
try {
  for (const webgl of [false, true]) {
    if (webgl && process.env.ONLY_STILLS) continue
    const page = await browser.newPage({ viewport: { width: 1280, height: 760 }, offline: true })
    page.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
    page.on('pageerror', (e) => {
      errors.push(e)
      console.error(e)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('network')
    })
    await page.addInitScript((gpu) => {
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 5800 }))
      if (!gpu) {
        const proto = HTMLCanvasElement.prototype,
          create = proto.getContext
        proto.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : create.call(this, type, ...args)
        }
      } else {
        window.clock = 0
        window.requestAnimationFrame = (cb) => {
          window.tick = cb
        }
      }
    }, webgl)
    await page.goto(new URL('../index.html', import.meta.url).href)
    const click = (q) => page.evaluate((q) => document.querySelector(q).click(), q)
    const key = (k) => page.keyboard.press(k)
    const render = () =>
      webgl
        ? page.evaluate(() => window.tick((window.clock += 33)))
        : page.evaluate(() => document.querySelector('#cinemaStill').decode())
    const info = () =>
      page.evaluate(() => {
        const m = document.querySelector('#cinemaMusic')
        return {
          duration: m.duration,
          t: m.currentTime,
          paused: m.paused,
          muted: m.muted,
          src: m.currentSrc.slice(0, 21),
        }
      })
    const seek = async (t) => {
      await page.evaluate((t) => {
        const bar = document.querySelector('#cinemaSeek')
        bar.value = t
        bar.dispatchEvent(new Event('input', { bubbles: true }))
      }, t)
      await render()
    }
    async function shot(name) {
      await page.screenshot({
        path: 'checks/cinema/' + (webgl ? 'motion-' : 'album-') + name + '.jpg',
        quality: 90,
      })
      console.log((webgl ? '3D ' : 'Album ') + name)
    }
    await click(webgl ? '#theater' : '#openStills')
    await click('[data-story="7"]')
    await click('[data-show=trailer]')
    await page.waitForFunction(() => document.querySelector('#cinemaMusic').currentTime > 0.12, null, {
      polling: 40,
      timeout: 30000,
    })
    await key('Space')
    const state = await info()
    assert.ok(state.paused)
    assert.ok(Math.abs(state.duration - 60) < 0.05)
    assert.ok(state.src.startsWith('data:audio/mpeg'))
    await seek(6.18)
    assert.match(await page.innerText('#cinemaTitle'), /鲸的彩虹/)
    await shot('whale')
    await key('ArrowRight')
    await render()
    assert.equal((await info()).t, 7.5)
    assert.match(await page.innerText('#cinemaTitle'), /蜜柑特快/)
    await key('m')
    assert.ok((await info()).muted)
    await key('h')
    assert.ok(await page.isVisible('#cinema.asleep'))
    await key('h')
    if (webgl) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.waitForFunction(() => document.querySelector('canvas').width === 390, null, {
        polling: 100,
      })
    }
    await seek(47.82)
    assert.match(await page.innerText('#cinemaTitle'), /极光鲸歌/)
    await shot('aurora')
    const file = page.waitForEvent('download')
    await key('p')
    const download = await file
    assert.ok(statSync(await download.path()).size > 16000)
    await seek(58.64)
    assert.match(await page.innerText('#cinemaTitle'), /最后一封信/)
    await shot('letter')
    if (!webgl) {
      await seek(22.3)
      await key('Space')
      await page.waitForFunction(() => document.querySelector('#cinemaMusic').currentTime > 22.4)
      const asleep = (value) =>
        page.evaluate((value) => {
          Object.defineProperty(document, 'hidden', { value, configurable: true })
          document.dispatchEvent(new Event('visibilitychange'))
        }, value)
      await asleep(true)
      const mark = await info()
      assert.ok(mark.paused)
      await asleep(false)
      await page.waitForFunction(
        (t) => document.querySelector('#cinemaMusic').currentTime > t + 0.02,
        mark.t,
      )
      await key('Space')
    }
    await seek(59.87)
    await key('Space')
    await page.waitForFunction(() => !!document.querySelector('dialog[open] #storyBook'), null, {
      polling: 50,
      timeout: 15000,
    })
    assert.equal(await page.getAttribute('[data-story][aria-current]', 'data-story'), '7')
    assert.equal(await page.isVisible('#cinema'), false)
    await click('[data-show=trailer]')
    await key('Escape')
    assert.equal(await page.isVisible('#cinema'), false)
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')).distance),
      5800,
    )
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Offline soundtrack, chapter navigation, captures, hidden-tab suspension and return checked.')
} finally {
  await browser.close()
}
