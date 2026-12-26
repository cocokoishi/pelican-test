import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const path = fileURLToPath(new URL('../checks/', import.meta.url))
mkdirSync(path, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
try {
  const disabled = await browser.newPage()
  await disabled.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await disabled.goto(new URL('../index.html', import.meta.url).href)
  assert.match(await disabled.innerText('#cover'), /WebGL 2/)
  await disabled.close()
  const p = await browser.newPage({ viewport: { width: 1040, height: 650 } })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
  await p.context().setOffline(true)
  p.on('request', (request) => {
    if (/^https?:/.test(request.url())) errors.push('Unexpected network request')
  })
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const shot = async (name) => {
    await p.screenshot({ path: path + name + '.png' })
    console.log(name)
  }
  // Set a deterministic frame clock so the timing checks are independent of test hardware.
  await p.addInitScript(() => {
    window.requestAnimationFrame = (callback) => {
      window.draw = callback
    }
    window.clock = 0
    if (sessionStorage.getItem('finish'))
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 69119 }))
    else if (!localStorage.getItem('pelican-coast-v1'))
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance: 398 }))
  })
  await p.goto(new URL('../index.html', import.meta.url).href)
  const tick = () => p.evaluate(() => window.draw((window.clock += 250)))
  const click = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
  const key = (k) => p.keyboard.press(k)
  await shot('visitor')
  assert.equal(await p.isVisible('#cover'), false)
  assert.match(await p.innerText('#event'), /拍照/)
  assert.ok(
    await p.evaluate(() => {
      const message = document.querySelector('#event').getBoundingClientRect()
      const tools = document.querySelector('header nav').getBoundingClientRect()
      return message.right < tools.left || message.top > tools.bottom
    }),
  )
  await key('p')
  await p.waitForSelector('dialog[open]')
  assert.equal(await p.locator('a[download]').count(), 2)
  assert.match(await p.innerText('h2'), /泡泡/)
  await shot('souvenir')
  await key('Escape')
  const previousRoute = await p.innerText('#route')
  await key('n')
  assert.ok(await p.isVisible('#folio'))
  await tick()
  await shot('desk')
  await key('Escape')
  await tick()
  assert.ok(!(await p.isVisible('#folio')))
  assert.equal(await p.innerText('#route'), previousRoute)
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await key('j')
  assert.equal(await p.locator('[data-action=visit]').count(), 24)
  // Check the 24 actual itinerary thumbnails, independently from the
  // empty image element reserved for the WebGL-free slide show.
  const cards = await p.locator('[data-action=visit] img').evaluateAll(async (images) => {
    await Promise.all(images.map((image) => image.decode()))
    return images.map((image) => image.naturalWidth)
  })
  assert.equal(cards.length, 24)
  assert.ok(cards.every((width) => width > 0))
  await shot('atlas')
  await click('[data-action=folio]')
  await key('Escape')
  assert.equal(await p.locator('dialog[open] [data-action=visit]').count(), 24)
  await click('[data-action=poster]')
  await p.waitForSelector('#content a[download]')
  assert.match(await p.locator('#content a[download]').getAttribute('download'), /环岛邮记/)
  await click('[data-action=atlas]')
  await click('[data-action=album]')
  assert.match(await p.innerText('h2'), /1 \/ 24/)
  await click('[data-action=portrait]')
  assert.equal(await p.locator('#content a[download]').count(), 1)
  await click('[data-action=album]')
  await click('[data-action=atlas]')
  await click('[data-action=guide]')
  const getBackup = p.waitForEvent('download')
  await click('[data-action=export]')
  const backup = await getBackup
  const filePick = p.waitForEvent('filechooser')
  await click('[data-action=import]')
  await (await filePick).setFiles(await backup.path())
  await p.waitForFunction(
    () => document.querySelector('#fileStatus').textContent.includes('已合并'),
    null,
    { polling: 100 },
  )
  await click('[data-action=atlas]')
  await click('[data-action=badges]')
  await click('[data-action=retry]')
  await tick()
  await key('b')
  assert.equal(
    await p.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')).stamps.length),
    1,
  )
  await key('j')
  await click('[data-action=back]')
  await tick()
  await key('Space')
  await key('s')
  await key('c')
  await tick()
  assert.equal(await p.innerText('#speed'), '1.25×')
  await key('j')
  await click('[data-i="20"]')
  await tick()
  assert.match(await p.innerText('#route'), /极光小屋/)
  await shot('aurora')
  await key('j')
  await click('[data-action=back]')
  await tick()
  assert.match(await p.innerText('#route'), /晴湾灯塔/)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.mouse.move(130, 420)
  await p.mouse.down()
  await p.mouse.move(230, 395)
  await p.mouse.up()
  await tick()
  await shot('portrait')
  await p.evaluate(() => sessionStorage.setItem('finish', 'yes'))
  await p.reload()
  await tick()
  assert.match(await p.innerText('h2'), /欢迎回家/)
  await click('[data-action=folio]')
  await click('#folioExit')
  assert.match(await p.innerText('dialog[open] h2'), /欢迎回家/)
  await click('[data-action=letters]')
  await click('[data-action=folio]')
  await key('Escape')
  assert.equal(await p.locator('.post').count(), 24)
  await shot('letters')
  assert.deepEqual(errors, [])
  console.log('Browser checks passed')
} finally {
  await browser.close()
}
