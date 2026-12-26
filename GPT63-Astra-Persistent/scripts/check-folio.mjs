import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, statSync } from 'node:fs'
const path = 'checks/folio'
mkdirSync(path, { recursive: true })
const html = readFileSync('index.html', 'utf8').split('<script>')[0] + '</body></html>'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
 import {keepsake} from './folio/book.js'
 import {T} from './shape.js'
 import {journey} from './journey.js'
 import {LEG, SPEED} from './routes.js'
 import {stops} from './journey.js'
 import {flatSpread} from './folio/paper.js'
 import {documentFile} from './folio/pdf.js'
 const trip=journey()
 const renderer=${process.env.FULL_BOOK ? '{domElement:document.createElement("canvas"),render(){},setSize(){}}' : 'new T.WebGLRenderer({antialias:true})'}
 document.body.appendChild(renderer.domElement)
 document.querySelector('#cover').hidden=true
 const resize=()=>renderer.setSize(innerWidth,innerHeight)
 resize()
 window.addEventListener('resize',resize)
 const gl=renderer.render.bind(renderer)
 let draw=true
 renderer.render=(s,c)=>{if(draw)gl(s,c)}
 const viewer=keepsake(renderer,trip,()=>{})
 window.ready=async()=>{
   trip.advance(stops[0]/SPEED)
   trip.ring()
   trip.advance(2*LEG/SPEED)
   await viewer.open()
 }
 window.advance=(finish=false)=>{
   draw=!finish
   viewer.draw(.073,true)
   return !viewer.busy
 }
 window.postcards=async(full)=>{
  await document.fonts.load('900 60px Ride')
  await document.fonts.ready
  const route=journey()
  if(full)route.advance(24*LEG/SPEED)
  const file=await documentFile(index=>flatSpread(index,route),()=>{},()=>false)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download='Pelican-Full-Route.pdf'
  a.click()
 }
 window.stats=()=>({active:viewer.active,progress:trip.progress,score:trip.gold})
 window.one=async(i)=>{
  const c=await flatSpread(i,trip)
  return c.toDataURL('image/jpeg',.9).split(',')[1]
 }
 `,
  },
  bundle: true,
  write: false,
})
const b = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1320, height: 840 }, offline: true })
  p.setDefaultTimeout(Number(process.env.CHECK_TIMEOUT) || 300000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  await p.setContent(html)
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const download = async (name, fn) => {
    const event = p.waitForEvent('download')
    await fn()
    const file = await event
    const dst = path + '/' + name
    await file.saveAs(dst)
    assert.ok(statSync(dst).size > 10000)
    console.log('Saved', name)
  }
  if (process.env.FULL_BOOK) {
    await download('Full-Route.pdf', () => p.evaluate(() => window.postcards(true)))
  } else {
    await p.evaluate(() => window.ready())
    const advance = () => p.evaluate(() => window.advance())
    const settle = async (n) => {
      await p.waitForFunction(() => window.advance(true), null, { polling: 25 })
      await advance()
      assert.equal(await p.getAttribute('#leafArea', 'data-face'), String(n))
    }
    const shot = async (name) => {
      await p.screenshot({ path: path + '/' + name + '.jpg', quality: 93 })
      console.log(name)
    }
    const key = (k) => p.keyboard.press(k)
    const select = (i) => p.selectOption('#folioIndex', String(i))
    const click = (q) => p.evaluate((s) => document.querySelector(s).click(), q)
    await settle(0)
    await shot('cover')
    await key('ArrowRight')
    await settle(1)
    await shot('first')
    await download('spread.jpg', () => click('#folioPhoto'))
    await key('ArrowRight')
    await settle(3)
    await shot('sails')
    await p.mouse.move(1021, 418)
    await p.mouse.down()
    await p.mouse.move(736, 448, { steps: 3 })
    await p.waitForFunction(() => document.querySelector('#folio').hidden === false)
    await p.evaluate(() => new Promise((resolve) => setTimeout(resolve, 180)))
    await advance()
    await shot('curl')
    await p.mouse.up()
    await settle(5)
    await shot('sealed')
    await select(24)
    await settle(47)
    await shot('last')
    await key('End')
    await settle(49)
    await shot('back')
    await p.setViewportSize({ width: 390, height: 844 })
    await p.waitForFunction(() => document.querySelector('canvas').width === 390, null, { polling: 100 })
    await select(1)
    await settle(1)
    await shot('portrait')
    await key('ArrowRight')
    await settle(2)
    await shot('letter')
    await key('ArrowRight')
    await settle(3)
    await key('ArrowLeft')
    await settle(2)
    assert.deepEqual(await p.evaluate(() => window.stats()), { active: true, progress: 5985, score: 1 })
    if (!process.env.NO_PDF) await download('Personal.pdf', () => click('#folioPDF'))
    await key('Escape')
    assert.equal((await p.evaluate(() => window.stats())).active, false)
  }
  assert.deepEqual(errors, [])
  console.log('Folio checks passed')
} finally {
  await b.close()
}
