import * as T from 'three'
import {makeRig} from '../src/actor/rig.js'
import {actor} from '../src/actor/surface.js'

async function main(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(26,innerWidth/innerHeight,.02,100)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true})
  renderer.setSize(innerWidth,innerHeight)
  document.body.append(renderer.domElement)
  const rider=await actor()
  console.log('Groom',rider.plumes.count)
  scene.add(rider.mesh)
  const rig=makeRig(rider.bone,rider.light,rider.remiges)
  const focus=new T.Vector3(0,1.38,0)
  window.shot=({a=0,y=0,d=7,f=26,x=0,h=1.38,z=0,...state}={})=>{
    rig.animate(state)
    rider.detail(0,state.speed||0,state.frozen)
    rider.plumes.mesh.visible=state.groom!==false
    camera.fov=f
    camera.updateProjectionMatrix()
    focus.set(x,h,z)
    camera.position.set(Math.sin(a)*d,y,Math.cos(a)*d).add(focus)
    camera.lookAt(focus)
    renderer.render(scene,camera)
  }
  // The test harness chooses the first pose before submitting any geometry.
  window.ready=true
}
main().catch(e=>{console.error(e);window.ready='error'})
