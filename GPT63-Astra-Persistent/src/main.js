import {coast} from './coast.js'
import {T,V,group,box,egg} from './shape.js'
import {bicycle} from './bike.js'
import {pelican} from './bird.js'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,200)
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
document.body.appendChild(renderer.domElement)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
scene.background=new T.Color(0x87dff8)
const sun=new T.DirectionalLight(0xffecd0,2.16)
sun.position.set(5,8,4)
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-4,right:4,top:6,bottom:-3,near:.5,far:20})
sun.shadow.normalBias=.013;sun.shadow.bias=-.0002
const sky=new T.HemisphereLight(0xe4faff,0xffdfda,1.63)
scene.add(sun,sky)
const ride=bicycle(scene),pedal=pelican(scene)
const world=coast(scene)
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
let t=0,last=0
function draw(now){
 t+=Math.min(.06,(now-last)/1000);last=now
 let dist=t*6,phase=-dist/.8*.5
 ride(dist,phase);pedal(t,phase)
 camera.position.set(4.2,3.15,10.6);camera.lookAt(0,2.31,0)
 world(dist,t,camera)
 renderer.render(scene,camera)
 requestAnimationFrame(draw)
}
draw(0)
