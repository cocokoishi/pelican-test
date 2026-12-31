import {BufferAttribute,BufferGeometry,Float32BufferAttribute,ShaderMaterial,Mesh,DoubleSide,
  CustomBlending,SrcAlphaFactor,OneMinusSrcAlphaFactor,OneFactor,ZeroFactor} from 'three'
import {materialLight} from './pbr.js'

// There are four spoke families per wheel. Each has seven wires with the
// same head offset, signed axial rise and handedness. Rotate a generator
// of this ruled surface to recover the original Blender wire at every
// integer phase. Adjacent families cross without touching.
const turn=Math.PI*2,slot=turn/7
export function wire(j,u){
  const a=(j+.5)*turn/28
  const b=a+(j%4<2?.53:-.53)
  const z=j%2?.049:-.049
  const x=.036*Math.cos(b),y=.036*Math.sin(b)
  const dx=.384*Math.cos(a)-x,dy=.384*Math.sin(a)-y
  return [x+dx*u,y+dy*u,z*(1-u),dx,dy,-z]
}
function trace(){
  const positions=[],tangent=[],coordinates=[],indices=[]
  const knots=[0,.027,.06,.121,.211,.34,.516,.719,.903,.953,1]
  const segments=126
  for(let wheel=0;wheel<2;wheel++)for(let family=0;family<4;family++){
    const first=positions.length/3
    for(let i=0;i<=segments;i++){
      const angle=turn*i/segments,c=Math.cos(angle),s=Math.sin(angle)
      for(let k=0;k<knots.length;k++){
        const u=knots[k],[x,y,z,dx,dy,dz]=wire(family,u)
        positions.push(c*x-s*y,s*x+c*y,z)
        tangent.push(c*dx-s*dy,s*dx+c*dy,dz)
        coordinates.push(angle/slot,u,wheel)
        const a=first+i*knots.length+k,b=a+knots.length
        if(k+1<knots.length&&i<segments)indices.push(a,a+1,b,b,b+1,a+1)
      }
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(positions,3))
  geo.setAttribute('arm',new Float32BufferAttribute(tangent,3))
  geo.setAttribute('trace',new Float32BufferAttribute(coordinates,3))
  geo.setIndex(indices)
  return geo
}
const vertexShader=`
attribute vec3 trace,arm;
uniform mat4 foreWheel,aftWheel;
centroid varying vec3 P,T,arc;
centroid varying vec2 wheelUV;
void main(){
  mat4 basis=modelMatrix*(trace.z>.5?foreWheel:aftWheel);
  vec3 hub=vec3(trace.z>.5?.775:-.775,.46,0.);
  P=(basis*vec4(hub+position,1.)).xyz;
  T=mat3(basis)*arm;
  arc=mat3(basis)*vec3(-position.y,position.x,0.);
  wheelUV=trace.xy;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}
`
const fragmentShader=materialLight+`
uniform float exposure;
centroid varying vec3 P,T,arc;
centroid varying vec2 wheelUV;
const float interval=.897597901;
// Temporal integral of a finite wire crossing the shutter, with a
// reconstruction width for wires narrower than one display pixel.
float overlap(float x,float w){
  return smoothstep(-exposure*.5,exposure*.5,x+w)
       - smoothstep(-exposure*.5,exposure*.5,x-w);
}
void main(){
  float t=wheelUV.y;
  float tip=smoothstep(.951,.955,t);
  vec3 V=normalize(cameraPosition-P),D=normalize(T);
  vec3 across=normalize(cross(V,D));
  float travel=max(.008,abs(dot(arc,across)));
  float radius=mix(.00165,.0032,tip);
  float halfWidth=radius/travel;
  float pixel=clamp(.427*fwidth(wheelUV.x)*interval,.0001,.321);
  float w=sqrt(halfWidth*halfWidth+pixel*pixel);
  float x=abs(fract(wheelUV.x+.5)-.5)*interval;
  float fraction=(overlap(x,w)+overlap(interval-x,w))*halfWidth/w;
  if(fraction<.0005)discard;
  vec3 N=normalize(V-D*dot(D,V));
  float flash=pow(sat(1.-abs(dot(normalize(V+sun),D))),21.);
  vec3 base=mix(vec3(.611,.721,.897),vec3(1.,.621,.183),tip);
  vec3 body=softSky(N)*base*.498+environment(reflect(-V,N),.291)*base*.386;
  body+=directTint()*base*flash*.871;
  vec3 light=encode(body+extra(P,N,base)*.71);
  gl_FragColor=vec4(light,min(.936,fraction));
}
`

// Keep the original model and both wire meshes available for every
// stopped frame, photo, macro and studio shot. No geometry is regenerated
// when the rider starts and stops.
export function wheelExposure(model,light){
  const indexByLevel=new Map()
  const binding=model.geometry.attributes.binding
  const exposure={value:0}
  const mat=new ShaderMaterial({
    uniforms:{...light,exposure,foreWheel:{value:model.bone.front},aftWheel:{value:model.bone.rear}},
    vertexShader,fragmentShader,side:DoubleSide,transparent:true,depthWrite:false,
    blending:CustomBlending,blendSrc:SrcAlphaFactor,blendDst:OneMinusSrcAlphaFactor,
    blendSrcAlpha:ZeroFactor,blendDstAlpha:OneMinusSrcAlphaFactor
  })
  mat.forceSinglePass=true
  const mesh=new Mesh(trace(),mat)
  mesh.frustumCulled=mesh.visible=false
  // The studio clears to transparent. The film stores inverse coverage.
  mesh.onBeforeRender=()=>{mat.blendSrcAlpha=light.mask.value>0?OneFactor:ZeroFactor}
  function use(speed,frozen){
    mesh.visible=!frozen&&speed>.9&&model.materials[40]==='spoke'
    if(!mesh.visible)return
    exposure.value=Math.min(.386,speed/.46*.00146)
    const index=model.geometry.index
    if(!indexByLevel.has(index)){
      const data=index.array
      const out=new Uint32Array(data.length)
      let n=0
      for(let k=0;k<data.length;k+=3){
        const id=binding.getW(data[k])
        if(id===40||id===41)continue
        out[n++]=data[k]
        out[n++]=data[k+1]
        out[n++]=data[k+2]
      }
      indexByLevel.set(index,new BufferAttribute(out.slice(0,n),1))
    }
    model.geometry.setIndex(indexByLevel.get(index))
  }
  return {mesh,use}
}
