import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import {T} from './shape.js'
import {rig} from './camera.js'
import {moment,LEG} from './routes.js'
import {encounterAt,intervals} from './encounters/schedule.js'
import {createScene} from './scene.js'
const renderer=new T.WebGLRenderer({antialias:true})
const {scene,camera,pose,landscape}=createScene(renderer)
const control=rig(camera,renderer.domElement)
window.capture=([route,sec,w,h,act])=>{
 const stage=route-route%3+(route+3-act)%3
 const d=stage*LEG+(intervals[act]+sec)*6
 const t=d/6
 const s={...moment(d),d}
 s.encounter=encounterAt(s)
 renderer.setSize(w,h)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 control.update(.2,t,0,s.encounter)
 pose(s,t,-d*.625-.9,0,0)
 landscape(s,t,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
}`,
  },
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') throw new Error(msg.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  mkdirSync('checks/encounters', { recursive: true })
  const list = process.argv.slice(2)
  for (const item of list.length ? list : Array.from({ length: 24 }, (_, i) => i + ',16')) {
    if (process.env.RESUME_SHOTS && existsSync('checks/encounters/' + item + '.jpg')) continue
    const [i, s, w = 960, h = 580, act = 0] = item.split(',').map(Number)
    const data = await page.evaluate((a) => window.capture(a), [i, s, w, h, act])
    writeFileSync('checks/encounters/' + item + '.jpg', Buffer.from(data, 'base64'))
    console.log(item)
  }
} finally {
  await browser.close()
}
