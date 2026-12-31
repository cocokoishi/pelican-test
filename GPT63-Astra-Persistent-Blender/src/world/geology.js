import {BufferGeometry,BufferAttribute} from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'

// Decode the common atlas once. Indices of the three levels address the same
// quantised rock surface, including vertex accessibility and the turf mask.
export async function quarry(bytes){
  await MeshoptDecoder.ready
  const eol=bytes.indexOf(10)
  const catalog=JSON.parse(new TextDecoder().decode(bytes.subarray(0,eol)))
  let cursor=eol+1
  const read=n=>bytes.subarray(cursor,(cursor+=n))
  const mountains=new Map()
  for(const {name,kind,factor,count,bytes:total,lods} of catalog){
    const v=new Uint8Array(count*12)
    MeshoptDecoder.decodeVertexBuffer(v,count,12,read(total))
    const data=new DataView(v.buffer)
    const p=new Float32Array(3*count),norm=new Int8Array(count*3)
    const uv=new Uint8Array(count*2),dye=new Uint8Array(count*4)
    const chalk=kind===0||kind===1||kind===4
    const tint=chalk?[255,248,239,19]:[208,209,206,21]
    for(let i=0;i<count;i++){
      const k=12*i
      for(let c=0;c<3;c++){
        p[3*i+c]=data.getInt16(k+2*c,true)/factor
        norm[3*i+c]=data.getInt8(k+c+6)
      }
      uv[2*i]=v[k+9]
      uv[2*i+1]=v[k+10]
      dye.set(tint,i*4)
    }
    const attributes={position:new BufferAttribute(p,3),normal:new BufferAttribute(norm,3,true),
      uv:new BufferAttribute(uv,2,true),dye:new BufferAttribute(dye,4)}
    const levels=lods.map(([size,byteLength])=>{
      const index=new Uint16Array(size)
      MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer),size,2,read(byteLength))
      const g=new BufferGeometry()
      g.attributes={...attributes}
      g.setIndex(new BufferAttribute(index,1))
      g.computeBoundingSphere()
      g.computeBoundingBox()
      return g
    })
    mountains.set(name,levels)
  }
  if(cursor!==bytes.length)throw new Error('Truncated rock atlas')
  return mountains
}
export function landforms(world,catalog){
  world.tidelands=[]
  world.rock=(name,anchor,rad,limit=1450)=>{
    const levels=catalog.get(name)
    if(anchor.elements[13]<5)world.tidelands.push({g:levels[1],anchor})
    const small=name.startsWith('boulder')
    const near=small?6+5.17*rad:52+2.38*rad
    const middle=small?24+14.04*rad:184+8.6*rad
    const range=[0,Math.min(near,limit),Math.min(middle,limit),limit]
    for(let i=0;i<levels.length;i++)if(range[i+1]>range[i]){
      world.place('quarry-'+name+'-'+i,levels[i],anchor,range[i+1],range[i])
    }
  }
  world.outcrops=catalog
}
