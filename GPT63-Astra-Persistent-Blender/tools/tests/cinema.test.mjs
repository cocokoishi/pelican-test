import test from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {storyboard} from '../cinema/plan.mjs'
import {selected,validFrame} from '../cinema/frames.mjs'

const {frames,order,fps}=storyboard()
const rail=makeRail()

test('the short covers the whole route in order, with no discontinuity at the repeat',()=>{
  assert.equal(frames.length,63*24)
  assert.deepEqual([...new Set(order.map(s=>s.chapter))],[0,1,2,3,4,5])
  const cuts=order.map(s=>s.first).slice(1)
  for(let i=0;i<frames.length;i++){
    const sample=frames[i],prev=frames[(i-1+frames.length)%frames.length]
    const {a,eye,rotation,fov}=sample
    assert.equal(rail.actAt(a.s),sample.chapter)
    assert.ok(eye.every(Number.isFinite)&&rotation.every(Number.isFinite))
    assert.ok(fov>17&&fov<98&&a.speed>7&&a.speed<67)
    if(i>0)assert.ok(a.s>prev.a.s)
    if(cuts.includes(i))continue
    assert.ok(Math.abs(a.time-prev.a.time-1/fps)<1e-6)
    const shift=new Vector3().fromArray(eye).distanceTo(new Vector3().fromArray(prev.eye))
    assert.ok(shift<5.2,'camera jumps between '+(i-1)+' and '+i)
    const turn=new Quaternion().fromArray(rotation).angleTo(new Quaternion().fromArray(prev.rotation))
    assert.ok(turn<.191,'camera rotation at '+i)
    assert.ok(Math.abs(fov-prev.fov)<3)
  }
  for(const s of [804,1209,1906,2635,2723,3839,4170,4640,5028,5415]){
    assert.ok(frames.some(q=>Math.abs(q.a.s-s)<1.32))
  }
})

test('a render queue admits names and stepped ranges without duplicate work',()=>{
  assert.deepEqual(selected(order,['20','20-22','21-26:2']),[20,21,22,23,25])
  assert.deepEqual(selected(order,['all']),frames.map((_,i)=>i))
  assert.equal(selected(order,['proofs']).length,order.length)
  assert.equal(selected(order,['moon','moon','lanterns']).length,132)
  for(const bad of ['-2','nope','4200','12-4','2-3:0'])assert.throws(()=>selected(order,[bad]))
})

test('partial renders cannot be mistaken for a frame of the right dimensions',()=>{
  const b=Buffer.alloc(1024)
  const raster={width:1280,height:720}
  b.writeUInt16BE(0xffd8)
  b.writeUInt16BE(0xffe0,2)
  b.writeUInt16BE(16,4)
  b.writeUInt16BE(0xffc0,20)
  b.writeUInt16BE(17,22)
  b.writeUInt16BE(raster.height,25)
  b.writeUInt16BE(raster.width,27)
  assert.equal(validFrame(b,raster),false)
  b.writeUInt16BE(0xffd9,1022)
  assert.equal(validFrame(b,raster),true)
  assert.equal(validFrame(b,{width:960,height:540}),false)
  assert.equal(validFrame(b.subarray(0,-10),raster),false)
})
