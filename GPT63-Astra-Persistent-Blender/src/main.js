import {makeRail} from './ride/rail.js'
import {motor} from './ride/motor.js'
import {chapters} from './ride/course.js'
import {director} from './ride/director.js'
import {createScene} from './render/scene.js'
import {makeSound} from './ride/sound.js'
import {hud,soundIcon,$} from './ui/hud.js'
import {clamp} from './ride/rail.js'

function download(canvas){
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>{
      if(!blob)return reject(new Error('Empty image'))
      const link=document.createElement('a')
      const url=URL.createObjectURL(blob)
      link.href=url
      link.download='Vertigo-'+Date.now()+'.png'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(()=>URL.revokeObjectURL(url),10000)
      resolve()
    },'image/png')
  })
}

async function launch(){
  const canvas=$('world'),rail=makeRail(),ride=motor(rail),a=ride.state,lens=director(rail)
  const sound=makeSound(soundIcon,rail)
  const stage=__TEST__&&new URLSearchParams(location.search).has('stage')
  const view=await createScene(canvas,rail)
  const gl=view.renderer.getContext()
  const debug=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!debug&&/SwiftShader|llvmpipe|software raster/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  let dirty=true,mode='high',scale=1,lastScale=0
  const options={inspection:lens.input}
  function refresh(){dirty=true}
  function resize(){
    const manual=mode==='high'||stage
    const factor=manual?Math.min(2,devicePixelRatio):Math.min(1.6,devicePixelRatio)*scale
    const ratio=Math.min(factor,Math.sqrt((manual?8.33e6:3.1e6)/(innerWidth*innerHeight)))
    view.resize(innerWidth*ratio,innerHeight*ratio)
    lens.cam.aspect=innerWidth/innerHeight
    lens.cam.updateProjectionMatrix()
    lastScale=scale
    refresh()
  }
  function quality(q){
    mode=q
    const lite=!stage&&(mode==='low'||(software&&mode==='auto'))
    options.lod=lite?1:0
    options.shadow=lite?0:mode==='high'?2:1
    options.graded=!lite
    scale=lite?.67:1
    resize()
  }
  function photo(){
    const ratio=Math.min(3840/Math.max(innerWidth,innerHeight),Math.sqrt(8.31e6/(innerWidth*innerHeight)))
    view.resize(innerWidth*ratio,innerHeight*ratio)
    try{
      view.draw(ride.here,a,lens.cam,{lod:0,shadow:2,graded:true,frozen:true,inspection:lens.input})
      return download(canvas)
    }finally{resize()}
  }
  const ui=hud({rail,ride,lens,sound,photo,quality,refresh})
  addEventListener('resize',resize)
  function draw(dt){
    const f=ride.step(dt)
    const cam=lens.update(a,f,dt)
    const stats=view.draw(f,a,cam,options)
    ui.display(rail.actAt(a.s))
    sound.update(a,cam,f)
    dirty=false
    return stats
  }
  let previous=0,frames=0,budget=0
  function animate(t){
    const dt=previous?(t-previous)*.001:0
    previous=t
    if(!document.hidden&&(dirty||!a.paused)){
      draw(clamp(dt,0,.12))
      if(mode==='auto'&&!software&&!a.paused&&dt>0&&dt<.21){
        frames++
        budget+=dt
        if(frames>=25){
          const avg=budget/frames
          if(avg>.022)scale=Math.max(.63,scale-.091)
          if(avg<.0178)scale=Math.min(1,scale+.036)
          if(Math.abs(scale-lastScale)>.047)resize()
          budget=frames=0
        }
      }
    }
    requestAnimationFrame(animate)
  }
  if(stage){
    window.shot=(q={})=>{
      ride.seek(q.s||0)
      lens.reset()
      Object.assign(lens.input,{mode:0,subject:0},q.lens||{})
      Object.assign(a,q.state||{})
      options.shadow=q.shadow??1;options.graded=q.graded??true;options.lod=q.lod||0
      options.volume=q.volume
      const stats=draw(0)
      return {s:a.s,draws:stats.calls,triangles:stats.triangles}
    }
  }
  if(__TEST__)window.testRig={a,rail,ride,lens,view,sound,ui,draw,options}
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(!a.paused)ui.pause()
    ui.toast('图形上下文中断，正在恢复')
  })
  canvas.addEventListener('webglcontextrestored',()=>{resize();ui.toast('画面已恢复，可以继续骑行')})
  if(!stage)draw(0)
  else ui.display(rail.actAt(a.s))
  $('loading').hidden=true
  document.body.dataset.ready='yes'
  if(!stage)requestAnimationFrame(animate)
}
launch().catch(err=>{
 console.error(err)
 $('interface').hidden=true
 $('loading-text').textContent='静帧预览 · 实时骑行需要 WebGL 2 和硬件加速'
 $('still-controls').hidden=false
 let index=0
 function show(i){
   index=(i+chapters.length)%chapters.length
   $('loading').style.setProperty('--still','var(--still-'+index+')')
   $('still-title').textContent=(index+1)+' / '+chapters.length+'　'+chapters[index].title
 }
 $('back-frame').onclick=()=>show(index-1)
 $('next-frame').onclick=()=>show(index+1)
 addEventListener('keydown',e=>{
   if(e.key==='ArrowLeft')show(index-1)
   else if(e.key==='ArrowRight')show(index+1)
   else if(/^[1-6]$/.test(e.key))show(Number(e.key)-1)
 })
 show(0)
 document.body.dataset.ready='error'
})
