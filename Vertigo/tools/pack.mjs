import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptEncoder as encoder} from 'meshoptimizer'
await encoder.ready
const model=JSON.parse(readFileSync('.work/model.json','utf8'))
const bytes=readFileSync('.work/model.raw')
const {count,triangles,joints,materials}=model
if(bytes.length!==count*20+triangles*12) throw Error('mesh layout mismatch')
const indices=new Uint32Array(bytes.buffer,bytes.byteOffset+count*20,triangles*3)
const [remap,size]=encoder.reorderMesh(indices,true,true)
const vertices=new Uint8Array(size*20)
for(let i=0;i<count;i++)
  if(remap[i]!==0xffffffff)vertices.set(bytes.subarray(i*20,(i+1)*20),remap[i]*20)
const v=encoder.encodeVertexBuffer(vertices,size,20)
const i=encoder.encodeIndexBuffer(new Uint8Array(indices.buffer,indices.byteOffset,indices.byteLength),triangles*3,4)
const header=Buffer.from(JSON.stringify({size,triangles,joints,materials,vertexBytes:v.length})+'\n')
const wing=Buffer.concat([header,v,i])
writeFileSync('assets/aviator.wing',wing)
console.log(size,'vertices and',triangles,'triangles in',Math.ceil(wing.length/1024),'KiB')
