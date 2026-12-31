import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {conservatory} from '../../src/world/wintergarden.js'
import {glazing} from '../../src/world/glasshouse.js'
import {workshop} from '../../src/world/workshop.js'
import {stationClock} from '../../src/world/station-clock.js'
import {winterFrame} from '../../src/ride/arrival.js'
import {routes,fly} from '../../src/world/airmail.js'

const r=makeRail()
const frame=winterFrame(r)
test('the ironwork, roof and both galleries have valid geometry at each level',()=>{
  const w=workshop({})
  const anchor=conservatory(w,r)
  const panes=glazing({},anchor)
  w.build()
  const meshes=[panes,...w.group.children]
  let n=0
  for(const {geometry:g} of meshes){
    const count=g.attributes.position.count
    for(const attr of Object.values(g.attributes)){
      assert.ok(attr.array.every(Number.isFinite))
      assert.equal(attr.count,count)
    }
    assert.ok(g.index.count%3===0&&g.index.array.every(v=>v>=0&&v<count))
    n+=count
  }
  assert.ok(n>60000)
})
test('all three hands hold their pivots while turning at the correct rates',()=>{
  const center=new Vector3(),tip=new Vector3()
  const items=[]
  stationClock({place:(key,make,anchor,far,near,drift)=>{
    if(drift)items.push([anchor,drift])
  }},frame)
  assert.equal(items.length,3)
  for(let i=0;i<items.length;i++){
    const [m,drift]=items[i]
    center.setFromMatrixPosition(m)
    const t=[43200,3600,60][i]
    const a=drift(m.clone(),419)
    const b=drift(m.clone(),419+t*.25)
    assert.ok(center.distanceTo(tip.setFromMatrixPosition(b))<1.e-8)
    const axis=new Vector3(0,1,0).transformDirection(a)
    assert.ok(Math.abs(tip.set(0,1,0).transformDirection(b).dot(axis))<1.e-8)
  }
})
test('both mail pilots pass outside the station structure and weather vanes',()=>{
  const inverse=frame.clone().invert(),u=new Vector3()
  for(const route of routes){
    for(let s=route.keys[0][0];s<=route.keys.at(-1)[0];s+=.5){
      u.copy(fly(route,s,0).p).applyMatrix4(inverse)
      assert.ok(Math.abs(u.x)>43||Math.abs(u.z)>34||Math.abs(u.y)>57,'pilot at '+s)
    }
  }
})
