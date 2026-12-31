import {meteors} from '../src/air/meteors.js'
import {polarLights} from '../src/air/aurora.js'
import * as T from 'three'
import {makeRail} from '../src/ride/rail.js'
import {loadDomes} from '../src/air/domes.js'
import {sky} from '../src/air/sky.js'
import {cosmos} from '../src/air/cosmos.js'
import {weatherMap} from '../src/air/noise.js'
import {climateClock} from '../src/air/day.js'
async function main(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(50,innerWidth/innerHeight,.055,3200)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const color=()=>({value:new T.Vector3()})
  const light={...await loadDomes(),sun:color(),keyTint:color(),lamp:{value:0},
    zenithTint:color(),fillTint:color(),bounceTint:color()}
  const clock=climateClock(makeRail(),light,weatherMap())
  const u=clock.u
  const shower=meteors(u)
  scene.add(await cosmos(u),sky(u),polarLights(u),shower.mesh)
  window.shot=({s=4000,d=u.lunarPosition.value.toArray(),roll=0,fov=43,t=s/16.25}={})=>{
    clock.update(s,t)
    shower.update(s)
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.position.set(-648,272,-517)
    camera.lookAt(new T.Vector3(...d).multiplyScalar(60).add(camera.position))
    camera.rotateZ(roll)
    renderer.render(scene,camera)
  }
  window.ready=true
}
main().catch(e=>{console.error(e);window.ready='error'})
