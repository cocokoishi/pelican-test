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
