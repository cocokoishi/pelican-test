import {T,V} from './shape.js'
const views=[
 ['追风侧拍',.375,.08,1,2.11],
 ['迎面跟拍',1.05,.058,1.02,2.16],
 ['后方追车',-1.19,.226,1.15,2.14],
 ['高空航拍',.615,.69,1.36,1.76],
 ['骑手特写',.43,.047,.665,3.08],
 ['电影运镜',.375,.08,1,2.11]
]
export function rig(camera,canvas){
 let index=0,yaw,pitch,zoom,aim,y,p,z,h,cinema=false
 const pointers=new Map()
 function view(i){
  index=i
  ;[,yaw,pitch,zoom,aim]=views[index]
  cinema=index===views.length-1
  return views[index][0]
 }
 view(0);y=yaw;p=pitch;z=zoom;h=aim
 canvas.onpointerdown=e=>{
  pointers.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>pointers.delete(e.pointerId)
 const clamp=T.MathUtils.clamp
 const span=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
 canvas.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  cinema=false
  if(pointers.size===2){
   const old=span();pointers.set(e.pointerId,[e.clientX,e.clientY]);zoom=clamp(zoom*old/Math.max(1,span()),.5,1.75)
  }else{
   const [a,b]=pointers.get(e.pointerId)
   yaw-=(e.clientX-a)*.007;pitch=clamp(pitch+(e.clientY-b)*.005,-.045,1.24)
   pointers.set(e.pointerId,[e.clientX,e.clientY])
  }
 }
 canvas.onwheel=e=>{cinema=false;e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001),.5,1.75)}
 canvas.ondblclick=()=>view(0)
 function update(dt,t){
  if(cinema){
   yaw=.14+.98*Math.sin(.155*t);pitch=.15+.114*Math.cos(.226*t)
   zoom=1.04+.12*Math.sin(.212*t);aim=2.17+.12*Math.cos(.15*t)
  }
  const f=1-Math.exp(-dt*6)
  y+=Math.atan2(Math.sin(yaw-y),Math.cos(yaw-y))*f
  p+=(pitch-p)*f;z+=(zoom-z)*f;h+=(aim-h)*f
  const dist=11.93*z*Math.max(1,.917/camera.aspect)
  const target=h+(innerHeight<515?.135:0)
  camera.position.set(Math.sin(y)*Math.cos(p)*dist,Math.max(.4,target+Math.sin(p)*dist),Math.cos(y)*Math.cos(p)*dist)
  camera.lookAt(0,target,0)
 }
 return {update,next:()=>view((index+1)%views.length)}
}
