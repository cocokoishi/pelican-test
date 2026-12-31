// Share vertex storage and shader programs across articulated actors.
// Each individual owns its pose and surface uniforms, so animation can
// diverge without copying a large mesh or rebuilding its shadow geometry.
import {BufferGeometry,DoubleSide,Matrix4,Mesh,ShaderMaterial} from 'three'
import {unpack} from './load.js'

const pose=`
attribute vec4 binding;
uniform mat4 joints[JOINT_COUNT];
mat4 skin(){
  mat4 a=joints[int(binding.x)],b=joints[int(binding.y)];
  return a+(b-a)*(binding.z/255.);
}
`
const vertexShader=pose+`
attribute vec4 pigment;
centroid varying vec3 rest,normalAt,localNormal,world;
centroid varying vec4 dye;
centroid varying vec2 grain;
flat varying int part;
void main(){
  mat4 s=modelMatrix*skin();
  rest=position;
  localNormal=normal;
  normalAt=mat3(s)*normal;
  dye=pigment;
  grain=uv;
  part=int(binding.w);
  vec4 p=s*vec4(position,1.);
  world=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
export async function ensemble(u,asset,fragmentShader,radius,doubleSided=false){
  const pack=await unpack(asset)
  const levels=[0,1,2].map(i=>{
    pack.detail(i)
    const geometry=new BufferGeometry()
    geometry.attributes={...pack.geometry.attributes}
    geometry.setIndex(pack.geometry.index)
    geometry.computeBoundingSphere()
    geometry.boundingSphere.radius=Math.max(radius,geometry.boundingSphere.radius)
    return geometry
  })
  const defines={JOINT_COUNT:pack.palette.length}
  const names=Object.keys(pack.bone)
  return (size,custom={})=>{
    const joints=names.map(()=>new Matrix4())
    const bone=Object.fromEntries(names.map((name,i)=>[name,joints[i]]))
    const uniforms={...u,...custom,joints:{value:joints},unitLength:{value:size}}
    const material=new ShaderMaterial({uniforms,defines,vertexShader,fragmentShader})
    if(doubleSided)material.side=DoubleSide
    const mesh=new Mesh(levels[0],material)
    mesh.scale.setScalar(size)
    const depth=new ShaderMaterial({defines,uniforms:{joints:uniforms.joints},
      vertexShader:pose+`
        void main(){gl_Position=projectionMatrix*modelViewMatrix*skin()*vec4(position,1.);}`,
      fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:DoubleSide})
    const shadow=new Mesh(levels[2],depth)
    shadow.matrixAutoUpdate=false
    shadow.matrix=mesh.matrix
    function detail(lod){
      mesh.geometry=levels[lod]
      mesh.updateMatrix()
      shadow.matrixWorldNeedsUpdate=true
    }
    return {mesh,shadow,detail,bone,uniforms}
  }
}
