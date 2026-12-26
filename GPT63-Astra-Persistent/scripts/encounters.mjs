import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync, mkdirSync, writeFileSync, readFileSync, renameSync } from 'node:fs'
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
window.capture=([route,sec,w,h,act,album])=>{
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
 return renderer.domElement.toDataURL(album?'image/webp':'image/jpeg',album ? .895 : .95).split(',')[1]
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
  if (list.includes('--album')) {
    // Direct WebP readbacks of the same geometry, camera and lighting as the ride.
    const times = [
      14.7, 16, 14.6, 18, 19, 16.5, 16, 16, 20.92, 17, 16, 16.2, 16, 13.8, 16, 16, 13, 16, 16.1, 16, 16, 16,
      16, 15,
    ]
    mkdirSync('checks/album', { recursive: true })
    const urls = []
    for (let i = 0; i < times.length; i++) {
      const file = 'checks/album/' + i + '.webp'
      if (
        !process.env.RESUME_SHOTS ||
        !existsSync(file) ||
        process.env.RETAKE?.split(',').includes(String(i))
      ) {
        const data = await page.evaluate((args) => window.capture(args), [i, times[i], 1440, 864, 0, true])
        if (!data || data.length < 8000) throw Error('Missing story ' + i)
        writeFileSync(file + '.tmp', Buffer.from(data, 'base64'))
        renameSync(file + '.tmp', file)
        console.log('Captured story', i)
      }
      urls.push('data:image/webp;base64,' + readFileSync(file).toString('base64'))
    }
    writeFileSync('src/encounters/stills.json', JSON.stringify(urls) + '\n')
  } else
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
