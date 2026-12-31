import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeRail,frame} from '../../src/ride/rail.js'
import {aviation} from '../../src/world/aeronauts.js'
import {Craft} from '../../src/world/workshop.js'

// Bound every wind phase, including times that a boost or a pause may shift
// relative to the track. Compare with the complete frame, not just the knot.
test('wind and propeller envelopes leave space around the moving rail',()=>{
  const r=makeRail(),f=frame(),p=new Vector3()
  const paths=[]
  aviation({place(key,fn,anchor){
    if(key==='air screw')return // accounted for in the envelope below
    const hull=new Craft()
    fn(hull)
    const mesh=hull.geo()
    mesh.computeBoundingBox()
    const box=mesh.boundingBox
    const zeppelin=key==='sky liner'
    const fore=anchor.elements[12]===-10
    if(zeppelin)box.expandByPoint(new Vector3(-17.7,-8.11,-6.1)).expandByPoint(new Vector3(16.73,6.45,6.1))
    const t=zeppelin?(fore?.109:.048):.061
    const a=Math.max(Math.abs(box.min.x),Math.abs(box.max.x))
    const b=Math.max(Math.abs(box.min.y),Math.abs(box.max.y))
    const sx=b*Math.sin(t)+a*(1-Math.cos(t))
    const sy=a*Math.sin(t)+b*(1-Math.cos(t))
    const shift=zeppelin?fore?[56,1.6,4.9]:[23,2.37,7.2]:[4.23,2.11,3.2]
    box.expandByVector(new Vector3(shift[0]+sx,shift[1]+sy,shift[2]))
    paths.push({key,box,worldToLocal:anchor.clone().invert(),scale:anchor.getMaxScaleOnAxis()})
  }})
  assert.ok(paths.length>27)
  for(let s=0;s<r.length;s+=.5){
    r.at(s,f)
    for(const {key,box,worldToLocal,scale} of paths){
      p.copy(f.p).addScaledVector(f.y,1.29).applyMatrix4(worldToLocal)
      const d=box.distanceToPoint(p)*scale
      assert.ok(d>8.75,key+' by '+s+' at '+d)
    }
  }
})
