import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {director} from '../../src/ride/director.js'
import {motor} from '../../src/ride/motor.js'

const rail=makeRail()
const ride=motor(rail)
test('both tyre contact points and the head stay inside the live view',()=>{
 const d=director(rail),p=new Vector3()
 for(const aspect of [390/844,1,16/9,2.34]){
   d.cam.aspect=aspect
   for(let mode=0;mode<3;mode++){
     d.input.mode=mode
     for(let s=0;s<rail.length;s+=3){
       ride.seek(s)
       d.reset()
       const cam=d.update(ride.state,ride.here,0)
       for(const [x,y] of [[-.775,0],[.775,0],[.35,2.68],[1.45,2.25]]){
         p.set(x,y,0).applyQuaternion(ride.here.q).add(ride.here.p).project(cam)
         assert.ok(Math.abs(p.x)<.883 && p.y>-.73 && p.y<.852 && p.z<1,JSON.stringify({s,mode,aspect,p,fov:cam.fov}))
       }
     }
   }
 }
})
test('stable camera never banks with the carriage or flips at a vertical tangent',()=>{
 const d=director(rail)
 const up=new Vector3(),p=new Vector3()
 ride.state.mild=true
 let prev
 for(let s=0;s<rail.length;s+=.5){
   ride.seek(s)
   const cam=d.update(ride.state,ride.here,1/60)
   up.set(0,1,0).applyQuaternion(cam.quaternion)
   assert.ok(up.y>.989,'up at '+s)
   if(prev)assert.ok(prev.angleTo(cam.quaternion)<.083,'turn at '+s)
   prev=cam.quaternion.clone()
 }
 ride.state.mild=false
})

test('orbit distance gives way to lens width in the two steel-framed passages',()=>{
  const d=director(rail)
  ride.state.mild=false
  for(const aspect of [16/9,9/16,.421,.358]){
    d.cam.aspect=aspect
    for(const [start,end] of [[1703,2122],[3750,3930]])for(let s=start;s<end;s+=4.37){
      ride.seek(s)
      for(let mode=0;mode<3;mode++)for(const elevation of [-.28,.71,1.2]){
        for(let yaw=0;yaw<6.28;yaw+=.764){
          d.reset()
          Object.assign(d.input,{mode,elevation,zoom:2.33,yaw,hold:true})
          const cam=d.update(ride.state,ride.here,0)
          assert.ok(cam.position.distanceTo(ride.here.p)>2.71)
          assert.ok(cam.userData.cinematicDistance<7.52)
          assert.ok(cam.fov>18&&cam.fov<=97)
          assert.ok(cam.matrixWorld.elements.every(Number.isFinite))
        }
      }
    }
  }
})
