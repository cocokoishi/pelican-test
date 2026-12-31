import {BufferGeometry,BufferAttribute,Matrix4} from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import packed from '../../assets/aviator.wing'

// The rest mesh is quantized to tenths of a millimetre. All surfaces share
// one articulated draw, including the bicycle, goggles and silk streamers.
export async function unpack(bytes=packed){
  await MeshoptDecoder.ready
  const end=bytes.indexOf(10)
  const {size,triangles,joints,materials,vertexBytes}=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)))
  const verts=new Uint8Array(size*20), indices=new Uint32Array(triangles*3)
  MeshoptDecoder.decodeVertexBuffer(verts,size,20,bytes.subarray(end+1,end+1+vertexBytes))
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer),indices.length,4,bytes.subarray(end+1+vertexBytes))
  const buffer=new DataView(verts.buffer)
  const pos=new Float32Array(size*3),norm=new Int8Array(size*3),pigment=new Uint8Array(size*4)
  const skin=new Uint8Array(size*4),uv=new Uint8Array(size*2)
  for(let i=0;i<size;i++){
    const k=i*20
    for(let a=0;a<3;a++){
      pos[i*3+a]=buffer.getInt16(k+2*a,true)*.0001
      norm[i*3+a]=buffer.getInt8(k+8+a)
      pigment[i*4+a]=verts[k+12+a]
    }
    pigment[i*4+3]=verts[k+11]
    skin[i*4]=verts[k+7];skin[i*4+1]=verts[k+15];skin[i*4+2]=verts[k+16];skin[i*4+3]=verts[k+6]
    uv[i*2]=verts[k+17];uv[i*2+1]=verts[k+18]
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(pos,3))
  geometry.setAttribute('normal',new BufferAttribute(norm,3,true))
  geometry.setAttribute('pigment',new BufferAttribute(pigment,4,true))
  geometry.setAttribute('binding',new BufferAttribute(skin,4))
  geometry.setAttribute('uv',new BufferAttribute(uv,2,true))
  geometry.setIndex(new BufferAttribute(indices,1))
  const palette=joints.map(()=>new Matrix4())
  const bone=Object.fromEntries(joints.map((name,i)=>[name,palette[i]]))
  return {geometry,materials,palette,bone}
}
