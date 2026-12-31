import {Scene,WebGLRenderer,Vector2} from 'three'
import {actor,articulate} from '../actor/surface.js'
import {makeRig} from '../actor/rig.js'
import {sky} from '../air/sky.js'
import {climateClock} from '../air/day.js'
import {weatherMap} from '../air/noise.js'
import {clouds} from '../air/clouds.js'
import {viaduct} from '../world/viaduct.js'
import {workshop} from '../world/workshop.js'
import {port} from '../world/port.js'
import {aviation} from '../world/aeronauts.js'
import {film} from './film.js'
import {shadowRig} from './shade.js'

export async function createScene(canvas,rail,renderOptions={}){
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const scene=new Scene()
  const pip=await actor()
  const cast=shadowRig(pip,articulate)
  const rig=makeRig(pip.bone,pip.light)
  const clock=climateClock(rail,pip.light,weatherMap())
  const u=clock.u
  const print=film(renderer,u,pip,renderOptions)
  const work=workshop(u)
  port(work)
  aviation(work)
  work.build()
  const deck=viaduct(rail,u)
  const cloud=await clouds(u)
  scene.add(work.group,pip.mesh,deck.mesh,cloud.mesh,sky(u))
  renderer.info.autoReset=false
  function resize(w,h){
    renderer.setSize(Math.round(w),Math.round(h),false)
    print.resize(canvas.width,canvas.height)
  }
  function draw(f,a,cam,{lod=0,shadow=1,graded=true,frozen=a.paused}={}){
    clock.update(a.s,a.time)
    rig.animate(a)
    pip.mesh.position.copy(f.p)
    pip.mesh.quaternion.copy(f.q)
    pip.detail(lod)
    work.update(cam,a.s,a.time)
    deck.update(cam,a.s)
    cloud.update(cam)
    renderer.info.reset()
    cast(renderer,f,shadow)
    print.draw(scene,cam,a,f,graded,frozen)
    return renderer.info.render
  }
  return {draw,resize,renderer}
}
