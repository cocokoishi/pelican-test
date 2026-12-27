import { strict as assert } from 'node:assert'
import { writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { bundle } from './bundle.mjs'

const html = join(tmpdir(), 'breakwater-controls-' + process.pid + '.html')
writeFileSync(html, await bundle({ entry: 'wild/tools/desk-stage.js', production: false }))
const shots = process.env.UI_SNAP
if (shots) mkdirSync(shots, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-gpu', '--disable-dev-shm-usage', '--disable-background-timer-throttling'],
})
const errors = [],
  overlaps = []
try {
  for (const mobile of [false, true]) {
    const home = mobile ? [390, 844] : [1440, 900]
    const page = await browser.newPage({
      offline: true,
      hasTouch: mobile,
      viewport: { width: home[0], height: home[1] },
    })
    page.setDefaultTimeout(120000)
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 420))
    })
    page.on('request', (r) => {
      if (!/^(data|blob|file):/.test(r.url())) errors.push(r.url())
    })
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message.slice(0, 420))
    })
    const tick = (dt = 0) => page.evaluate((t) => window.testRace.tick(t), dt)
    const start = () => page.evaluate(() => window.testRace.start())
    const press = (key) => page.keyboard.press(key)
    const click = (id) =>
      page
        .locator(id + ':visible')
        .first()
        .click()
    const visible = (id) => page.locator(id).isVisible()
    const sizes = mobile
      ? [
          [390, 844],
          [360, 640],
          [320, 568],
          [412, 915],
          [768, 1024],
          [1024, 768],
          [844, 390],
          [667, 375],
          [568, 320],
        ]
      : [
          [1440, 900],
          [1920, 1080],
          [2560, 1440],
          [1280, 720],
          [1024, 768],
          [768, 1024],
          [800, 600],
          [720, 533],
          [1366, 552],
        ]
    async function survey(label, many = true) {
      for (const [width, height] of many && !process.env.QUICK ? sizes : [home]) {
        await page.setViewportSize({ width, height })
        const alerts = await page.evaluate(() => window.testRace.layout())
        if (alerts.length) overlaps.push([label, width, height, ...alerts])
      }
      await page.setViewportSize({ width: home[0], height: home[1] })
      if (shots)
        await page.screenshot({
          path: join(shots, (mobile ? 'phone-' : 'wide-') + label + '.jpg'),
          type: 'jpeg',
          quality: 89,
          animations: 'disabled',
        })
    }
    await page.goto(pathToFileURL(html).href)
    await page.evaluate(() => document.fonts.ready)
    await survey('load')
    let s = await start()
    assert.equal(s.mode, 'run')
    assert.equal(s.phase, 'run')
    assert.ok(s.speed > 20)
    assert.ok(!(await visible('#load')))
    await survey('go')
    s = await tick(2.69)
    assert.ok(s.d > 60)
    assert.ok(s.score > 0)
    s = await tick(1.32)
    assert.ok(s.air && s.flight > 0.68)
    await survey('air')
    if (mobile) await page.locator('#jump').tap()
    else await press('Space')
    s = await tick(0.15)
    assert.ok(s.spin)
    s = await tick(1.728)
    assert.ok(s.tricks && s.score >= 900)
    if (mobile) {
      const rect = await page.locator('#turbo').boundingBox()
      await page.mouse.move(rect.x + 15, rect.y + 15)
      await page.mouse.down()
    } else await page.keyboard.down('ArrowUp')
    s = await tick(1.331)
    assert.ok(s.boost && s.speed > 29)
    if (mobile) await page.mouse.up()
    else await page.keyboard.up('ArrowUp')
    await page.keyboard.down('ArrowRight')
    s = await tick(0.4)
    await page.keyboard.up('ArrowRight')
    assert.ok(s.lane > 1.02)
    await press('c')
    s = await tick(0.12)
    assert.equal(s.lens, 1)
    await press('h')
    assert.equal(await visible('#quick'), false)
    await press('h')
    await click('[data-act=pause]')
    let before = s.time
    s = await tick(30)
    assert.equal(before, s.time)
    assert.ok(s.pause)
    await survey('pause')
    await click('#graphicsButton')
    assert.ok(await visible('#renderPanel'))
    assert.ok(!(await visible('#pauseCard')))
    await survey('display')
    const adjust = async (id, value) =>
      page.locator(id).evaluate((slider, n) => {
        slider.value = String(n)
        slider.dispatchEvent(new Event('input', { bubbles: true }))
        slider.dispatchEvent(new Event('change', { bubbles: true }))
      }, value)
    assert.ok(await page.locator('#dynamicScale').isChecked())
    assert.ok(await page.locator('[name=targetHz][value="60"]').isChecked())
    await adjust('#scaleMin', 80)
    await adjust('#scaleMax', 90)
    await page.locator('#scaleMax').focus()
    await press('ArrowLeft')
    assert.equal(await page.locator('#scaleMax').inputValue(), '85')
    assert.equal((await tick(3)).lane, s.lane)
    await click('[name=targetHz][value="90"]')
    assert.equal((await tick()).graphics.target, 90)
    await click('#meterSwitch')
    await click('#dynamicScale')
    assert.equal((await tick()).graphics.auto, false)
    assert.equal(await visible('#floorRow'), false)
    assert.equal(await visible('#goalRow'), false)
    await adjust('#scaleMax', 75)
    assert.equal((await tick()).percent, 75)
    assert.equal((await tick()).graphics.floor, 75)
    assert.equal((await tick(10)).time, before)
    await survey('manual', false)
    await click('#displayDefaults')
    assert.equal((await tick()).graphics.target, 60)
    assert.equal((await tick()).graphics.auto, true)
    assert.equal((await tick()).graphics.floor, 65)
    assert.equal((await tick()).graphics.meter, false)
    await adjust('#scaleMax', 95)
    await click('#meterSwitch')
    await press('Escape')
    assert.ok(!(await visible('#renderPanel')))
    assert.ok(await visible('#pauseCard'))
    assert.equal(await page.locator('#guide').getAttribute('data-device'), mobile ? 'touch' : 'keys')
    assert.ok(s.music)
    await click('#scoreButton')
    assert.equal((await tick()).music, false)
    await press('n')
    assert.equal((await tick()).music, true)
    await press('n')
    await click('#stop [data-act=mute]')
    assert.equal((await tick()).muted, true)
    const download = page.waitForEvent('download')
    await click('[data-act=photo]')
    assert.ok((await download).suggestedFilename().endsWith('.png'))
    await click('[data-act=resume]')
    s = await tick(0.34)
    assert.ok(!s.pause)
    assert.ok(await visible('#hud'))
    assert.ok(await visible('#speed'))
    await press('Escape')
    assert.equal((await tick()).mode, 'paused')
    assert.equal(await visible('#hud'), false)
    await press('Escape')
    assert.equal((await tick()).mode, 'run')
    assert.equal(await visible('#stop'), false)
    assert.equal(await visible('#speed'), true)
    assert.ok(await visible('#fpsMeter'))
    await press('v')
    assert.ok(!(await visible('#fpsMeter')))
    await press('v')
    assert.ok(await visible('#fpsMeter'))
    await press('g')
    assert.equal((await tick()).mode, 'paused')
    assert.ok(await visible('#renderPanel'))
    await click('#displayResume')
    assert.equal((await tick()).mode, 'run')
    await press('g')
    await press('g')
    assert.equal((await tick()).mode, 'run')
    await press('r')
    s = await tick()
    assert.equal(s.d, 0)
    await press('Space')
    assert.equal((await tick(0.2)).air, true)
    s = await tick(70)
    assert.equal(s.split, 1)
    assert.ok(s.stored)
    await page.reload()
    s = await start()
    assert.equal(s.d, 1600)
    assert.equal(s.graphics.ceiling, 95)
    assert.equal(s.percent, 95)
    assert.equal(s.graphics.meter, true)
    // Use a measured series of RAF-like intervals; a single simulated
    // 70 second time step above must not be interpreted as sustained load.
    const stress = await page.evaluate(() => {
      const test = window.testRace
      let heavy
      for (let n = 0; n < 55; n++) heavy = test.tick(0.041)
      const readout = document.getElementById('livePercent').textContent
      let clear
      for (let n = 0; n < 543; n++) clear = test.tick(0.014)
      return { heavy, clear, readout }
    })
    assert.equal(stress.heavy.percent, 65)
    assert.equal(stress.readout, '65%')
    assert.ok(stress.heavy.fps > 23 && stress.heavy.fps < 26)
    assert.equal(stress.clear.percent, 95)
    assert.ok(stress.clear.fps > 69)
    await survey('meter')
    assert.ok(s.muted)
    assert.equal(s.music, false)
    await press('Escape')
    assert.equal(s.counted, 1)
    if (mobile) {
      assert.ok(await visible('#sheetButton'))
      await click('#sheetButton')
    }
    assert.ok(await visible('#sheet'))
    assert.equal(await page.locator('#league li').count(), 4)
    assert.equal(await page.locator('#splitPlaces li[data-place]').count(), 1)
    await survey('standings')
    if (mobile) {
      await click('#sheetButton')
      assert.ok(await visible('#guide'))
      assert.equal(await visible('#sheet'), false)
    }
    await click('#reset')
    await click('#reset')
    s = await tick()
    assert.equal(s.d, 0)
    assert.equal(s.mode, 'run')
    // End-of-race HUD pressure: long area names, changed multiplier,
    // seven-digit totals, an airborne rider and a newly broken record.
    await page.evaluate(() => {
      const test = window.testRace,
        state = test.app.game.state
      state.score = 1993725
      state.multiplier = 12
      state.count = 139
      state.comboTimer = 3.775
      state.route = { ...state.route, name: '热气球山谷' }
      test.app.ui.event('line', state, { rank: 1, time: 47.368, best: 47.992, points: 3000, improved: true })
      test.app.ui.event('trick', state, { count: 2, dir: 1, points: 23110 })
      state.air = true
      state.airMeters = 138
      state.airTime = 1.4
      state.lift = 6
      test.app.ui.paint()
    })
    assert.equal(await visible('#pb'), true)
    await survey('record')
    if (!mobile) {
      const tested = await page.evaluate(() => {
        const test = window.testRace
        test.app.game.restart(true)
        const calls = []
        const pad = {
          index: 1,
          axes: [0, 0],
          buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
          vibrationActuator: {
            playEffect(type, data) {
              calls.push({ type, ...data })
              return Promise.resolve()
            },
          },
        }
        Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [null, pad] })
        const event = (name) => {
          const e = new Event(name)
          Object.defineProperty(e, 'gamepad', { value: pad })
          window.dispatchEvent(e)
        }
        event('gamepadconnected')
        pad.buttons[7].pressed = true
        pad.axes[0] = 0.741
        const state = test.tick(0.41)
        pad.buttons[7].pressed = false
        pad.axes[0] = 0
        pad.buttons[9].pressed = true
        test.tick(0.02)
        const guide = document.querySelector('#guide').dataset.device
        pad.buttons[9].pressed = false
        test.tick(0.02)
        pad.buttons[9].pressed = true
        const resumed = test.tick(0.02)
        event('gamepaddisconnected')
        return { calls, state, guide, resumed }
      })
      assert.equal(tested.guide, 'pad')
      assert.ok(tested.state.boost && tested.state.lane > 0.26)
      assert.equal(tested.resumed.pause, false)
      assert.ok(tested.calls.some((c) => c.type === 'dual-rumble' && c.duration >= 70))
    }
    const finish = await page.evaluate(() => window.testRace.runIn())
    assert.equal(finish.phase, 'finish')
    assert.equal(finish.standing, 1)
    assert.equal(finish.counted, 288)
    assert.equal(finish.mode, 'parade')
    assert.ok(await visible('#ribbon'))
    assert.equal(await visible('#stop'), false)
    await tick(0.701)
    await survey('parade')
    if (mobile) await click('[data-act=report]')
    else await tick(3.82)
    assert.equal(await visible('#ribbon'), false)
    assert.equal(await page.locator('#title').textContent(), '全程冠军')
    assert.ok(await visible('#sheet'))
    assert.ok(await visible('#fastest'))
    assert.equal(await visible('#guide'), false)
    assert.equal(await page.locator('#splitPlaces li[data-place]').count(), 12)
    await survey('champion')
    await click('[data-act=resume]')
    s = await tick()
    assert.ok(s.mode === 'run' && s.d === 0 && s.counted === 0)
    await press('Escape')
    if (mobile) await click('#sheetButton')
    assert.equal(await page.locator('#rankingName').textContent(), '上一场总榜')
    await survey('previous')
    console.log(mobile ? 'Touch' : 'Desktop', 'OK', s)
    await page.close()
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(overlaps, [])
} finally {
  console.log('Errors', JSON.stringify(errors.slice(-5)), 'layout', JSON.stringify(overlaps.slice(0, 50)))
  rmSync(html, { force: true })
  await browser.close()
}
