// Native renders of stills from all three interactive riding modes plus the
// sphere. Scene and camera stay frozen between the overlapping print tiles.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
const dir = 'checks/wallpapers'
mkdirSync(dir, { recursive: true })

const bundle = await build({
  stdin: {
    resolveDir: process.cwd() + '/src',
    contents: `
import { T } from './shape.js'
import { createScene } from './scene.js'
import { renderPrint } from './print.js'
import { littlePlanet } from './planet/stage.js'
import { stage,runTrail } from './ridge/rider.js'
import { ridgeScene } from './ridge/stage.js'
import { hz } from './ridge/road.js'
import { trackingCamera } from './flight/camera.js'
import { pilot,segment } from './flight/course.js'
import { moment } from './routes.js'

const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
let map,world,race
function preview(source){
 const thumb=document.createElement('canvas')
 const c=thumb.getContext('2d',{willReadFrequently:true})
 thumb.width=192;thumb.height=120
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 c.drawImage(source,0,0,192,120)
 return c.getImageData(0,0,192,120).data
}
window.take=async({name,kind,shot,station,time,portrait,zoom,outfit=0})=>{
 const w=portrait?540:960,h=portrait?960:540
 renderer.setSize(w,h)
 let scene,camera
 if(kind==='planet'){
  map??=littlePlanet()
  map.draw({position:station,view:shot,time,aspect:w/h,zoom,outfit})
  scene=map.scene;camera=map.camera
 }else{
  world??=createScene(renderer,{instanceRider:true})
  scene=world.scene;camera=world.camera
  camera.aspect=w/h;camera.fov=30;camera.updateProjectionMatrix()
  race?.close()
  if(kind==='ridge'){
   race??=ridgeScene({...world,renderer})
   const course=stage(station)
   const now=course.beats.find(item=>item.kind==='W').start/hz+time
   const f=runTrail(course,true).advance(now)
   race.draw(f,shot,outfit)
  }else if(kind==='air'){
   const f=pilot(station,true).advance(time)
   const s=segment(f.path,time)
   s.run=f;s.altitude=f.y;s.lateral=f.z
   trackingCamera(camera,f,shot)
   world.pose(s,time,-s.d*.625-.9,outfit,0,f)
   world.landscape(s,time,0)
  }else{
   const d=station*2880+time*6,t=d/6
   const s={...moment(d),d}
   camera.position.set(4.31,3.11,11.096)
   camera.lookAt(.025,2.11,0)
   world.pose(s,t,-d*.625-.9,outfit,0)
   world.landscape(s,t,0)
  }
 }
 renderer.render(scene,camera)
 const before=preview(renderer.domElement)
 const paper=await renderPrint(renderer,scene,camera,{progress:(k,n)=>console.log('exposure',name,k,n)})
 const after=preview(paper)
 let difference=0,max=0
 for(let i=0;i<after.length;i+=4)for(let j=0;j<3;j++){
   difference+=Math.abs(before[i+j]-after[i+j])
   max=Math.max(max,after[i+j])
 }
 const error=difference/(after.length*.75)
 return {encoded:paper.toDataURL('image/jpeg',.977).split(',')[1],width:paper.width,height:paper.height,error,max}
}`,
  },
  bundle: true,
  write: false,
})
const shots = [
  { name: 'planet', kind: 'planet', station: 0.046, shot: 0, time: 0.138, zoom: 1 },
  { name: 'stargazer', kind: 'planet', station: 7.2, shot: 2, time: 21.6, portrait: true, zoom: 0.899 },
  { name: 'orbit', kind: 'planet', station: 13.5, shot: 1, time: 40.5, zoom: 0.94 },
  { name: 'fields', kind: 'ridge', station: 6, shot: 1, time: 0.606 },
  { name: 'clouds', kind: 'ridge', station: 15, shot: 0, time: 0.498, portrait: true },
  { name: 'fjord', kind: 'air', station: 20, shot: 1, time: 7.1 },
  { name: 'gateway', kind: 'air', station: 20, shot: 1, time: 9.61 },
  { name: 'home', kind: 'ride', station: 0, shot: 0, time: 0 },
]
const chrome = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await chrome.newPage({ offline: true })
  p.setDefaultTimeout(900000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.text().startsWith('exposure ')) console.log(m.text())
    if (m.type() === 'error') {
      console.error(m.text().slice(-1800))
      errors.push(m.text())
    }
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const entry of shots) {
    const file = dir + '/' + entry.name + '.jpg'
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(entry.name)) continue
    if (process.env.RESUME && existsSync(file)) continue
    const { encoded, width, height, max, error } = await p.evaluate((x) => window.take(x), entry)
    console.log(entry.name, width, height, 'thumbnail pixel error', error.toFixed(2))
    assert.deepEqual(errors, [])
    assert.equal(width, entry.portrait ? 2160 : 3840)
    assert.equal(height, entry.portrait ? 3840 : 2160)
    assert.ok(max > 160 && error < 10)
    const bytes = Buffer.from(encoded, 'base64')
    assert.ok(
      bytes.length > 100000 &&
        bytes.readUInt16BE(0) === 0xffd8 &&
        bytes.readUInt16BE(bytes.length - 2) === 0xffd9,
    )
    writeFileSync(file + '.tmp', bytes)
    renameSync(file + '.tmp', file)
  }
} finally {
  await chrome.close()
}
