import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Matrix4} from 'three'
import {MeshoptDecoder} from 'meshoptimizer'
import {makeRail} from '../../src/ride/rail.js'
import {castaway,passages,passage,swim} from '../../src/world/migration.js'
import {stroke} from '../../src/actor/cetacean.js'

const data=readFileSync('assets/humpback.wing')
const end=data.indexOf(10)
const {size,vertexBytes,joints}=JSON.parse(data.subarray(0,end))
const matrices=joints.map(()=>new Matrix4())
const bone=Object.fromEntries(joints.map((name,i)=>[name,matrices[i]]))
const rail=makeRail()
test('vertebrae and the roots of the fins keep contact through an entire beat',()=>{
  const delta=new Vector3(),next=new Vector3()
  function hinge(x,y,z,a,b){
    delta.set(x,y,z).applyMatrix4(bone[a])
    next.set(x,y,z).applyMatrix4(bone[b])
    assert.ok(delta.distanceTo(next)<1e-12)
  }
  for(let i=0;i<=60;i++){
    stroke(bone,i*.21,1,.31*Math.sin(i*.37))
    let prev='root'
    for(let j=1;j<=14;j++){
      hinge(.34-.1*j,0,0,prev,'back'+j)
      prev='back'+j
    }
    hinge(-1.16,-.025,0,prev,'fluke')
    for(const side of [-1,1]){
      prev='root'
      for(let n=0;n<6;n++){
        const u=n/5,k='fan'+side+'.'+n
        hinge(.506-.528*u,-.088-.124*u,side*(.207+u*.833333),prev,k)
        prev=k
      }
    }
    for(const m of matrices)assert.ok(Math.abs(m.determinant()-1)<1e-12)
  }
})

test('migration paths have a continuous tangent and clear the rider',()=>{
  const a=castaway(),b=castaway()
  for(const c of passages){
    for(const [s] of c.keys.slice(1,-1)){
      passage(c,s-1e-5,a)
      passage(c,s+1e-5,b)
      assert.ok(a.x.distanceTo(b.x)<1e-5)
    }
    for(let s=c.keys[0][0];s<c.keys.at(-1)[0];s+=2){
      passage(c,s,a)
      assert.ok(a.p.distanceTo(rail.at(s).p)>c.size*1.7+5)
      assert.ok(Math.abs(a.x.length()-1)<1e-10)
    }
  }
})

test('swept flukes and flippers clear the returning track on sampled strokes',async()=>{
  await MeshoptDecoder.ready
  const bytes=new Uint8Array(size*20),raw=new DataView(bytes.buffer)
  MeshoptDecoder.decodeVertexBuffer(bytes,size,20,data.subarray(end+1,end+1+vertexBytes))
  const pts=[],track=[]
  // Sample the entire surface, including all the small detached pieces.
  for(let i=0;i<size;i+=53){
    const k=i*20
    const p=new Vector3(raw.getInt16(k,true),raw.getInt16(k+2,true),raw.getInt16(k+4,true)).multiplyScalar(.0001)
    pts.push({p,a:matrices[bytes[k+7]],b:matrices[bytes[k+15]],w:bytes[k+16]/255})
  }
  for(let s=0;s<rail.length;s+=2)track.push(rail.at(s).p.clone())
  const a=new Vector3(),b=new Vector3(),local=castaway()
  for(const c of passages){
    const R=c.size*1.76+6
    let gap=Infinity,when
    for(let s=c.keys[0][0];s<c.keys.at(-1)[0];s+=3){
      swim(c,s,s/16.25,local)
      const near=track.filter(p=>p.distanceToSquared(local.p)<R*R)
      if(!near.length)continue
      for(let offset=0;offset<6;offset+=1.5){
        stroke(bone,local.phase+offset,local.power,local.bank)
        for(const point of pts){
          a.copy(point.p).applyMatrix4(point.a)
          b.copy(point.p).applyMatrix4(point.b)
          a.lerp(b,point.w).multiplyScalar(c.size).applyQuaternion(local.q).add(local.p)
          for(const q of near){
            const sq=a.distanceToSquared(q)
            if(sq<gap){gap=sq;when=s}
          }
        }
      }
    }
    assert.ok(gap>25,c.name+' comes within '+Math.sqrt(gap).toFixed(2)+' m of the track at '+when)
  }
})
