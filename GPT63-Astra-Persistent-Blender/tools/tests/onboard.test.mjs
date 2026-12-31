import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'
import {cyclometer} from '../../src/actor/cyclometer.js'

const rail=makeRail(),ride=motor(rail)
test('speed and the five decimal drums are absolute and advance in the correct order',()=>{
  const d=(speed,distance)=>cyclometer([],speed,distance)
  const centre=d(120/3.6,0)
  assert.ok(Math.abs(centre[0])<1e-10)
  assert.ok(Math.abs(d(0,1)[0]+d(240/3.6,1)[0])<1e-10)
  assert.equal(d(80,0)[0],2.33)
  assert.deepEqual(d(0,890.3).slice(1),[0,0,0,0,8])
  assert.deepEqual(d(0,1350).slice(1),[0,0,0,1,3])
  assert.deepEqual(d(0,847219.5).slice(1),[0,8,4,7,2])
  assert.deepEqual(d(0,1e7).slice(1),[0,0,0,0,0])
  for(let k=1;k<=5;k++){
    const metres=100*10**(k-1)
    const mid=d(12,metres-.8)
    for(let wheel=1;wheel<=5;wheel++){
      const n=5-wheel
      const expected=n>=k?0:n===k-1?.5:9.5
      assert.ok(Math.abs(mid[wheel]-expected)<.00001)
    }
  }
})

test('handlebar camera keeps the gauge, bell and vanishing point inside both displays',()=>{
  const p=new Vector3(),q=new Vector3(),d=director(rail)
  d.input.mode=3
  for(const aspect of [16/9,1,390/844]){
    d.cam.aspect=aspect
    for(let s=0;s<rail.length;s+=3.5)for(const effort of [0,1]){
      ride.seek(s)
      const a=ride.state,f=ride.here
      Object.assign(a,{effort,wind:effort})
      const cam=d.update(a,f,1/60)
      assert.ok(cam.userData.onboard)
      cam.getWorldDirection(q)
      assert.ok(q.dot(f.x)>.80)
      q.set(0,1,0).applyQuaternion(cam.quaternion)
      assert.ok(q.dot(f.y)>.80)
      for(const pos of [[.636,1.322,-.108],[.638,1.329,.147],[.645,1.243,0],[8,0,0]]){
        p.fromArray(pos).applyQuaternion(f.q).add(f.p).project(cam)
        assert.ok(Math.abs(p.x)<.88&&p.y>-.8&&p.y<.27&&p.z<1)
      }
    }
  }
})

test('upright motion and the portrait camera both override the handlebar mount',()=>{
  ride.seek(1905)
  const d=director(rail)
  d.input.mode=3
  const {state:a,here:f}=ride
  d.update(a,f,0)
  assert.ok(d.cam.userData.onboard)
  a.mild=true
  d.update(a,f,.1)
  assert.ok(!d.cam.userData.onboard&&d.cam.up.y>.99)
  a.mild=false
  d.input.subject=9
  d.update(a,f,.1)
  assert.ok(!d.cam.userData.onboard)
  d.input.subject=0
  d.reset()
  d.update(a,f,.1)
  assert.ok(d.cam.userData.onboard)
})
