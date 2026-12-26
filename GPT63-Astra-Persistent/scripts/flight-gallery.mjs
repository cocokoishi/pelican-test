import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'

const gallery = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import {T} from './shape.js'
import {createScene} from './scene.js'
import {pilot,segment} from './flight/course.js'
import {trackingCamera} from './flight/camera.js'
const renderer=new T.WebGLRenderer({antialias:true})
const {scene,camera,pose,landscape}=createScene(renderer)
window.shot=([i,t,angle,w=960,h=540])=>{
 const f=pilot(i,true).advance(t)
 const s=segment(f.path,t)
 s.altitude=f.y;s.lateral=f.z;s.run=f
 camera.aspect=w/h
 renderer.setSize(w,h)
 pose(s,t,-s.d*.625-.9,0,0,f)
 trackingCamera(camera,f,angle)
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
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addScriptTag({ content: gallery.outputFiles[0].text })
  mkdirSync('checks/flight', { recursive: true })
  const picks = process.argv.slice(2)
  for (const shot of picks.length
    ? picks
    : ['0,7.3,0', '0,12,1', '0,11.1,2', '20,9,0', '15,12,1', '11,11.4,3']) {
    const data = await page.evaluate((a) => window.shot(a), shot.split(',').map(Number))
    if (errors.length) throw new Error(errors.join(', '))
    writeFileSync('checks/flight/' + shot + '.jpg', Buffer.from(data, 'base64'))
    console.log(shot)
  }
} finally {
  await browser.close()
}
