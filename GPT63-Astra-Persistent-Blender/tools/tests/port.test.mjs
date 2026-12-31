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

test('sloping lots leave enough room for the neighbouring foundations',async()=>{
  const {plan}=await import('../../src/world/hamlet.js')
  // Independent projection of every corner onto both local coordinate frames.
  const dot=(p,u,v)=>p[0]*u+p[1]*v
  function corners({x,z,w,d,u,v}){
    return [-.5,.5].flatMap(s=>[-.5,.5].map(t=>[x+w*s*u+d*t*v,z-w*s*v+d*t*u]))
  }
  function clear(a,b){
    const A=corners(a),B=corners(b)
    for(const {u,v} of [a,b]){
      for(const [x,z] of [[u,-v],[v,u]]){
        const left=A.map(q=>dot(q,x,z)),right=B.map(q=>dot(q,x,z))
        if(Math.min(...left)>Math.max(...right)||Math.min(...right)>Math.max(...left))return true
      }
    }
    return false
  }
  for(const [seed,kind] of [[1,'church'],[2,'mill'],[3,'lamp'],[5,'church'],[6,'mill'],[7,'lamp'],[18,'coast']]){
    const lots=plan(seed,kind)
    assert.ok(lots.length>=14)
    for(let i=0;i<lots.length;i++)for(let j=0;j<i;j++)assert.ok(clear(lots[i],lots[j]))
  }
})
