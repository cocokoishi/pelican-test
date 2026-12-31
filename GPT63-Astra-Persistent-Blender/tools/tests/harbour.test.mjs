import test from 'node:test'
import assert from 'node:assert/strict'
import {Matrix4,Vector3} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {Craft} from '../../src/world/workshop.js'
import {coast,fleet} from '../../src/world/coast.js'
import {hullSide,sailPoint,sloop,channelMark} from '../../src/world/yachts.js'

const rail=makeRail()
const near=new Craft(),far=new Craft(),tower=new Craft()
sloop(near,3)
sloop(far,1,false)
channelMark(tower)
const boats=[]
const world={place(key,build,anchor,limit,start,sway){
  if(key.startsWith('sailboat'))boats.push({anchor,sway})
}}
coast(world,rail)

test('both scales of the sloop and bell buoy have valid material and face ranges',()=>{
  for(const g of [near,far,tower]){
    assert.ok(g.points.every(Number.isFinite))
    assert.ok(g.norm.every(Number.isFinite))
    assert.ok(g.uv.every(Number.isFinite))
    assert.equal(g.points.length,g.norm.length)
    assert.equal(g.uv.length*2,g.dye.length)
    assert.equal(g.indices.length%3,0)
    assert.ok(g.indices.every(i=>i>=0&&3*i<g.points.length))
    for(let j=0;j<g.indices.length;j+=3){
      const [a,b,c]=g.indices.slice(j,j+3)
      assert.equal(g.dye[a*4+3],g.dye[b*4+3])
      assert.equal(g.dye[a*4+3],g.dye[c*4+3])
    }
  }
  assert.ok(far.indices.length<.32*near.indices.length)
  assert.equal(world.marks.length,12)
  assert.equal(boats.length,fleet.length)
})

test('port and starboard sheer lines match, and the head, foot and luff stay ordered',()=>{
  for(let i=0;i<=90;i++){
    const t=i/90
    const a=hullSide(t,1,-1),b=hullSide(t,1,1)
    assert.ok(a.y>.61&&a.z<0&&a.z===-b.z)
    assert.ok(a.x===b.x&&a.y===b.y)
    for(const jib of [true,false]){
      const luff=sailPoint(jib,0,t),leech=sailPoint(jib,1,t),mid=sailPoint(jib,.5,t)
      assert.ok(luff.x>mid.x&&mid.x>leech.x)
      assert.ok(mid.z>=(luff.z+leech.z)*.5-1e-9)
      assert.ok(mid.y>=1.5&&mid.y<12.2)
    }
  }
})

test('hull, shrouds and spars stay inside the clearance envelope as the boats pitch and heel',()=>{
  const m=new Matrix4(),p=new Vector3()
  for(const [j,{sway,anchor}] of boats.entries()){
    const [x,z,scale]=fleet[j]
    let radius=0
    for(let t=0;t<89;t+=.79){
      sway(m.copy(anchor),t)
      for(let k=0;k<near.points.length;k+=3*47){
        p.fromArray(near.points,k).applyMatrix4(m)
        radius=Math.max(radius,(p.x-x)**2+(p.z-z)**2)
      }
    }
    assert.ok(Math.sqrt(radius)<10.6*scale,'sloop '+j+' radius '+Math.sqrt(radius)/scale)
  }
})
