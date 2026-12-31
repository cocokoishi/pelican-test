import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Matrix4} from 'three'
import {makeRig,limbLengths} from '../../src/actor/rig.js'
const bytes=readFileSync('assets/aviator.wing')
const meta=JSON.parse(bytes.subarray(0,bytes.indexOf(10)))
const bones=Object.fromEntries(meta.joints.map(j=>[j,new Matrix4()]))
const rig=makeRig(bones)
test('pedal spindles stay on the crank as each foot rolls',()=>{
 const c=new Vector3(-.118,.428,0)
 const near=new Vector3(.195*Math.cos(-.24),.195*Math.sin(-.24),.157)
 for(let i=0;i<720;i++){
  const angle=2*Math.PI*i/720
  rig.animate({time:i/29,angle})
  for(let side of ['L','R']){
    const p=near.clone().multiplyScalar(side==='R'?1:-1).add(c)
    assert.ok(p.clone().applyMatrix4(bones.crank).distanceTo(p.applyMatrix4(bones['pedal'+side]))<1e-7)
  }
 }
})
test('no torn joints or singular skinning poses during exertion',()=>{
 for(let i=0;i<3000;i++){
  const t=i*.057
  rig.animate({time:t,angle:-t*9.67,wind:1,effort:.5+.5*Math.cos(t*.4),
    turn:Math.sin(t),bank:t,pitch:Math.cos(t*.67),distance:32*t,bump:Math.sin(t*3.1)})
  for(const {a,joint,b,c} of rig.legs){
    assert.ok(Math.abs(a.distanceTo(joint)-limbLengths[0])<1e-6)
    assert.ok(Math.abs(joint.distanceTo(b)-limbLengths[1])<1e-6)
    assert.ok(Math.abs(c.distanceTo(b)-limbLengths[2])<1e-6)
  }
  for(const m of Object.values(bones)){
   assert.ok(m.determinant()>.01 && m.elements.every(Number.isFinite))
  }
 }
})

test('the concealed knee and ankle stay on opposite sides of the bend',()=>{
  const hip=new Vector3(),offset=new Vector3(),lower=new Vector3()
  const last=[new Vector3(),new Vector3()]
  for(let j=0;j<1441;j++){
    rig.animate({time:j/720,angle:-2*Math.PI*j/720,wind:.789,turn:Math.sin(j/540),effort:.962})
    for(const [i,{a,joint,b,c}] of rig.legs.entries()){
      hip.subVectors(c,a)
      offset.subVectors(joint,a)
      assert.ok(hip.x*offset.y-hip.y*offset.x>0)
      lower.subVectors(c,joint)
      offset.subVectors(b,joint)
      assert.ok(lower.x*offset.y-lower.y*offset.x<0)
      if(j>0)assert.ok(last[i].distanceTo(b)<.013)
      last[i].copy(b)
    }
  }
})
