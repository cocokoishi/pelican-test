import {decodeSurveys,installReefs,littoral} from '../../src/world/scans.js'
import {heightField} from '../../src/world/fjord.js'
import {execFileSync,spawnSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Vector3,Triangle} from 'three'
import {coast} from '../../src/world/coast.js'
import {makeRail} from '../../src/ride/rail.js'
import {motor} from '../../src/ride/motor.js'
import {director} from '../../src/ride/director.js'
const shore=await decodeSurveys(readFileSync('assets/natural/headland.wing'))
const reef=await decodeSurveys(readFileSync('assets/natural/reefs.wing'))
const hasDecoder=spawnSync('ffmpeg',['-version']).status===0
const gridHeights=hasDecoder&&heightField(execFileSync('ffmpeg',['-v','error','-i','assets/terrain/fjord.webp','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:18000000}))

test('the four coastal scans share measured normals and UVs across four levels',()=>{
  assert.equal(shore.length,2)
  assert.equal(reef.length,2)
  for(const {size,uv,index,p,n} of [...shore,...reef]){
    assert.equal(index.length,4)
    assert.equal(uv.count,size)
    assert.equal(p.length,size*3)
    assert.equal(n.length,size*3)
    for(let k=0;k<index.length;k++){
      assert.ok(index[k].array.every(i=>i<size))
      if(k)assert.ok(index[k].count<index[k-1].count*.42)
    }
    for(let i=0;i<size;i+=113)assert.ok(Math.abs(Math.hypot(...n.subarray(i*3,i*3+3))-1)<1e-5)
  }
})

test('the section used for breaking waves includes both decks of the reefs and cliff bases',{skip:!hasDecoder},()=>{
  const sea={place(){}}
  installReefs(sea,reef)
  littoral(sea,gridHeights,shore)
  const cliffs=sea.tidelands.length
  assert.ok(cliffs>2)
  coast(sea,makeRail())
  assert.ok(sea.tidelands.length>140+cliffs)
  for(const {g,anchor} of sea.tidelands){
    const box=g.boundingBox.clone().applyMatrix4(anchor)
    assert.ok(box.min.y<=.03&&box.max.y>0)
  }
})

// Test the exported triangles. Each cell contains all camera or rider samples
// whose clearance sphere overlaps it.
test('rock faces clear the swept rider and the cameras in either orientation',{skip:!hasDecoder},()=>{
  const rail=makeRail(),ride=motor(rail),lens=director(rail)
  const rocks=[]
  const world={place(key,g,anchor,far,near){
    if(!near&&g.isBufferGeometry)rocks.push({key,g,anchor})
  }}
  installReefs(world,reef)
  littoral(world,gridHeights,shore)
  coast(world,rail)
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
  assert.ok(rocks.length>164)
  let checked=0
  for(const {key,g,anchor} of rocks){
    if(!visit(area.copy(g.boundingBox).applyMatrix4(anchor).expandByScalar(31),()=>true))continue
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
