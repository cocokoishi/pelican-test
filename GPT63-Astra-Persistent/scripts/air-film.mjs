// Render directly from the flight simulation. Every shot reuses the playable courses.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { mkdirSync, existsSync, writeFileSync, renameSync } from 'node:fs'
const folder = process.env.FILM_DIR || 'checks/air-film'
mkdirSync(folder, { recursive: true })
// Starting frame, course, course time, camera motion.
const shots = [
  [0, 0, 0, 'launch'],
  [162, 0, 5.4, 'track'],
  [321, 16, 6.18, 'garden'],
  [420, 0, 47.13, 'friend'],
  [528, 20, 13.329, 'track'],
  [645, 23, -3.04, 'home'],
]
const total = 840,
  fps = 30
const fixture = `
import {T} from './shape.js'
import {createScene} from './scene.js'
import {pilot,segment,ease,blend,dock} from './flight/course.js'
import {trackingCamera} from './flight/camera.js'
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const {scene,camera,pose:animate,landscape}=createScene(renderer)
renderer.setSize(1280,720)
camera.aspect=16/9
let sim=null,lastId=-1
window.capture=([route,begin,id,frame,duration])=>{
 const newShot=lastId!==id
 if(newShot){sim=pilot(route,true);lastId=id}
 const t=(begin<0?sim.state.path.land+begin:begin)+frame/30
 const {path}=sim.state
 const k=ease(0,duration,frame)
 if(t<sim.state.t||Math.abs(t-sim.state.t)>.1){
  sim=pilot(route,true)
  landscape(segment(path,0),0,0)
 }
 let frameState
 function world(at){
  const f=sim.advance(at-sim.state.t)
  const s=segment(path,at)
  s.altitude=f.y;s.lateral=f.z;s.run=f
  animate(s,at,-s.d*.625-.9,0,0,f)
  frameState=s
  if(at!==t)landscape(s,at,0)
  return f
 }
 if(t-sim.state.t>.11){
  for(let j=17;j>0;j--)if(t-j/30>sim.state.t)world(t-j/30)
 }
 const f=world(t)
 const aim=(yaw,pitch,dist,fov,high=0,forward=0,z=0)=>{
  camera.fov=fov;camera.updateProjectionMatrix()
  camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,dock+f.y+dist*Math.sin(pitch),f.z+Math.cos(yaw)*Math.cos(pitch)*dist)
  camera.lookAt(forward,dock+f.y+high,f.z+z)
  camera.rotateZ(-f.roll*.08)
 }
 if(id==='launch'){
  const w=ease(1.13,5.4,t)
  aim(blend(.571,-.841,w),blend(.055,.172,k),blend(10.99,14.01,k),blend(32,41.8,k),.28,.113)
 }else if(id==='garden'){
  aim(blend(1.059,.682,k),blend(.203,.064,k),blend(10.64,12.68,k),36,.4,.31)
 }else if(id==='friend'){
  aim(blend(-1.41,-1.73,k),.242,13.771,43,.6,1.2,1.268)
 }else if(id==='home'){
  const w=ease(0,duration,frame)
  aim(blend(-.394,.635,w),blend(.23,.063,w),blend(15.23,11.74,w),blend(38,31,w),.104,.071)
 }else trackingCamera(camera,f,0)
 camera.updateMatrixWorld()
 landscape(frameState,t,0)
 renderer.render(scene,camera)
 return renderer.domElement.toDataURL('image/jpeg',.973).split(',')[1]
}`
const bundle = await build({
  stdin: { resolveDir: process.cwd() + '/src', contents: fixture },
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
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (let i = 0; i < shots.length; i++) {
    const [a, index, begin, id] = shots[i],
      b = shots[i + 1]?.[0] ?? total,
      span = b - a
    const list = process.env.SAMPLE
      ? [a, a + Math.floor(span * 0.25), a + Math.floor(span * 0.5), a + Math.floor(span * 0.75), b - 1]
      : Array.from({ length: span }, (_, j) => a + j)
    for (const n of list) {
      if (n < +(process.env.FRAME_START || 0) || n >= +(process.env.FRAME_END || total)) continue
      const path = folder + '/' + String(n).padStart(5, '0') + '.jpg'
      if (existsSync(path)) continue
      const b64 = await page.evaluate((args) => window.capture(args), [index, begin, id, n - a, span - 1])
      if (errors.length || !b64 || b64.length < 8000)
        throw Error(errors.join(', ') || 'Unable to render frame ' + n)
      writeFileSync(path + '.tmp', Buffer.from(b64, 'base64'))
      renameSync(path + '.tmp', path)
      if (n % fps === 0 || n === b - 1) console.log(new Date().toISOString(), id, n + 1, total)
    }
  }
} finally {
  await browser.close()
}
