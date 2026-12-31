import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MeshoptDecoder} from 'meshoptimizer'
import {BufferAttribute,BufferGeometry,Matrix4} from 'three'
import {wire,wheelExposure} from '../../src/actor/spin.js'

const buffer=readFileSync('assets/aviator.wing')
const begin=buffer.indexOf(10)+1
const {size,vertexBytes,lods,materials,joints}=JSON.parse(buffer.subarray(0,begin))
const bytes=Buffer.alloc(size*20)
await MeshoptDecoder.ready
MeshoptDecoder.decodeVertexBuffer(bytes,size,20,buffer.subarray(begin,begin+vertexBytes))

test('the four rotating wire families meet all 56 real hub anchors and all ferrules',()=>{
  assert.equal(materials[40],'spoke')
  assert.equal(materials[41],'nipple')
  for(const [name,x] of [['front',.775],['rear',-.775]]){
    const id=joints.indexOf(name),tubes=[]
    for(let i=0;i<size*20;i+=20)if(bytes[i+6]===40&&bytes[i+7]===id){
      tubes.push([bytes.readInt16LE(i)*.0001-x,bytes.readInt16LE(i+2)*.0001-.46,bytes.readInt16LE(i+4)*.0001])
    }
    for(let j=0;j<28;j++)for(const end of [0,1]){
      const [u,v,w]=wire(j%4,end),a=Math.floor(j/4)*Math.PI*2/7
      const X=u*Math.cos(a)-v*Math.sin(a),Y=u*Math.sin(a)+v*Math.cos(a)
      const d=tubes.map(([x,y,z])=>Math.hypot(x-X,y-Y,z-w))
      assert.equal(d.filter(x=>Math.abs(x-.00165)<.000092).length,5)
    }
  }
})
test('a paused photo restores the full wire geometry at either moving detail level',()=>{
  const geometry=new BufferGeometry()
  const binding=new Uint8Array(size*4)
  for(let i=0;i<size;i++)binding[4*i+3]=bytes[20*i+6]
  geometry.setAttribute('binding',new BufferAttribute(binding,4))
  const bone={front:new Matrix4(),rear:new Matrix4()}
  const spin=wheelExposure({geometry,materials,bone},{mask:{value:1}})
  let pos=begin+vertexBytes
  for(const [count,length] of lods.slice(0,2)){
    const data=new Uint32Array(count)
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(data.buffer),count,4,buffer.subarray(pos,pos+length))
    pos+=length
    const full=new BufferAttribute(data,1)
    geometry.setIndex(full)
    spin.use(12,false)
    assert.ok(spin.mesh.visible&&geometry.index.count<count)
    assert.ok(geometry.index.array.every(i=>binding[4*i+3]!==40&&binding[4*i+3]!==41))
    const blurred=geometry.index
    geometry.setIndex(full)
    spin.use(49,false)
    assert.equal(geometry.index,blurred)
    geometry.setIndex(full)
    spin.use(49,true)
    assert.ok(!spin.mesh.visible&&geometry.index===full)
  }
})
