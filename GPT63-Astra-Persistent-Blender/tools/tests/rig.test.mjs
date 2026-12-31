import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Matrix4} from 'three'
import {makeRig} from '../../src/actor/rig.js'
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
  for(const {a,b,c} of rig.legs){
    assert.ok(Math.abs(a.distanceTo(b)-.504)<1e-6)
    assert.ok(Math.abs(c.distanceTo(b)-.504)<1e-6)
  }
  for(const m of Object.values(bones)){
   assert.ok(m.determinant()>.01 && m.elements.every(Number.isFinite))
  }
 }
})
