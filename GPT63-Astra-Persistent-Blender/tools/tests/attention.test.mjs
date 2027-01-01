import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3,Matrix4} from 'three'
import {readFileSync} from 'node:fs'
import {gapePivot} from '../../src/actor/skull.js'
import {makeRig} from '../../src/actor/rig.js'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {glances} from '../../src/ride/attention.js'

const rail=makeRail()
const ride=motor(rail)
const data=readFileSync('assets/aviator.wing')
const {joints}=JSON.parse(data.subarray(0,data.indexOf(10)))
const bones=Object.fromEntries(joints.map(k=>[k,new Matrix4()]))
const rig=makeRig(bones)
function reaction(a){
  return [a.tracking*a.look,a.tracking*a.chin,a.eyeYaw,a.eyeLift,a.gape]
}

test('gaze leads the neck and returns to the track between encounters',()=>{
  const a=ride.state
  ride.seek(glances[0][0]-.35)
  assert.equal(a.tracking,0)
  assert.ok(Math.abs(a.eyeYaw)>.001)
  ride.seek(805)
  assert.ok(a.tracking>.82&&a.look<-.36)
  ride.seek(1220)
  assert.ok(a.chin>.064&&a.eyeLift>.019&&a.gape>.57)
  ride.seek(2638)
  assert.ok(a.tracking>.75&&a.look>.19&&a.open>.9)
  ride.seek(2730)
  assert.deepEqual(reaction(a),[0,0,0,0,0])
  ride.seek(5351)
  assert.ok(a.tracking>.71&&a.chin>.196)
})

test('the head, eyes and lower bill vary continuously and can be reconstructed after a seek',()=>{
  const a=ride.state,prev=[0,0,0,0,0],limits=[.091,.034,.036,.018,.12]
  for(let s=0;s<rail.length;s+=.217){
    ride.seek(s)
    const v=reaction(a)
    for(let k=0;k<prev.length;k++){
      assert.ok(Math.abs(v[k]-prev[k])<=limits[k]*.217)
      prev[k]=v[k]
    }
  }
  for(const [first,on,off] of glances){
    const s=(on+off)*.5
    ride.seek(s)
    rig.animate(a)
    const copies=['head','irisR','irisL','pouch'].map(k=>[k,bones[k].clone()])
    ride.seek(first-77)
    rig.animate(a)
    ride.seek(s)
    rig.animate(a)
    for(const [k,m] of copies)assert.ok(bones[k].equals(m))
    const root=new Vector3(...gapePivot)
    assert.ok(root.clone().applyMatrix4(bones.head).distanceTo(root.applyMatrix4(bones.pouch))<1e-8)
  }
})
