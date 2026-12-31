import {conservatory} from '../../src/world/wintergarden.js'
import {glazing} from '../../src/world/glasshouse.js'
import {tidalBridge} from '../../src/world/arcade.js'
import {caldera} from '../../src/world/caldera.js'
import {Craft} from '../../src/world/workshop.js'
import {cataracts} from '../../src/world/cataracts.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Vector3,Triangle} from 'three'
import {coast} from '../../src/world/coast.js'
import {port} from '../../src/world/port.js'
import {quarry,landforms} from '../../src/world/geology.js'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'

const catalog=await quarry(readFileSync('assets/landforms.wing'))
test('each outcrop has three valid levels sharing one set of normals',()=>{
  assert.equal(catalog.size,14)
  for(const [name,levels] of catalog){
    const count=levels[0].attributes.position.count
    assert.equal(levels.length,3)
    for(const {attributes:attrs,index} of levels){
      assert.ok(index.array.every(i=>i<count),name)
      assert.equal(attrs.normal.count,count)
      assert.ok(attrs.position.array.every(Number.isFinite))
    }
    assert.ok(levels[0].index.count>levels[1].index.count&&levels[1].index.count>levels[2].index.count)
  }
})

// Test the exported triangles. Each cell contains all camera or rider samples
// whose safety sphere overlaps it. The extra ring around a half-metre sample
// closes the gap between successive positions.
test('rock faces clear the swept rider and the cameras in either orientation',()=>{
  const rail=makeRail(),ride=motor(rail),lens=director(rail)
  const rocks=[]
  const world={plant(){},tree(){},place(key,g,anchor,far,near){
    if(!near&&key.startsWith('quarry-'))rocks.push({key,g,anchor})
    if(key.startsWith('arcade ')||key.startsWith('arrival clock')||key.startsWith('needle ')||key.startsWith('prisms')||key==='pilot lamp'||key==='fretwork'||key==='tide nave'||key.startsWith('lattice ')){
      const b=new Craft()
      g(b)
      const solid=b.geo()
      solid.computeBoundingBox()
      rocks.push({key,g:solid,anchor})
    }
  }}
  landforms(world,catalog)
  port(world)
  coast(world,rail)
  caldera(world,{})
  tidalBridge(world,rail,{})
  const window=glazing({},conservatory(world,rail))
  window.geometry.computeBoundingBox()
  window.updateMatrix()
  rocks.push({key:'roof panes',g:window.geometry,anchor:window.matrix})
  const falls=cataracts(world,{})
  for(const mesh of falls.children){
    mesh.updateMatrix()
    rocks.push({key:'waterfall',anchor:mesh.matrix,g:mesh.geometry})
  }
  const grid=new Map()
  const cell=x=>Math.floor(x/9)
  const id=(x,y,z)=>x+4096*(y+1024*z)
  function add(p,r,tag){
    const entry={p:p.clone(),r,tag}
    for(let i=cell(p.x-r);i<=cell(p.x+r);i++)
      for(let j=cell(p.y-r);j<=cell(p.y+r);j++)
        for(let k=cell(p.z-r);k<=cell(p.z+r);k++){
          const key=id(i,j,k)
          if(!grid.has(key))grid.set(key,[])
          grid.get(key).push(entry)
        }
  }
  const v=new Vector3()
  for(let s=0;s<rail.length;s+=.5){
    ride.seek(s)
    const f=ride.here
    add(v.copy(f.p).addScaledVector(f.y,1.34),2.17,'rider '+s)
    const inversion=s>3705&&s<3975
    for(const aspect of inversion?[16/9,390/844,.374]:[16/9,390/844]){
      lens.cam.aspect=aspect
      for(let mode=0;mode<(inversion?4:3);mode++){
        ride.state.mild=mode===3
        lens.input.mode=mode%3
        lens.reset()
        add(lens.update(ride.state,f,0).position,.851,'view '+mode+' at '+s+' ('+aspect.toFixed(2)+')')
      }
    }
  }
  const tri=new Triangle(),box=new Box3(),area=new Box3(),bad=new Map()
  function visit(rect,fn){
    for(let x=cell(rect.min.x);x<=cell(rect.max.x);x++)
      for(let y=cell(rect.min.y);y<=cell(rect.max.y);y++)
        for(let z=cell(rect.min.z);z<=cell(rect.max.z);z++){
          const bucket=grid.get(id(x,y,z))
          if(bucket&&fn(bucket))return true
        }
    return false
  }
  let checked=0
  for(const {key,g,anchor} of rocks){
    if(!visit(area.copy(g.boundingBox).applyMatrix4(anchor),()=>true))continue
    checked++
    const pos=g.attributes.position,idx=g.index.array
    const label=key+' '+new Vector3().setFromMatrixPosition(anchor).toArray().map(Math.round).join('/')
    for(let i=0;i<idx.length;i+=3){
      tri.a.fromBufferAttribute(pos,idx[i]).applyMatrix4(anchor)
      tri.b.fromBufferAttribute(pos,idx[i+1]).applyMatrix4(anchor)
      tri.c.fromBufferAttribute(pos,idx[i+2]).applyMatrix4(anchor)
      box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
      visit(box,b=>{
        for(const {p,r,tag} of b){
          if(box.distanceToPoint(p)>=r)continue
          const d=tri.closestPointToPoint(p,v).distanceTo(p)
          if(d<r&&(!bad.has(label)||bad.get(label).d>d))bad.set(label,{tag,d})
        }
      })
    }
  }
  assert.ok(checked>=2)
  assert.deepEqual([...bad],[])
})
