// Isolate the scenery light transport from textures, tone mapping and the
// eye-level camera. Compare a lit receiver with a surveyed shadow position.
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
const shader = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {T,V} from './wild/lib/space.js'
 import {landshade} from './wild/lib/landshade.js'
 import {grove} from './wild/coast/instances.js'
 import {track} from './wild/coast/track.js'
 import {gulls} from './wild/venues/gulls.js'
 import {regatta} from './wild/venues/regatta.js'
 import {skyUniforms,daylightSpec} from './wild/lib/daylight.js'
 import {ocean} from './wild/coast/ocean.js'
 import {locationAt} from './wild/race/course.js'

 const scene=new T.Scene()
 const renderer=new T.WebGLRenderer()
 renderer.setSize(128,128)
 renderer.shadowMap.enabled=true
 const problems=[]
 renderer.debug.onShaderError=(gl,program,vs,fs)=>problems.push([gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs),gl.getProgramInfoLog(program)].join(' '))
 const shade=landshade(renderer,scene)
 const camera=new T.OrthographicCamera(-6.4,6.4,6.4,-6.4,.1,40)
 camera.position.set(0,15,0)
 camera.up.set(0,0,-1)
 camera.lookAt(V())
 const sun=new T.DirectionalLight(0xffffff,2.64)
 const dir=V(.5,1,0).normalize()
 sun.position.copy(dir).multiplyScalar(15)
 sun.castShadow=true
 sun.shadow.mapSize.set(128,128)
 const slab=new T.Mesh(new T.PlaneGeometry(15,15),new T.MeshStandardMaterial({roughness:.89,color:0xdcdcdc}))
 slab.rotation.x=-Math.PI/2
 slab.receiveShadow=true
 scene.add(slab,sun,sun.target)
 const source=grove(scene,'fixture',{slab:{material:new T.MeshStandardMaterial(),geometry:[new T.BoxGeometry(1.861,.143,1.861)]}})
 const pose=track(0)
 source.add('slab',pose.origin.clone().add(V(0,4,0)),[0,0,0],1)
 shade.update({clock:0,d:0},pose,{sun:dir,strength:2.64},[source],[])
 renderer.render(scene,camera)
 const gl=renderer.getContext(),data=new Uint8Array(4)
 const sample=(x)=>{gl.readPixels(x,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);return data[1]}
 const mid=sample(44),bright=sample(86)
 const air={sky:skyUniforms(),current:daylightSpec('surf')}
 const water=ocean(scene,air)
 const fleet=regatta(scene,water)
 const sky=gulls(scene)
 const view=new T.PerspectiveCamera(89,1,.12,1500)
 view.position.set(0,21,3)
 view.lookAt(V(0,0,-86))
 view.updateMatrixWorld(true)
 const state={clock:1,d:0}
 water.move(1,pose,locationAt(0))
 fleet.update(state,pose,locationAt(0),view,1080)
 sky.update(state,pose,view)
 shade.update(state,pose,air.current,[source],[])
 renderer.render(scene,view)
 window.check={mid,bright,issues:problems,programs:renderer.info.programs.length,error:gl.getError()}
 shade.dispose()
 renderer.dispose()`,
  },
  minify: true,
  bundle: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 740)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1000))
  })
  await page.addScriptTag({ content: shader.outputFiles[0].text })
  const stats = await page.evaluate(() => window.check)
  console.log(JSON.stringify({ stats, errors }, null, 2).slice(-3000))
  assert.deepEqual(errors, [])
  assert.deepEqual(stats.issues, [])
  assert.equal(stats.error, 0)
  assert.ok(stats.bright > 124 && stats.mid < stats.bright * 0.63)
} finally {
  await browser.close()
}
