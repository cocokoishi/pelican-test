import {Vector3} from 'three'
import {makeRail} from '../src/ride/rail.js'
import {director} from '../src/ride/director.js'
import {motor} from '../src/ride/motor.js'
const rail=makeRail()
const d=director(rail),r=motor(rail)
d.cam.aspect=16/9
const round=pt=>pt.toArray().map(n=>Math.round(n*10)/10)
for(const [s,...queries] of JSON.parse(process.argv[2])){
 d.reset()
 r.seek(s)
 const cam=d.update(r.state,r.here,0)
 const at=round(r.here.p)
 console.log(s,'track',at,'direction',round(r.here.x))
 for(const [x,y,z] of queries){
   if(x>=-1&&x<=1&&y>=-1&&y<=1){
     const v=new Vector3(2*x-1,1-2*y,.5).unproject(cam).sub(cam.position)
     const center=v.multiplyScalar(z/v.dot(cam.getWorldDirection(new Vector3()))).add(cam.position)
     console.log('  ',x,y,z,'=>',round(center),'height',Math.round(Math.tan(cam.fov*Math.PI/360)*z*2))
   }else{
     const p=new Vector3(x,y,z)
     const v=p.clone().project(cam)
     console.log('  ',x,y,z,'at',round(new Vector3((1+v.x)*.5,(1-v.y)*.5,p.distanceTo(cam.position))),v.z>1?'behind':'')
   }
 }
}
