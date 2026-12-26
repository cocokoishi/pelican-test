// Regional banners rendered from the playable scene with space for the chapter title.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
const picks = [
  [0, 6.4, 0.639, 0.09, 12.83],
  [4, 11.38, 0.251, 0.184, 13.97],
  [8, 17.91, 0.86, 0.184, 14.14],
  [11, 6.947, 0.429, 0.328, 13.05],
  [12, 6.91, 0.643, 0.139, 13.12],
  [15, 6.072, 1.062, 0.126, 14.32],
  [20, 10.028, 0.696, 0.088, 12.475],
  [23, 20.825, 0.472, 0.087, 13.597],
]
const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import {T} from './shape.js'
import {pilot,segment,dock} from './flight/course.js'
import {createScene} from './scene.js'
const renderer=new T.WebGLRenderer({antialias:true})
const {scene,camera,pose,landscape}=createScene(renderer)
const w=910,h=390
renderer.setSize(w,h);camera.aspect=w/h;camera.fov=29
camera.setViewOffset(w,h,-w*.208,0,w,h)
window.card=([i,t,a,p,d])=>{
 const f=pilot(i,true).advance(t),s=segment(f.path,t)
 s.altitude=f.y;s.lateral=f.z;s.run=f
 const y=dock+s.altitude
 camera.position.set(d*Math.sin(a)*Math.cos(p),y+d*Math.sin(p),d*Math.cos(a)*Math.cos(p)+f.z)
 camera.lookAt(0,y+.12,f.z)
 camera.updateMatrixWorld()
 pose(s,t,-s.d*.625-.9,0,0,f);landscape(s,t,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/webp',.88)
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
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  mkdirSync('checks/banners', { recursive: true })
  const pictures = []
  for (const [j, pick] of picks.entries()) {
    const path = 'checks/banners/' + j + '.webp'
    if (!process.env.ONLY || !existsSync(path) || process.env.ONLY.split(',').includes(String(j))) {
      const data = await page.evaluate((a) => window.card(a), pick)
      if (errors.length || data.length < 8000) throw Error(errors.join(', ') || 'Missing image')
      writeFileSync(path, Buffer.from(data.split(',')[1], 'base64'))
    }
    pictures.push('data:image/webp;base64,' + readFileSync(path).toString('base64'))
    console.log(j, pictures.at(-1).length)
  }
  writeFileSync('src/flight/banners.json', JSON.stringify(pictures, null, 1) + '\n')
} finally {
  await browser.close()
}
