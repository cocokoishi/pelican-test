import * as T from 'three'
import {makeRail} from '../src/ride/rail.js'
import {loadDomes} from '../src/air/domes.js'
import {climateClock} from '../src/air/day.js'
import {weatherMap} from '../src/air/noise.js'
import {terrainUniforms} from '../src/render/terrain-shade.js'
import {hangar} from '../src/actor/cirrus.js'

async function main(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.002,100)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const color=()=>({value:new T.Vector3()})
  const sky={...await loadDomes(),...terrainUniforms(),sun:color(),keyTint:color(),
    zenithTint:color(),bounceTint:color(),fillTint:color(),lamp:{value:0}}
  const light=climateClock(makeRail(),sky,weatherMap())
  const generate=await hangar(light.u)
  const plane=generate(1,0)
  scene.add(plane.mesh)
  const focus=new T.Vector3()
  window.shot=({a=0,y=.067,d=5.21,f=26,x=-.161,h=-.166,z=0,s=0,paint=0,...state}={})=>{
    light.update(s,s/16.25)
    plane.uniforms.livery.value=paint
    plane.animate(state)
    camera.fov=f
    camera.updateProjectionMatrix()
    focus.set(x,h,z)
    camera.position.set(Math.sin(a)*d,y,Math.cos(a)*d).add(focus)
    camera.lookAt(focus)
    renderer.render(scene,camera)
  }
  window.ready=true
}
main().catch(e=>{console.error(e);window.ready='error'})
