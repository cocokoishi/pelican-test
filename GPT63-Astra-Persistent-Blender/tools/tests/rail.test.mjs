import test from 'node:test'
import assert from 'node:assert/strict'
import {makeRail,frame} from '../../src/ride/rail.js'
import {knots} from '../../src/ride/course.js'

const rail=makeRail()
test('authored landmarks and the closing joint meet',()=>{
  rail.marks.forEach((s,i)=>{
    const a=rail.at(s)
    assert.ok(a.p.distanceTo(frame().p.fromArray(knots[i].p))<1e-6)
    assert.ok(a.x.dot(frame().p.fromArray(knots[i].t).normalize())>.999999)
  })
  for(const s of [-112,-.05,0,1,31.2,998,1e4]){
    assert.ok(rail.at(s).p.distanceTo(rail.at(s+rail.length).p)<1e-6)
    assert.ok(rail.at(s).q.angleTo(rail.at(s-rail.length).q)<1e-6)
  }
})

test('regular motion and continuous orientation through the loop and full roll',()=>{
  const a=frame(),b=frame()
  for(let s=0;s<rail.length;s+=.25){
    rail.at(s,a);rail.at(s+.25,b)
    assert.ok(Math.abs(a.p.distanceTo(b.p)-.25)<.001, 'spacing '+s)
    assert.ok(a.q.angleTo(b.q)<.025, 'rotation '+s)
    assert.ok(a.x.dot(b.x)>.9998,'bend '+s)
    assert.ok(a.p.y>1)
  }
  assert.ok(rail.at(rail.marks[18]).y.y<-.99)
  assert.ok(rail.at((rail.marks[32]+rail.marks[33])/2).y.y<-.98)
})
test('no intersections or near misses with a second section of track',()=>{
  const path=[]
  for(let s=0;s<rail.length;s+=2)path.push(rail.at(s).p)
  for(let i=0;i<path.length;i++){
    for(let j=i+8;j<Math.min(path.length,i+path.length-8);j++){
      assert.ok(path[i].distanceToSquared(path[j])>12**2)
    }
  }
})
