import {readFileSync,writeFileSync} from 'node:fs'
import {MeshoptEncoder as encoder,MeshoptSimplifier as simplify} from 'meshoptimizer'

await Promise.all([encoder.ready,simplify.ready])
const pod=process.argv.includes('--whale')
const plane=process.argv.includes('--plane')
const dolphin=process.argv.includes('--dolphin')
const subject=plane?'plane':pod?'whale':dolphin?'dolphin':'model'
const out={plane:'cirrus',whale:'humpback',dolphin:'surf',model:'aviator'}
const base='.work/'+subject
const model=JSON.parse(readFileSync(base+'.json','utf8'))
const bytes=readFileSync(base+'.raw')
const {count,triangles,joints,materials}=model
if(bytes.length!==count*20+triangles*12) throw Error('mesh layout mismatch')
const source=new Uint32Array(bytes.buffer,bytes.byteOffset+count*20,triangles*3)
const indices=source.slice()
const [remap,size]=encoder.reorderMesh(indices,true,true)
const vertices=new Uint8Array(size*20)
for(let i=0;i<count;i++)
  if(remap[i]!==0xffffffff)vertices.set(bytes.subarray(i*20,(i+1)*20),remap[i]*20)

function reduce(shadow){
  const output=[]
  for(const [name,start,n,first,faces] of model.groups){
    const pos=new Float32Array(n*3),attrs=new Float32Array(n*4)
    for(let i=0;i<n;i++){
      const offset=(start+i)*20
      for(let c=0;c<3;c++){
        pos[i*3+c]=bytes.readInt16LE(offset+c*2)*.0001
        attrs[i*4+c]=bytes.readInt8(offset+c+8)/127
      }
      attrs[i*4+3]=bytes[offset+11]/255
    }
    const local=source.subarray(first*3,(first+faces)*3).map(idx=>idx-start)
    let ratio=.323
    if(/spoke/.test(name))ratio=.65
    if(/wheel|tyre|diamond|fork|cockpit/.test(name))ratio=.45
    if(/scarf|silk/.test(name))ratio=.62
    if(/mandible|mantle|foot|neck|pouch/.test(name))ratio=.412
    if(pod)ratio=.264
    if(dolphin)ratio=.263
    if(plane)ratio=/pilot|engine|hinge/.test(name)?.137:.251
    const simple=subject==='model'?.113:.046
    const goal=3*Math.floor((shadow?simple:ratio)*faces)
    const [lod]=shadow?simplify.simplify(local,pos,3,goal,.014):
      simplify.simplifyWithAttributes(local,pos,3,attrs,4,[.016,.016,.016,.008],null,goal,.026)
    for(const i of lod)output.push(remap[i+start])
  }
  return Uint32Array.from(output)
}
const sets=[indices,reduce(false),reduce(true)]
const v=encoder.encodeVertexBuffer(vertices,size,20)
const indexBlocks=sets.map(arr=>encoder.encodeIndexBuffer(new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength),arr.length,4))
const lods=sets.map((arr,k)=>[arr.length,indexBlocks[k].byteLength])
const header=Buffer.from(JSON.stringify({size,triangles,joints,materials,vertexBytes:v.length,lods})+'\n')
const wing=Buffer.concat([header,v,...indexBlocks])
writeFileSync('assets/'+out[subject]+'.wing',wing)
console.log(size,'vertices. Triangle counts by LOD',sets.map(arr=>arr.length/3),Math.ceil(wing.length/1024),'KiB')
