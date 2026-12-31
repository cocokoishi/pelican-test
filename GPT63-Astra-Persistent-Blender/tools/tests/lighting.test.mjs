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

test('paper lamps retain a clear corridor throughout the rise and the crosswind',async()=>{
  const {procession}=await import('../../src/world/procession.js')
  const lights=procession(rail)
  assert.ok(lights.length>620)
  const v=new Vector3()
  let gap=Infinity
  for(let s=3951;s<4791;s+=.75){
    const f=rail.at(s)
    v.copy(f.p).addScaledVector(f.y,1.5)
    for(const b of lights){
      const dx=Math.max(0,Math.abs(b.x-v.x)-2.661)
      const dy=Math.max(0,Math.abs(b.y-v.y)-b.travel*.5)
      const dz=Math.max(0,Math.abs(b.z-v.z)-2.586)
      const d=Math.sqrt(dx*dx+dy*dy+dz*dz)-.69*b.size
      gap=Math.min(gap,d)
    }
  }
  assert.ok(gap>8.8,'lamp margin '+gap)
})

test('night flight cameras stay clear of the lanterns on a coast or a sprint',async()=>{
  const {procession,lift}=await import('../../src/world/procession.js')
  const {director}=await import('../../src/ride/director.js')
  const lights=procession(rail),d=director(),p=new Vector3()
  for(const boost of [true,false]){
    const run=motor(rail)
    run.seek(3941)
    run.state.boost=boost
    let gap=Infinity
    while(run.state.s<4710){
      for(let j=0;j<6;j++)run.step(1/60)
      const eyes=[]
      for(const aspect of [16/9,.391])for(let mode=0;mode<=2;mode++){
        d.reset()
        d.cam.aspect=aspect
        d.input.mode=mode
        eyes.push(d.update(run.state,run.here,0).position.clone())
      }
      for(const lamp of lights){
        if(lift(lamp,run.state.time,p)<.03)continue
        for(const eye of eyes)gap=Math.min(gap,eye.distanceTo(p)-.69*lamp.size)
      }
    }
    assert.ok(gap>1.5,'lens gap '+gap)
  }
})

test('sunrise has a single continuous path independent of orbit, zoom and heading',async()=>{
  const {firstLight}=await import('../../src/air/sunrise.js')
  const sun=new Vector3(),disc=new Vector3()
  const moon=new Vector3(-.52,.27,-.64).normalize()
  const view=moon.clone()
  for(let s=4511;s<=5686;s+=.2){
    sun.copy(moon)
    firstLight(s,sun,disc,.54)
    assert.ok(Math.abs(sun.length()-1)<1.e-7)
    assert.ok(sun.angleTo(view)<.008)
    assert.ok(sun.y>0&&disc.x>0&&disc.x<.043)
    assert.ok(disc.y>=0&&disc.y<=1&&disc.z>=0&&disc.z<=1)
    if(s>4870&&s<5230)assert.ok(disc.y===1&&disc.z===1)
    view.copy(sun)
  }
  firstLight(0,sun,disc,0)
  assert.deepEqual(disc.toArray(),[.014,1,0])
  firstLight(3950,sun,disc,1)
  assert.deepEqual(disc.toArray(),[.014,0,0])
})
