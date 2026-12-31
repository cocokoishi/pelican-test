import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {makeRig} from '../../src/actor/rig.js'
import {skinPalette} from '../../src/actor/palette.js'
import {motor} from '../../src/ride/motor.js'
import {makeRail} from '../../src/ride/rail.js'

const data=readFileSync('assets/aviator.wing')
const {joints}=JSON.parse(data.subarray(0,data.indexOf(10)))
const pose=joints.map(()=>new Matrix4())
const bones=Object.fromEntries(joints.map((name,i)=>[name,pose[i]]))
const rig=makeRig(bones)
const u=new Vector3(),v=new Vector3()
function attached(point,m,n){
  u.copy(point).applyMatrix4(m)
  v.copy(point).applyMatrix4(n)
  assert.ok(u.distanceTo(v)<1e-9)
}

test('the compact affine palette preserves skinned positions on a minimum-size WebGL 2 device',()=>{
  const rows=skinPalette(pose)
  assert.ok(rows.value.length/4+22<=256)
  const p=new Vector3(.788,1.252,-.134)
  for(let j=0;j<=42;j++){
    rig.animate({bell:.5,open:j/42,stroke:.713,angle:j,turn:Math.cos(j*2),time:j/20,wind:.83})
    rows.write()
    for(let i=0;i<pose.length;i++){
      u.copy(p).applyMatrix4(pose[i])
      for(let k=0;k<3;k++){
        const n=12*i+4*k,a=rows.value
        v.setComponent(k,p.x*a[n]+p.y*a[n+1]+p.z*a[n+2]+a[n+3])
      }
      assert.ok(u.distanceTo(v)<.000001)
    }
  }
})

test('lever pins stay fixed while the clasp and bell feather follow their controls',()=>{
  const button=new Vector3(.509,1.274,.147)
  for(let j=0;j<=180;j++){
    const time=j/63
    rig.animate({pressure:j/180,bell:Math.sin(Math.PI*j/180),turn:Math.cos(time*2.4),time})
    attached(button,bones.alula,bones.striker)
    for(const [i,{lever,pin}] of rig.hands.entries()){
      attached(pin,lever,bones.steer)
      attached(new Vector3(.858,1.127,.309*(i?1:-1)),lever,bones[i?'hookR':'hookL'])
    }
  }
})

test('opposing shoes close on the track of each rim without crossing it',()=>{
  const pad=new Vector3(),unsteer=new Matrix4()
  const last=Array(4).fill(1)
  for(let j=0;j<=100;j++){
    rig.animate({pressure:j/100,turn:Math.sin(.211*j)})
    unsteer.copy(bones.steer).invert()
    for(const [i,hand] of rig.hands.entries())for(const front of [false,true]){
      const {jaw,axle,center,up,tangent}=front?hand.front:hand.rear
      const s=i?1:-1
      attached(axle,jaw,front?bones.steer:bones.root)
      pad.copy(center).addScaledVector(up,.379).addScaledVector(tangent,front?.026:-.026)
      pad.z=.03*s
      pad.applyMatrix4(jaw)
      if(front)pad.applyMatrix4(unsteer)
      pad.sub(center)
      const gap=pad.z*s-.008-.014
      const k=2*i+Number(front)
      assert.ok(gap>=0&&gap<last[k])
      last[k]=gap
      if(j===100){
        assert.ok(Math.abs(Math.hypot(pad.x,pad.y)-.382)<.001)
        assert.ok(gap<.0001)
      }
    }
  }
})

test('the brake builds pressure, returns smoothly, and releases before a glide',()=>{
  const ride=motor(makeRail())
  const a=ride.state
  a.brake=true
  ride.step(1/60)
  assert.ok(a.pressure>0&&a.pressure<.4)
  for(let i=0;i<35;i++)ride.step(1/60)
  assert.ok(a.pressure>.99&&a.speed<8)
  rig.animate({...a,open:1})
  for(const hand of rig.hands)attached(new Vector3(.844,1.08,0),hand.lever,bones.steer)
  a.brake=false
  ride.step(1/60)
  assert.ok(a.pressure>.65&&a.pressure<.96)
  for(let i=0;i<22;i++)ride.step(1/60)
  assert.ok(a.pressure<.01)
})
