import {parade} from './parade.js'
import {visitors} from './pilots.js'
import {wardrobe} from './colors.js'
import {photograph} from './souvenir.js'
import {coast} from './coast.js'
import {T,V,group,box,egg} from './shape.js'
import {bicycle} from './bike.js'
import {pelican} from './bird.js'
import {journey} from './journey.js'
import {ui,toast} from './ui.js'
import {rig} from './camera.js'
import {audio} from './audio.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,220)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.appendChild(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
scene.background=new T.Color(0x87dff8)
const sun=new T.DirectionalLight(0xffecd0,2.16)
sun.position.set(5,8,4)
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-4,right:4,top:6,bottom:-3,near:.5,far:20})
sun.shadow.normalBias=.009;sun.shadow.bias=-.00016;sun.shadow.intensity=.76
const sky=new T.HemisphereLight(0xe4faff,0xffdfda,1.63)
const rim=new T.DirectionalLight(0xfff1c5,1.44);rim.position.set(-4,4,-5)
scene.add(sun,sky,rim)
const rider=group(scene)
const ride=bicycle(rider),pedal=pelican(rider),wear=wardrobe(rider)
const world=coast(scene,sun,sky,rim),fly=visitors(scene),celebrate=parade(scene)
const trip=journey(),sound=audio(),cam=rig(camera,renderer.domElement)
const options={
 paused:matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,light:0,
 changeView:cam.next,
 chirp:()=>nod=1,
 changeRoute:()=>{options.paused=trip.state().finished},
 photo:()=>{
  const s=trip.state()
  const image=photograph(renderer,scene,camera,s)
  image.discovered=options.inFrame&&trip.photograph(s.route.i,image.small)
  return image
 }
}
const hud=ui(trip,options,sound)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
let last=0,nod=0
function draw(now){
 const dt=Math.min(.25,(now-last)/1000)
 last=now
 const old=trip.state()
 const moving=!options.paused&&!hud.open&&!document.hidden&&!old.finished
 const s=moving?trip.advance(dt*options.speed):old
 if(s.finished&&!old.finished){options.paused=true;hud.finish()}
 else if(old.route!==s.route)hud.arrived(old.route,s.route)
 const t=s.d/6,phase=-s.d/.8*.5-.9
 nod=Math.max(0,nod-dt*1.7)
 rider.rotation.x=.014*Math.sin(t*3.75)+.032*Math.sin(s.d*.0062)
 wear(trip.outfit);ride(s.d,phase);pedal(t,phase,Math.sin(nod*Math.PI))
 cam.update(dt,t);const night=world(s.d,t,camera,s,options.light)
 celebrate(s,t);s.inFrame=fly(s,t,camera);options.inFrame=s.inFrame
 document.body.classList.toggle("night",night>.55)
 hud.draw(s);sound.tick(t,moving,![2,3,5].includes(s.route.region))
 renderer.render(scene,camera)
 requestAnimationFrame(draw)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){trip.save();sound.tick(0,false,false)}
 last=performance.now()
})
addEventListener('pagehide',trip.save)
draw(0)
