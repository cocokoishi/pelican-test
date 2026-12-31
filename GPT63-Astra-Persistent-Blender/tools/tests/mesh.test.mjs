import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
const data=readFileSync('assets/aviator.wing'),end=data.indexOf(10)
const {size,vertexBytes,lods,joints,materials}=JSON.parse(data.subarray(0,end))
const vertices=new Uint8Array(size*20)
await MeshoptDecoder.ready
MeshoptDecoder.decodeVertexBuffer(vertices,size,20,data.subarray(end+1,end+1+vertexBytes))

test('all three index blocks address the shared bind mesh',()=>{
  const used=new Set()
  for(let k=0;k<size;k++){
    const i=k*20
    assert.ok(vertices[i+6]<materials.length)
    assert.ok(vertices[i+7]<joints.length && vertices[i+15]<joints.length)
    used.add(vertices[i+7]); used.add(vertices[i+15])
  }
  assert.equal(used.size,joints.length)
  let i=end+1+vertexBytes
  for(const [n,bytes] of lods){
    const indices=new Uint32Array(n)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),n,4,data.subarray(i,i+bytes))
    assert.equal(n%3,0)
    assert.ok(indices.every(x=>x<size))
    let wrong=0
    for(let k=0;k<indices.length;k+=3){
      const a=vertices[20*indices[k]+6],b=vertices[20*indices[k+1]+6],c=vertices[20*indices[k+2]+6]
      if(a!==b||b!==c)wrong++
    }
    assert.equal(wrong,0,'a simplification incorrectly joined separate materials')
    i+=bytes
  }
  assert.equal(i,data.length)
})

test('steering and frame hardware clear both tyre volumes',async()=>{
  const {Matrix4,Vector3}=await import('three')
  const {makeRig}=await import('../../src/actor/rig.js')
  const bones=Object.fromEntries(joints.map(j=>[j,new Matrix4()]))
  const rig=makeRig(bones)
  const raw=new DataView(vertices.buffer)
  const primary=new Uint32Array(lods[0][0])
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(primary.buffer),primary.length,4,
    data.subarray(end+1+vertexBytes,end+1+vertexBytes+lods[0][1]))
  const frameIds=new Set(['root','steer','striker','leverL','leverR','frontJawR','frontJawL','rearJawL','rearJawR'].map(name=>joints.indexOf(name)))
  // The tyres are slightly flattened tori, in their own steering frame.
  // Bound all surfaces recursively. Every point within the triangle is at
  // most its longest edge away from the closest corner.
  const distance=p=>Math.hypot(Math.hypot(p.x,p.y)-.427,p.z)-.033
  function inspect(a,b,c,depth=0){
    const da=distance(a),db=distance(b),dc=distance(c)
    if(Math.min(da,db,dc)<.0001)return false
    const ab=a.distanceTo(b),bc=b.distanceTo(c),ca=c.distanceTo(a)
    const radius=Math.max(ab,bc,ca)
    if(radius<Math.max(da,db,dc)||radius<.0001)return true
    if(depth>27)return false
    if(ab===radius){
      const m=a.clone().lerp(b,.5)
      return inspect(a,m,c,depth+1)&&inspect(m,b,c,depth+1)
    }
    if(bc===radius)return inspect(b,c,a,depth)
    return inspect(c,a,b,depth)
  }
  const unsteer=new Matrix4(),w=new Vector3()
  for(const turn of [-1,0,1]){
    rig.animate({angle:turn*.8,turn,pressure:Math.abs(turn)})
    unsteer.copy(bones.steer).invert()
    for(const front of [false,true]){
      const v=new Array(size)
      for(let i=0;i<size;i++){
        const k=i*20,j=vertices[k+7]
        if(!frameIds.has(j))continue
        const p=new Vector3(raw.getInt16(k,true),raw.getInt16(k+2,true),raw.getInt16(k+4,true)).multiplyScalar(.0001)
        w.copy(p).applyMatrix4(bones[joints[vertices[k+15]]])
        p.applyMatrix4(bones[joints[j]]).lerp(w,vertices[k+16]/255)
        if(front)p.applyMatrix4(unsteer)
        p.x-=front?.775:-.775
        p.y-=.46
        p.z/=.929
        v[i]=p
      }
      for(let i=0;i<primary.length;i+=3){
        const a=v[primary[i]],b=v[primary[i+1]],c=v[primary[i+2]]
        if(!a||!b||!c)continue
        if(Math.min(a.z,b.z,c.z)>.034||Math.max(a.z,b.z,c.z)<-.034)continue
        if(!inspect(a,b,c))assert.fail('tyre contact near '+a.toArray().join(' / ')+' at turn '+turn)
      }
    }
  }
})
