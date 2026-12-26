import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import {T} from './shape.js'
import {rig} from './camera.js'
import {moment,LEG} from './routes.js'
import {mailFraming} from './delivery.js'
import {createScene} from './scene.js'
const renderer=new T.WebGLRenderer({antialias:true})
const {scene,camera,pose,landscape}=createScene(renderer)
const control=rig(camera,renderer.domElement)
window.capture=([route,sec,w,h])=>{
 const d=route*LEG+sec*6
 const t=d/6
 const s={...moment(d),d}
 renderer.setSize(w,h)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 control.update(.2,t,mailFraming(s))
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
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  mkdirSync('checks/delivery', { recursive: true })
  const list = process.argv.slice(2)
  for (const item of list.length
    ? list
    : ['0,14', '0,472.6', '0,473.64', '0,474.55', '0,475.48', '0,475.8', '0,476', '20,475.5,390,844']) {
    const [i, s, w = 960, h = 580] = item.split(',').map(Number)
    const data = await page.evaluate((a) => window.capture(a), [i, s, w, h])
    writeFileSync('checks/delivery/' + item + '.jpg', Buffer.from(data, 'base64'))
    console.log(item)
  }
} finally {
  await browser.close()
}
