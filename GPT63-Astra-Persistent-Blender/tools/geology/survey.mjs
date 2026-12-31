// Prepare the two open coastal photogrammetry meshes for WebGL. Positions
// keep millimetre-scale precision. Texture seams and the measured normals
// contribute to the simplification error, even for the sea reflection LOD.
import {readFileSync,existsSync,mkdirSync,writeFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {MeshoptEncoder as encode,MeshoptSimplifier as reduce} from 'meshoptimizer'
import {files} from '../optics/haven.mjs'

const reefs=process.argv.includes('--reef')
const folder='.work/geosurvey',out='assets/natural'
mkdirSync(folder,{recursive:true})
mkdirSync(out,{recursive:true})
function get(dir,name,spec){
  const file=resolve(dir,name)
  const url=new URL(spec.url)
  if(!file.startsWith(resolve(dir)+'/')||url.protocol!=='https:'||url.hostname!=='dl.polyhaven.org')
    throw Error('Unexpected survey source')
  mkdirSync(dirname(file),{recursive:true})
  if(!existsSync(file))execFileSync('curl',['-fLsS','--max-time','180','--retry','2','-o',file,spec.url])
  const bytes=readFileSync(file)
  if(bytes.length!==spec.size||createHash('md5').update(bytes).digest('hex')!==spec.md5)
    throw Error('Incomplete download '+file)
  return bytes
}
const decode=(path,N)=>execFileSync('ffmpeg',['-v','error','-i',path,'-vf','scale='+N+':'+N,
  '-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:N*N*4})
function packRGB(rgb,size,name,q){
  const path=out+'/'+name+'.webp'
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',size+'x'+size,
    '-i','-','-vcodec','libwebp','-q:v',q+'','-compression_level','5','-frames:v','1',path],{input:rgb})
  return statSync(path).size
}
function maps(name,key,dir){
  const fetch=(label,n)=>decode(dir+'/textures/'+name+'_'+label+'_2k.jpg',n)
  const size=reefs?1024:2048
  const base=fetch('diff',size),ao=fetch('arm',size)
  for(let k=0;k<base.length;k+=3){
    const accessibility=.58+.42*ao[k]/255
    for(let j=0;j<3;j++)base[k+j]=Math.round(base[k+j]*accessibility)
  }
  const shape=fetch('nor_gl',1024),orm=fetch('arm',1024)
  for(let k=0;k<shape.length;k+=3)shape[k+2]=orm[k+1]
  console.log(name,'albedo / relief',packRGB(base,size,key,88),packRGB(shape,1024,key+'-relief',90))
}
function octahedron(x,y,z){
  const n=1/(Math.abs(x)+Math.abs(y)+Math.abs(z))
  const a=x*n,b=y*n
  return z>=0?[a,b]:[(1-Math.abs(b))*(a>=0?1:-1),(1-Math.abs(a))*(b>=0?1:-1)]
}
await Promise.all([encode.ready,reduce.ready])
const scans=[],payload=[]
for(let i=0;i<2;i++){
  const name=reefs?['coast_rocks_03','coast_rocks_05'][i]:'coastal_cliff_0'+(i+1)
  const key=(reefs?'reef':'cliff')+(i+1)
  const dir=folder+'/'+name
  const cached=folder+'/'+name+'.json'
  const spec=(existsSync(cached)?JSON.parse(readFileSync(cached)):files(name)).gltf['2k'].gltf
  const mesh=JSON.parse(get(dir,name+'.gltf',spec))
  for(const [path,desc] of Object.entries(spec.include))get(dir,path,desc)
  const bin=readFileSync(dir+'/'+mesh.buffers[0].uri)
  function view(index){
    const a=mesh.accessors[index],b=mesh.bufferViews[a.bufferView]
    if(b.byteStride||a.sparse||a.componentType!==5126&&a.componentType!==5125)throw Error('Unknown glTF layout')
    const format=a.componentType===5126?Float32Array:Uint32Array
    return new format(bin.buffer,bin.byteOffset+(b.byteOffset||0)+(a.byteOffset||0),b.byteLength/4)
  }
  const {attributes,indices}=mesh.meshes[0].primitives[0]
  const {min,max}=mesh.accessors[attributes.POSITION]
  const p=view(attributes.POSITION),n=view(attributes.NORMAL),uv=view(attributes.TEXCOORD_0)
  const index=view(indices),attrs=new Float32Array(5*p.length/3)
  for(let v=0;v<p.length/3;v++){
    for(let c=0;c<3;c++)attrs[5*v+c]=n[3*v+c]
    attrs[5*v+3]=uv[2*v];attrs[5*v+4]=uv[2*v+1]
  }
  const counts=reefs?[56300,14500,3660,827]:i?[98000,21900,5300,1460]:[110000,24000,5800,1630]
  const reduced=(indices,goal)=>reduce.simplifyWithAttributes(indices,p,3,attrs,5,
    [.0013,.0013,.0013,.142,.142],null,goal*3,.226,['Prune'])[0]
  const detail=reduced(index,counts[0])
  const levels=[detail,...counts.slice(1).map(n=>reduced(detail,n))]
  const [remap,size]=encode.reorderMesh(detail,true,true)
  const v=Buffer.alloc(12*size)
  for(let j=0;j<remap.length;j++){
    if(remap[j]===0xffffffff)continue
    const b=remap[j]*12
    for(let c=0;c<3;c++){
      const t=(p[j*3+c]-min[c])/(max[c]-min[c])
      v.writeUInt16LE(Math.round(t*65535),b+2*c)
    }
    const [nx,ny]=octahedron(n[j*3],n[j*3+1],n[j*3+2])
    v.writeInt8(Math.round(nx*127),b+6);v.writeInt8(Math.round(ny*127),b+7)
    for(let c=0;c<2;c++)v.writeUInt16LE(Math.round(65535*uv[j*2+c]),b+8+c*2)
  }
  const packed=encode.encodeVertexBuffer(v,size,12)
  payload.push(packed)
  const lods=levels.map((idx,k)=>{
    const set=k?idx.map(x=>remap[x]):idx
    if(!set.every(x=>x<size))throw Error('Index outside bind mesh')
    const data=encode.encodeIndexBuffer(new Uint8Array(set.buffer,set.byteOffset,set.byteLength),set.length,4)
    payload.push(data)
    return [set.length,data.byteLength]
  })
  scans.push({name:key,min,max,size,total:packed.length,lods})
  console.log(name,size,'vertices',lods.map(l=>l[0]/3),'triangles')
  if(!process.argv.includes('--mesh'))maps(name,key,dir)
}
const buffer=Buffer.concat([Buffer.from(JSON.stringify(scans)+'\n'),...payload])
writeFileSync(out+(reefs?'/reefs.wing':'/headland.wing'),buffer)
console.log('Packed scans',buffer.length)
