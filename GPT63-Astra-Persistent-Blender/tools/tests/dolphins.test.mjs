import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {MeshoptDecoder} from 'meshoptimizer'
import {dolphinPasses} from '../../src/world/leaps.js'
import {leapFrame,rise,undulate} from '../../src/actor/breach.js'
import {makeRail} from '../../src/ride/rail.js'
import {coast} from '../../src/world/coast.js'
import {whitewater} from '../../src/world/whitewater.js'

const rail=makeRail(),passes=dolphinPasses(rail)
const data=readFileSync('assets/surf.wing'),end=data.indexOf(10)
const {size,joints,vertexBytes}=JSON.parse(data.subarray(0,end))
const matrices=joints.map(()=>new Matrix4())
const bone=Object.fromEntries(joints.map((name,i)=>[name,matrices[i]]))

test('each leap begins and ends at its wake and follows gravity in local time',()=>{
  assert.equal(passes.length,8)
  for(const [index,pass] of passes.entries()){
    assert.ok(Math.abs(pass.direction.length()-1)<1e-12)
    assert.equal(pass.contacts.length,2)
    for(const c of pass.contacts){
      assert.equal(c.index,index)
      const hit=rise(pass,c.s)
      assert.ok(hit.p.distanceTo(c.origin)<1e-10)
      assert.equal(hit.t,c.sign)
      const before=rise(pass,c.s-.1/c.step).p,after=rise(pass,c.s+.1/c.step).p
      assert.ok(Math.abs((after.y+before.y-2*hit.p.y)/.01+9.81)<1e-9)
      assert.ok(Math.sign(after.y-before.y)===-c.sign)
    }
    assert.equal(rise(pass,pass.middle).p.y,pass.height)
  }
})

test('vertebrae, flukes and both pectorals stay joined throughout every leap',()=>{
  assert.equal(joints.length,18)
  const v=new Vector3(),p=new Vector3(),f=leapFrame()
  function seam(a,b,x,y,z){
    v.set(x,y,z).applyMatrix4(bone[a])
    p.set(x,y,z).applyMatrix4(bone[b])
    assert.ok(v.distanceTo(p)<1e-12)
  }
  for(const pass of passes)for(let t=-1.39;t<=1.39;t+=.067){
    undulate(bone,rise(pass,pass.middle+t*pass.duration/2,f))
    let prev='root'
    for(let j=1;j<=14;j++){
      seam(prev,'lumbar'+j,.213-j*.11,.079-.132*j/14,0)
      prev='lumbar'+j
    }
    seam(prev,'fluke',-1.336,-.054,0)
    for(const side of [-1,1])seam('root','pectoral'+side,.571,-.099,.238*side)
    for(const m of matrices)assert.ok(Math.abs(m.determinant()-1)<1e-12)
  }
})

test('the dolphins keep separate arcs and leave room for the passing rider',()=>{
  for(const [i,pass] of passes.entries()){
    for(let t=-1.392;t<1.392;t+=.013){
      const s=pass.middle+t*pass.duration/2
      const f=rail.at(s),p=rise(pass,s).p
      assert.ok(p.distanceTo(f.p.addScaledVector(f.y,1.385))>8.5)
      for(const other of passes.slice(i+1)){
        const q=rise(other,s)
        if(Math.abs(q.t)<1.392)assert.ok(q.p.distanceTo(p)>5)
      }
    }
  }
})

test('the skinned surface clears the arch, track, moorings and swept hulls',async()=>{
  await MeshoptDecoder.ready
  const bytes=new Uint8Array(size*20),raw=new DataView(bytes.buffer)
  MeshoptDecoder.decodeVertexBuffer(bytes,size,20,data.subarray(end+1,end+1+vertexBytes))
  const pts=[],buoys=[],track=[]
  for(let i=0;i<size;i+=79){
    const k=i*20
    const p=new Vector3(raw.getInt16(k,true),raw.getInt16(k+2,true),raw.getInt16(k+4,true)).multiplyScalar(.0001)
    pts.push({p,a:matrices[bytes[k+7]],b:matrices[bytes[k+15]],w:bytes[k+16]/255})
  }
  const work={place(key,build,m){
    if(key==='buoy')buoys.push(new Vector3().setFromMatrixPosition(m))
  }}
  const rocks=coast(work,rail)
  for(let s=630;s<1340;s+=.5)track.push(rail.at(s).p)
  const v=new Vector3(),temp=new Vector3(),f=leapFrame()
  for(const pass of passes){
    for(let t=-1.392;t<1.392;t+=.035){
      const s=pass.middle+t*pass.duration*.5
      undulate(bone,rise(pass,s,f))
      const nearby=track.filter(q=>q.distanceToSquared(f.p)<81)
      const marks=buoys.filter(q=>q.distanceToSquared(f.p)<49)
      const hulls=work.fleet.filter(b=>Math.hypot(b.x-f.p.x,b.z-f.p.z)<b.scale*12+4)
      for(const [x,z,r] of rocks)assert.ok(Math.hypot(x-f.p.x,z-f.p.z)>1.26*r+3)
      for(const {p,a,b,w} of pts){
        v.copy(p).applyMatrix4(a).lerp(temp.copy(p).applyMatrix4(b),w).applyMatrix4(f.matrix)
        if(v.y< -1)continue
        for(const q of nearby)assert.ok(v.distanceToSquared(q)>3.2**2)
        for(const q of marks)assert.ok(Math.hypot(q.x-v.x,q.z-v.z,Math.max(0,v.y-2.1))>1.12)
        for(const {x,z,angle,scale} of hulls){
          const along=(v.x-x)*Math.cos(angle)-(v.z-z)*Math.sin(angle)
          const across=(v.x-x)*Math.sin(angle)+(v.z-z)*Math.cos(angle)
          // The whole mooring excursion, plus allowance for the lean of the mast.
          const dx=Math.abs(along)-10.91*scale
          const dz=Math.abs(across)-2.16*scale-.14*Math.max(0,v.y)
          assert.ok(Math.max(dx,dz)>.21,'boat near '+s)
        }
      }
    }
  }
})

test('splash history is reconstructed from the skeleton after a seek',()=>{
  const spray=whitewater({}, {},passes)
  function trails(s,lod){
    spray.update(s,lod,1080)
    const active=spray.group.children.filter(o=>o.visible&&o.material.defines.DRIPS)
    return active.map(o=>o.material.uniforms.trail.value.image.data.slice())
  }
  const first=trails(1215,0)
  assert.equal(first.length,3)
  const index=first[0]
  const p=new Vector3(1.43,-.117,0).applyMatrix4(rise(passes[5],1215).matrix)
  assert.ok(new Vector3().fromArray(index).distanceTo(p)<.00005)
  assert.ok(first.every(a=>a.every(Number.isFinite)))
  trails(796,0)
  assert.deepEqual(trails(1215,1),first)
})
