import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {makeRig} from '../../src/actor/rig.js'
import {headlamp,headlightUniforms} from '../../src/render/headlamp.js'
const rail=makeRail(),ride=motor(rail)
const data=readFileSync('assets/aviator.wing')
const model=JSON.parse(data.subarray(0,data.indexOf(10)))
const bones=Object.fromEntries(model.joints.map(j=>[j,new Matrix4()]))
const rig=makeRig(bones)

test('the lamp follows the steering at every bank including the full roll',()=>{
  const u={...headlightUniforms(),lamp:{value:1}}
  const lamp=headlamp(u)
  const local=new Vector3(),lens=new Vector3(),forward=new Vector3()
  for(let s=0;s<rail.length;s+=5.23){
    ride.seek(s)
    rig.animate(ride.state)
    const f=ride.here
    lamp.update(f,bones.steer,true)
    lens.set(.853,1.035,0).applyMatrix4(bones.steer).applyQuaternion(f.q).add(f.p)
    assert.ok(lens.distanceTo(u.headlight.value)<.0001)
    const l=u.beam.value,r=u.transverse.value
    assert.ok(Math.abs(l.dot(r))<1.e-6)
    assert.ok(Math.abs(l.lengthSq()-1)<1.e-6)
    assert.ok(l.dot(f.x)>.953)
    local.subVectors(lens,f.p)
    const d=-local.dot(f.y)/l.dot(f.y)
    forward.copy(local).addScaledVector(l,d)
    assert.ok(d>4.61&&d<5.23)
    assert.ok(Math.abs(forward.dot(f.z))<.2)
  }
})

test('the point-source sky catalog is complete with measured colours',()=>{
  const b=readFileSync('assets/sky/stars.wing')
  assert.equal(b.length,8270*8)
  let previous=255
  for(let k=0;k<b.length;k+=8){
    assert.ok(b[k+4]<=previous)
    assert.equal(Math.max(b[k+5],b[k+6],b[k+7]),255)
    previous=b[k+4]
  }
})
