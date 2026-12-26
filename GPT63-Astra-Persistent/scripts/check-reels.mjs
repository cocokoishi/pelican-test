// Run the three real soundtracks in Chromium. With --transport only the
// camera/audio controller runs. The default additionally checks actual pixels.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, statSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
const onlyTransport = process.argv.includes('--transport')
const out = 'checks/premiere/'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const errors = []
  const p = await b.newPage({ viewport: { width: 1100, height: 770 }, offline: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 600000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  const distance = 1471
  if (onlyTransport) {
    // Use the same DOM, gallery events, player and PerspectiveCamera. No game
    // canvas is created in this fast check of track switching and audio seeks.
    const { outputFiles } = await build({
      stdin: {
        resolveDir: process.cwd() + '/src',
        contents: `
    import {PerspectiveCamera} from 'three'
    import {cinema} from './encounters/cinema.js'
    import {gallery} from './encounters/gallery.js'
    const dialog=document.querySelector('dialog')
    const trip={outfit:0,state:()=>({route:{i:0}})}
    const camera=new PerspectiveCamera(30,16/9,.1,220)
    const player=cinema({camera,renderer:{render(){}},pose(){},landscape(){}},trip)
    const program=gallery((title,html)=>{
      document.querySelector('h2').textContent=title
      document.querySelector('#content').innerHTML=html
      if(!dialog.open)dialog.showModal()
    },trip,{cinema:player})
    document.querySelector('#cover').hidden=true
    document.querySelector('#theater').onclick=()=>program.show()
    window.step=()=>player.draw(true)
    `,
      },
      loader: { '.mp3': 'dataurl', '.webp': 'dataurl' },
      bundle: true,
      write: false,
      minify: true,
    })
    await p.setContent(readFileSync('index.html', 'utf8').split('<script>')[0] + '</body></html>')
    await p.addScriptTag({ content: outputFiles[0].text })
  } else {
    await p.addInitScript((distance) => {
      localStorage.setItem('pelican-coast-v1', JSON.stringify({ distance }))
      window.requestAnimationFrame = (cb) => (window.tick = cb)
      window.time = 0
      window.step = () => window.tick((window.time += 33))
    }, distance)
    await p.goto(new URL('../index.html', import.meta.url).href)
  }
  const key = (k) => p.keyboard.press(k)
  const click = (q) => p.evaluate((q) => document.querySelector(q).click(), q)
  const draw = () => p.evaluate(() => window.step())
  const shot = async (name) => {
    if (!onlyTransport || name.startsWith('choices'))
      await p.screenshot({ path: out + (onlyTransport ? 'panel-' : '') + name + '.jpg', quality: 96 })
    console.log(name)
  }
  const info = () =>
    p.evaluate(() => {
      const m = document.querySelector('#cinemaMusic')
      const bar = document.querySelector('#cinemaSeek')
      return {
        id: m.dataset.film,
        t: m.currentTime,
        duration: m.duration,
        paused: m.paused,
        muted: m.muted,
        slider: Number(bar.value),
        total: Number(bar.max),
        title: document.querySelector('#cinemaTitle').innerText,
        time: document.querySelector('#cinemaTime').innerText,
      }
    })
  const settled = async (id, t) =>
    p.waitForFunction(
      ([id, t]) => {
        const m = document.querySelector('#cinemaMusic')
        return (
          m.dataset.film === id &&
          !m.seeking &&
          m.readyState >= 2 &&
          (t === null ? m.currentTime > 0.02 : Math.abs(m.currentTime - t) < 0.002)
        )
      },
      [id, t],
      { polling: 40, timeout: 120000 },
    )
  const pause = async (id) => {
    await settled(id, null)
    await key('Space')
    assert.ok((await info()).paused)
    await draw()
  }
  const seek = async (time, id, local) => {
    await p.evaluate((t) => {
      const el = document.querySelector('#cinemaSeek')
      el.value = String(t)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }, time)
    await settled(id, local)
    await draw()
    const now = await info()
    assert.ok(now.paused)
    assert.ok(Math.abs(now.slider - time) < 0.01, JSON.stringify(now))
    return now
  }
  const watch = async (which, id, total) => {
    await click('[data-show=' + which + ']')
    await pause(id)
    const first = await info()
    assert.equal(first.id, id)
    assert.equal(first.total, total)
    assert.ok(Math.abs(first.duration - { coast: 39, air: 28, trailer: 60 }[id]) < 0.05)
  }
  await click('#theater')
  await click('[data-story="4"]')
  await p.evaluate(() => document.querySelector('#storyImage').decode())
  await shot('choices')
  await watch('reels', 'coast', 127)
  assert.match((await seek(5.69, 'coast', 5.69)).title, /链条与脚蹼/)
  await shot('crank')
  await key('m')
  await seek(38.83, 'coast', 38.83)
  await key('Space')
  await pause('air')
  assert.ok((await info()).muted)
  const gate = await seek(48.61, 'air', 9.61)
  assert.equal(gate.time, '0:48 / 2:07')
  assert.match(gate.title, /第一道邮环/)
  await shot('gate')
  if (!onlyTransport) {
    const save = p.waitForEvent('download')
    await key('p')
    const file = await save
    assert.match(file.suggestedFilename(), /第一道邮环/)
    assert.ok(statSync(await file.path()).size > 16000)
  }
  await seek(66.83, 'air', 27.83)
  await key('Space')
  await pause('trailer')
  await key('m')
  assert.ok(!(await info()).muted)
  await key('ArrowLeft')
  await settled('air', 21.5)
  await draw()
  assert.match((await info()).title, /归航着陆/)
  await key('ArrowRight')
  await settled('trailer', 0)
  await draw()
  assert.match((await info()).title, /海豚领航/)
  await seek(0, 'coast', 0)
  const whale = await seek(73.18, 'trailer', 6.18)
  assert.match(whale.title, /鲸的彩虹/)
  await shot('rainbow')
  await seek(126.8, 'trailer', 59.8)
  await key('Space')
  await p.waitForFunction(() => !!document.querySelector('dialog[open] #storyBook'), null, {
    polling: 75,
    timeout: 120000,
  })
  assert.equal(await p.getAttribute('[data-story][aria-current]', 'data-story'), '4')
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('choices-phone')
  await watch('air', 'air', 28)
  await seek(20.18, 'air', 20.18)
  await shot('polar')
  await key('Escape')
  await watch('coast', 'coast', 39)
  await seek(1.5, 'coast', 1.5)
  await shot('ride')
  await key('Escape')
  assert.equal(await p.isVisible('#cinema'), false)
  if (!onlyTransport) {
    await key('Escape')
    await draw()
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.getItem('pelican-coast-v1')).distance),
      distance,
    )
  }
  assert.deepEqual(errors, [])
  console.log('Single films, 127s programme, track handoffs, cross-film seeks, mute and return passed')
} finally {
  await b.close()
}
