import {execFileSync,spawnSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Triangle,Vector3,Ray} from 'three'
import {makeRail} from '../../src/ride/rail.js'
import {director} from '../../src/ride/director.js'
import {motor} from '../../src/ride/motor.js'
import {trestle} from '../../src/world/trestle.js'
import {viaduct} from '../../src/world/viaduct.js'
import {heightField} from '../../src/world/fjord.js'
import {crossings} from '../../src/ride/glide.js'
const rail=makeRail()
const ffmpeg=spawnSync('ffmpeg',['-version']).status===0
const skip=ffmpeg?false:'ffmpeg is needed to verify the coastal relief'
const grid=ffmpeg&&heightField(execFileSync('ffmpeg',['-v','error','-i','assets/terrain/fjord.webp','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:18000000}))
const beams=[]
const structure=ffmpeg&&trestle({place(name,g){
  g.computeBoundingBox()
  beams.push({name,g})
}},rail,grid)

test('the concrete arches, steel supports and landing pads are connected to the deck',{skip},()=>{
  assert.ok(beams.length>170)
  for(const {g} of beams){
    const {position,normal}=g.attributes
    assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
    assert.equal(position.count,normal.count)
    assert.ok(g.index.array.every(i=>i<position.count))
  }
  for(const {from,to} of crossings){
    assert.ok(structure.anchors.some(a=>a.s===from))
    assert.ok(structure.anchors.some(a=>a.s===to))
    assert.ok(structure.spans.every(([a,b])=>b<=from||a>=to))
  }
  for(const {p,s} of structure.anchors){
    const f=rail.at(s)
    assert.ok(p.distanceTo(f.p.clone().addScaledVector(f.y,-1.42))<.0001)
  }
})

test('the road surface ends exactly at each leap, at all three mesh levels',()=>{
  const deck=viaduct(rail,{})
  const f=new Vector3()
  for(const {geometry} of deck.mesh.children){
    const {position,uv}=geometry.attributes,idx=geometry.index.array
    const d=p=>uv.getX(p)
    assert.ok(position.array.every(Number.isFinite))
    for(let i=0;i<idx.length;i+=3){
      const s=(d(idx[i])+d(idx[i+1])+d(idx[i+2]))/3
      for(const {from,to} of crossings)assert.ok(s<=from+.0003||s>=to-.0003)
    }
    f.fromBufferAttribute(position,0)
    assert.ok(Number.isFinite(f.lengthSq()))
  }
})

test('bridge supports clear the moving bird and the optical axis in both orientations',{skip},()=>{
  // Hash each triangle once in the cells it intersects. Reject remote
  // geometry before doing a closest-point or ray/triangle test.
  const cells=new Map(),width=9,cell=n=>Math.floor(n/width),key=(x,y,z)=>x+2048*(y+2048*z)
  const box=new Box3(),tri=new Triangle()
  for(const {name,g} of beams){
    const v=g.attributes.position,idx=g.index.array
    for(let j=0;j<idx.length;j+=3){
      const a=tri.a.fromBufferAttribute(v,idx[j])
      const b=tri.b.fromBufferAttribute(v,idx[j+1])
      const c=tri.c.fromBufferAttribute(v,idx[j+2])
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
      const item={v,idx,j,name}
      for(let x=cell(box.min.x);x<=cell(box.max.x);x++)
        for(let y=cell(box.min.y);y<=cell(box.max.y);y++)
          for(let z=cell(box.min.z);z<=cell(box.max.z);z++){
            const id=key(x,y,z)
            if(!cells.has(id))cells.set(id,[])
            cells.get(id).push(item)
          }
    }
  }
  const cam=director(rail),ride=motor(rail)
  const q=new Vector3(),p=new Vector3(),delta=new Vector3()
  const ray=new Ray(),conflict=new Map()
  function visit(rect,fn){
    for(let x=cell(rect.min.x);x<=cell(rect.max.x);x++)
      for(let y=cell(rect.min.y);y<=cell(rect.max.y);y++)
        for(let z=cell(rect.min.z);z<=cell(rect.max.z);z++){
          const batch=cells.get(key(x,y,z))
          if(!batch)continue
          for(const {v,idx,j,name} of batch){
            if(conflict.has(name))continue
            const a=tri.a.fromBufferAttribute(v,idx[j])
            const b=tri.b.fromBufferAttribute(v,idx[j+1])
            const c=tri.c.fromBufferAttribute(v,idx[j+2])
            fn(a,b,c,name)
          }
        }
  }
  for(let s=0;s<rail.length;s+=.62){
    ride.seek(s)
    const f=ride.here
    p.copy(f.p).addScaledVector(f.y,1.356)
    box.min.copy(p).addScalar(-1.65);box.max.copy(p).addScalar(1.65)
    visit(box,(a,b,c,name)=>{
      const d=tri.closestPointToPoint(p,q).distanceTo(p)
      if(d<1.63)conflict.set(name,['body',Math.round(s*10)/10,d])
    })
    for(const aspect of [16/9,.452]){
      cam.cam.aspect=aspect
      for(let mode=0;mode<3;mode++){
        cam.reset();cam.input.mode=mode
        const eye=cam.update(ride.state,f,0).position
        ray.set(eye,delta.subVectors(p,eye).normalize())
        const dist=p.distanceToSquared(eye)
        box.makeEmpty().expandByPoint(p).expandByPoint(eye)
        visit(box,(a,b,c,name)=>{
          if(ray.intersectTriangle(a,b,c,false,q)&&q.distanceToSquared(eye)<dist)
            conflict.set(name,['camera '+mode,Math.round(s*10)/10,aspect])
        })
      }
    }
  }
  assert.deepEqual([...conflict],[])
})

test('floatplane wing envelopes avoid the deck bearings, arches and piers',{skip},async()=>{
  const {fly,routes}=await import('../../src/world/airmail.js')
  const tri=new Triangle(),away=new Vector3()
  for(const route of routes){
    for(let s=route.keys[0][0];s<route.keys.at(-1)[0];s+=.45){
      const {p}=fly(route,s,s/16)
      for(const {name,g} of beams){
        if(g.boundingBox.distanceToPoint(p)>6.5)continue
        const pos=g.attributes.position,idx=g.index.array
        for(let i=0;i<idx.length;i+=3){
          tri.a.fromBufferAttribute(pos,idx[i])
          tri.b.fromBufferAttribute(pos,idx[i+1])
          tri.c.fromBufferAttribute(pos,idx[i+2])
          if(tri.closestPointToPoint(p,away).distanceTo(p)<6.5)assert.fail(route.name+' at '+s+' near '+name)
        }
      }
    }
  }
})
