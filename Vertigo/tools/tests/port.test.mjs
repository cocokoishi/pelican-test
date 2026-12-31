import test from 'node:test'
import assert from 'node:assert/strict'
import {makeRail,frame} from '../../src/ride/rail.js'
import {ports} from '../../src/world/port.js'
import {Craft} from '../../src/world/workshop.js'
import {settlement} from '../../src/world/port.js'

test('the rider and cameras can clear the floating islands',()=>{
  const r=makeRail(),f=frame()
  for(let i=0;i<r.length;i+=1){
    const {p}=r.at(i,f)
    for(const [x,y,z,w] of ports){
      if(p.y>y+w*42+5||p.y<y-w*49-5)continue
      assert.ok(Math.hypot(p.x-x,p.z-z)>23*w+9,'island by '+i)
    }
  }
})
test('all the port prototypes have a valid mesh at both distances',()=>{
  for(const [i,type] of ['lamp','mill','church','rock'].entries()){
    for(const detail of [false,true]){
      const b=new Craft()
      settlement(b,i,detail,type)
      const geo=b.geo()
      assert.ok(Number.isFinite(geo.boundingSphere.radius))
      assert.ok(geo.attributes.position.count===geo.attributes.dye.count)
      assert.ok(geo.attributes.normal.array.every(Number.isFinite))
    }
  }
})
