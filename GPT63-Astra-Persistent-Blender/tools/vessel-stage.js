import * as T from 'three'
import {workshop,mount} from '../src/world/workshop.js'
import {sloop,channelMark} from '../src/world/yachts.js'
import {makeRail} from '../src/ride/rail.js'
import {loadDomes} from '../src/air/domes.js'
import {climateClock} from '../src/air/day.js'
import {weatherMap} from '../src/air/noise.js'
import {terrainUniforms} from '../src/render/terrain-shade.js'
import {library} from '../src/render/materials.js'
import {loadInk} from '../src/actor/coachwork.js'

async function main(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.055,3200)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const color=()=>({value:new T.Vector3()})
  const sky={...await loadDomes(),...await library(),...await loadInk(),...terrainUniforms(),
    sun:color(),keyTint:color(),zenithTint:color(),bounceTint:color(),fillTint:color(),lamp:{value:0}}
  const light=climateClock(makeRail(),sky,weatherMap())
  const w=workshop(light.u)
  w.place('sloop',b=>sloop(b,3),mount([0,0,0]))
  w.place('mark',channelMark,mount([7,0,.168]))
  w.build()
  scene.add(w.group)
  const focus=new T.Vector3()
  window.shot=({a=0,y=3,d=29,f=26,x=0,h=5.725,z=0,s=812,t=11}={})=>{
    light.update(s,t)
    camera.fov=f
    camera.updateProjectionMatrix()
    focus.set(x,h,z)
    camera.position.set(Math.sin(a)*d,y,Math.cos(a)*d).add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    w.update(camera,s,t)
    renderer.render(scene,camera)
  }
  window.ready=true
}
main().catch(e=>{console.error(e);window.ready='error'})
