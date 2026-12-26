import { readFileSync, mkdirSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const file = 'checks/layout/'
mkdirSync(file, { recursive: true })
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
  import {flightDeck} from './flight/controller.js'
  import {atlasPlanet} from './planet/controller.js'
  import {positionHints} from './hints.js'
  import {viewfinder} from './viewfinder.js'
  import picture from './cover.webp'
  import {trailRaces} from './ridge/controller.js'
  import {ui} from './ui.js'
  import {journey} from './journey.js'
  document.querySelector('#cover').hidden=true
  const state=journey(), opts={paused:false}
  const hud=ui(state,opts,{enabled:false})
  const planet=atlasPlanet(null,state,{},opts,hud,()=>{})
  flightDeck({hud,trip:state,options:opts,sound:{}})
  const trail=trailRaces(null,state,{},opts,hud,()=>{})
  opts.planet=planet;opts.ridge=trail
  const event=document.querySelector('#event')
  const measure=positionHints()
  window.cue=(text,aim)=>{
    event.hidden=false
    event.textContent=text
    event.classList.toggle('aim',aim)
    measure()
    return ['#logo','header nav','#event'].map(q=>document.querySelector(q).getBoundingClientRect().toJSON())
  }
  window.menu=()=>trail.menu(20)
  window.compose=aspect=>{
    hud.show('自由取景','<div class="printActions"></div>')
    const host=document.querySelector('.printActions')
    const dialog=document.querySelector('dialog')
    viewfinder(host,picture,aspect)
    const reports=[]
    for(const fmt of host.querySelectorAll('[data-format]')){
      fmt.click()
      const windowBox=host.querySelector('.vfWindow').getBoundingClientRect()
      const selection=host.querySelector('.vfSelection').getBoundingClientRect()
      const overflow=[...host.querySelectorAll('button,label')].filter(b=>b.scrollWidth>b.clientWidth+1)
      if(dialog.scrollWidth-dialog.clientWidth>2 || overflow.length ||
          selection.top<windowBox.top-0.1 || selection.left<windowBox.left-0.1 ||
          selection.bottom>windowBox.bottom+.1 || selection.right>windowBox.right+.1 ||
          Math.abs(windowBox.width/windowBox.height-aspect)>.001 || windowBox.height<65) {
        reports.push({aspect,format:fmt.textContent,over:overflow.map(b=>b.textContent),scroll:dialog.scrollWidth-dialog.clientWidth,
          w:windowBox.width,h:windowBox.height})
      }
    }
    host.querySelector('[data-format="2"]').click()
    return reports
  }
 `,
  },
  loader: { '.webp': 'dataurl' },
  bundle: true,
  write: false,
})
const html = readFileSync('index.html', 'utf8').split('<script>')[0] + '</body></html>'
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--disable-gpu'],
})
try {
  const p = await b.newPage({ offline: true })
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e.message)
  })
  await p.setContent(html)
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  await p.evaluate(() => document.fonts.ready)
  const sizes = [
    [320, 580],
    [320, 658],
    [349, 678],
    [360, 800],
    [375, 755],
    [380, 740],
    [390, 844],
    [430, 830],
    [480, 600],
    [561, 740],
    [660, 740],
    [720, 840],
    [721, 900],
    [770, 830],
    [801, 800],
    [820, 710],
    [900, 600],
    [960, 580],
    [980, 630],
    [981, 650],
    [1040, 650],
    [1180, 720],
    [1181, 745],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1600, 900],
    [1920, 1080],
    [500, 340],
    [568, 320],
    [577, 349],
    [665, 375],
    [844, 390],
    [896, 414],
  ]
  const prompts = [
    ['泡泡来了 · 拍照收集合影', false],
    ['最后一班邮差 · 按铃收集金戳', true],
    ['沿途奇遇 · 风的调色盘', false],
    ['已收集金戳 · 从地图返回主线', false],
  ]
  const failures = []
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    for (const prompt of prompts) {
      const [a, b, c] = await p.evaluate((args) => window.cue(...args), prompt)
      const failed =
        a.right > b.left + 0.5 ||
        b.right > width + 0.5 ||
        c.left < 0 ||
        c.right > width ||
        ((c.left < a.right + 4 || c.right > b.left - 4) && c.top < Math.max(a.bottom, b.bottom) + 5)
      if (failed)
        failures.push({
          width,
          height,
          prompt,
          left: Math.round(a.right),
          tools: Math.round(b.left),
          right: Math.round(b.right),
          text: Math.round(c.width),
        })
    }
  }
  const photoErrors = []
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    for (const aspect of [width / height, 16 / 9, 9 / 16]) {
      const details = await p.evaluate((a) => window.compose(a), aspect)
      if (details.length) photoErrors.push({ width, height, ...details[0] })
      if (aspect === 16 / 9 && [390, 844, 320, 1180].includes(width))
        await p.screenshot({ path: file + 'compose-' + width + '.jpg', quality: 95 })
    }
  }
  console.log(
    'Viewfinder layouts',
    sizes.length * 3 * 5,
    'failures',
    photoErrors.length,
    photoErrors.slice(0, 5),
  )
  assert.equal(photoErrors.length, 0)
  await p.setViewportSize({ width: 390, height: 844 })
  await p.evaluate(() => window.menu())
  await p.screenshot({ path: file + 'phone.jpg', quality: 96 })
  assert.deepEqual(errors, [])
  console.log(
    'Layout checks',
    sizes.length * prompts.length,
    'failures',
    failures.length,
    failures.slice(0, 4),
  )
  assert.equal(failures.length, 0)
} finally {
  await b.close()
}
