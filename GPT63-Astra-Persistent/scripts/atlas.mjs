// Regenerate the route cards by photographing the actual 3D scenery.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { routes } from '../src/routes.js'
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {T} from './src/shape.js'
import {coast} from './src/coast.js'
import {LEG,moment} from './src/routes.js'
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setSize(336,176)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,336/176,.1,200)
const key=new T.DirectionalLight(),rim=new T.DirectionalLight(),sky=new T.HemisphereLight()
key.position.set(5,8,4);rim.position.set(-4,4,-5)
scene.add(key,sky,rim)
const update=coast(scene,key,sky,rim)
window.renderCard=i=>{
 const d=i*LEG,s=moment(d)
 const high=[7,8,10,14,15,16,17,18,19].includes(i)
 const y=high?2.97:i===2?1.12:1.83
 const z=[1,2,3,6,13,21,22].includes(i)?-3:1
 camera.position.set(-12.81,y+1.51,z);camera.lookAt(-17.8,y,-19)
 update(d,d/6,camera,s,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/webp',.85)
}
`,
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
  page.on('pageerror', (e) => console.error(e))
  page.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const cards = []
  for (const r of routes) {
    const data = await page.evaluate((i) => window.renderCard(i), r.i)
    if (data.length < 1600) throw new Error('Render failed')
    console.log(r.name, data.length)
    cards.push(data)
  }
  writeFileSync('src/atlas.json', JSON.stringify(cards, null, 1) + '\n')
} finally {
  await browser.close()
}
