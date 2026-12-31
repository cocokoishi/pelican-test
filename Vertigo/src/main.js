import {film} from './render/film.js'
import {shadowRig} from './render/shade.js'
import {aviation} from './world/aeronauts.js'
import {workshop} from './world/workshop.js'
import {port} from './world/port.js'
import {Scene,WebGLRenderer} from 'three'
import {actor,articulate} from './actor/surface.js'
import {makeRig} from './actor/rig.js'
import {makeRail} from './ride/rail.js'
import {motor} from './ride/motor.js'
import {director} from './ride/director.js'
import {sky} from './air/sky.js'
import {climateClock} from './air/day.js'
import {weatherMap} from './air/noise.js'
import {clouds} from './air/clouds.js'
import {viaduct} from './world/viaduct.js'

async function launch(){
  const canvas=document.querySelector('canvas')
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false})
  const scene=new Scene(), rail=makeRail(),ride=motor(rail),a=ride.state,lens=director()
  const pip=await actor()
  const cast=shadowRig(pip,articulate)
  let quality=1
  const rig=makeRig(pip.bone,pip.light)
  const clock=climateClock(rail,pip.light,weatherMap())
  const u=clock.u
  const print=film(renderer,u,pip)
  let graded=true
  const work=workshop(u)
  port(work)
  aviation(work)
  work.build()
  scene.add(work.group)
  const deck=viaduct(rail,u)
  const cloud=await clouds(u)
  scene.add(pip.mesh,deck.mesh,cloud.mesh,sky(u))
  function resize(){
    renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
    renderer.setSize(innerWidth,innerHeight,false)
    print.resize(canvas.width,canvas.height)
    lens.cam.aspect=innerWidth/innerHeight
    lens.cam.updateProjectionMatrix()
  }
  addEventListener('resize',resize)
  resize()
  function draw(dt){
    const f=ride.step(dt)
    const {i}=clock.update(a.s,a.time)
    const cam=lens.update(a,f,dt)
    rig.animate(a)
    pip.mesh.position.copy(f.p)
    pip.mesh.quaternion.copy(f.q)
    work.update(cam,a.s,a.time)
    deck.update(cam,a.s)
    cloud.update(cam)
    renderer.info.reset()
    renderer.info.autoReset=false
    cast(renderer,f,quality)
    print.draw(scene,cam,a,f,graded,a.paused)
    document.querySelector('#speed').textContent=Math.round(3.6*a.speed)
    document.querySelector('#place').textContent=rail.acts[i].title
  }
  let previous=performance.now()
  function animate(t){
    const dt=Math.min(.12,Math.max(0,(t-previous)/1000))
    previous=t
    draw(dt)
    requestAnimationFrame(animate)
  }
  const stage=__TEST__&&new URLSearchParams(location.search).has('stage')
  if(stage){
    window.shot=(q={})=>{
      ride.seek(q.s||0)
      lens.reset()
      Object.assign(lens.input,q.lens||{})
      Object.assign(a,q.state||{})
      quality=q.shadow??1
      graded=q.graded??true
      pip.detail(q.lod||0)
      draw(0)
      return {s:a.s,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles}
    }
  }else requestAnimationFrame(animate)
  window.addEventListener('keydown',e=>{
    if(e.code==='Space')a.boost=true
    if(e.repeat)return
    if(e.code==='KeyC')lens.input.mode=(lens.input.mode+1)%3
    if(e.code==='KeyR')ride.seek(0)
    if(e.code==='KeyP'||e.code==='Escape')a.paused=!a.paused
    if(e.code==='KeyB')ride.soundBell()
    if(e.code==='KeyM')a.mild=!a.mild
    if(e.code.startsWith('Digit')){
      const i=Number(e.key)-1
      if(rail.acts[i]){ride.seek(rail.acts[i].start);lens.reset()}
    }
  })
  addEventListener('keyup',e=>{if(e.code==='Space')a.boost=false})
  canvas.addEventListener('pointerdown',()=>a.boost=true)
  addEventListener('pointerup',()=>a.boost=false)
  addEventListener('blur',()=>a.boost=false)
  draw(0)
  document.querySelector('#loading').hidden=true
  document.body.dataset.ready='yes'
}
launch().catch(err=>{
 console.error(err)
 document.querySelector('#loading').textContent='请打开支持 WebGL 2 的浏览器并启用硬件加速'
 document.body.dataset.ready='error'
})
