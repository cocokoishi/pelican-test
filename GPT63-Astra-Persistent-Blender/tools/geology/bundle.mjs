import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {MeshoptEncoder as codec,MeshoptSimplifier as reducer} from 'meshoptimizer'
await Promise.all([codec.ready,reducer.ready])
const parts=[],desc=[]
const names=['stack0','stack1','stack2','stack3','table0','table1',
  'isle0','isle1','isle2','spire','arch','boulder0','boulder1','boulder2']
for(const name of names){
  const data=read('.work/quarry/'+name+'.raw'),k=data.indexOf(10)
  const [label,n,tris,kind,goals]=JSON.parse(data.subarray(0,k))
  const buffer=data.buffer.slice(data.byteOffset+k+1,data.byteOffset+data.byteLength)
  const p=new Float32Array(buffer,0,n*8)
  const idx=new Uint32Array(buffer,n*32)
  const factor=kind===3?4096:kind===2?8192:14336
  if(idx.length!==tris*3||label!==name)throw Error(name)
  const [remap,count]=codec.reorderMesh(idx,true,true)
  const vertices=Buffer.alloc(count*12),positions=new Float32Array(count*3)
  for(let i=0;i<n;i++){
    const j=remap[i]
    if(j===0xffffffff)continue
    const out=j*12
    for(let c=0;c<3;c++){
      positions[3*j+c]=p[8*i+c]
      vertices.writeInt16LE(Math.round(factor*p[8*i+c]),out+c*2)
      vertices.writeInt8(Math.round(p[8*i+3+c]*127),out+6+c)
    }
    vertices[out+9]=Math.round(p[8*i+6]*255)
    vertices[out+10]=Math.round(p[8*i+7]*255)
  }
  const encoded=codec.encodeVertexBuffer(vertices,count,12)
  parts.push(encoded)
  const sets=[idx]
  for(const t of goals.slice(1)){
    const [simp]=reducer.simplify(idx,positions,3,3*t,.102,['Prune'])
    sets.push(simp)
  }
  const lods=sets.map(arr=>{
    const indices=codec.encodeIndexBuffer(new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),arr.length,4)
    parts.push(indices)
    return [arr.length,indices.length]
  })
  desc.push({name,kind,factor,count,bytes:encoded.length,lods})
  console.log(name,sets.map(a=>a.length/3).join(' / '))
}
const result=Buffer.concat([Buffer.from(JSON.stringify(desc)+'\n'),...parts])
write('assets/landforms.wing',result)
console.log('Outcrops packed into',Math.ceil(result.byteLength/1024),'KiB')
