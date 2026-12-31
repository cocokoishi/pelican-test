import {
  BufferGeometry,Float32BufferAttribute,InstancedBufferAttribute,Matrix4,Vector3,
  ShaderMaterial,InstancedMesh,DoubleSide,DynamicDrawUsage
} from 'three'
import {materialLight} from './pbr.js'
import {random} from '../air/noise.js'
import {ease,clamp} from '../ride/rail.js'

const vertexShader=`
attribute vec4 plume;
varying vec2 vane;
varying vec3 world,normalFlight;
flat varying vec4 type;
void main(){
  // Every blade is a curved, tapered ribbon around its central rachis.
  // The outer primaries narrow at their slots. Short coverts are rounded.
  float t=position.x,w=position.y;
  float primary=plume.x;
  float covert=plume.y;
  float phase=plume.z*19.46;
  float mid=sin(3.14159265*t);
  float edge=pow(max(.00004,sin(3.14159265*(.104+.896*t))),mix(.39,.28,covert));
  edge*=1.-primary*.28*smoothstep(.73,.927,t);
  edge*=1.+.014*sin(t*16.1+phase)+.022*cos(t*23.3+phase);
  float asym=1.+.223*w*(.754+.246*primary);
  float curl=(.012+.021*plume.z)*mid;
  float cup=.0142*(1.-w*w)*mid;
  vec3 longAxis=instanceMatrix[0].xyz;
  vec3 axis=instanceMatrix[2].xyz;
  vec3 side=normalize(axis);
  vec3 up=instanceMatrix[1].xyz;
  float twist=plume.w*(.0037*w+.0061*w*mid);
  float height=plume.w*(curl+cup-.047*t*t*t*(.12+primary));
  vec3 p=instanceMatrix[3].xyz+longAxis*t+axis*(w*asym*edge+.167*mid)+up*(height+twist);
  vec3 n=normalize(up+side*(.233*w*mid-.042)+normalize(longAxis)*(.097*(t-.4)));
  world=(modelMatrix*vec4(p,1.)).xyz;
  normalFlight=mat3(modelMatrix)*n;
  vane=position.xy;
  type=plume;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const edges=`
varying vec2 vane;
varying vec3 world,normalFlight;
flat varying vec4 type;
void notches(){
  float t=vane.x,w=abs(vane.y);
  float q=t*31.+type.z*41.-.616*w;
  float n=fract(sin(floor(q)*81.171)*1791.46);
  if(w>.961+.023*sin(q*11.)+.016*sin(t*313.41))discard;
  if(t>.31&&w>.636+.18*n&&fract(q)<.039*n&&n>.746)discard;
}
`
const fragmentShader=materialLight+edges+`
void main(){
  notches();
  float t=vane.x,w=vane.y;
  float r=abs(w);
  vec3 V=normalize(cameraPosition-world);
  vec3 n=normalize(normalFlight);
  if(dot(n,V)<0.)n=-n;
  float crisp=1.-smoothstep(.008,.026,fwidth(t));
  float quill=.014+.029*(1.-t);
  float aa=clamp(fwidth(w),.0001,.077);
  float shaft=(1.-smoothstep(quill-aa,quill+aa,r))*(1.-smoothstep(.579,.98,t));
  float coord=t-.156*r-.02*w;
  float barbs=(.69*sin(761.*coord)+.55*sin(429.*coord+.871*r))*crisp;
  float age=type.z;
  float soft=type.y;
  float patina=noise(world*56.);
  float darken=smoothstep(.726,.999,r)*.141;
  vec3 dark=mix(vec3(.067,.073,.085),vec3(.31,.268,.234),.153+.411*age+.167*patina);
  vec3 light=mix(vec3(.724,.749,.761),vec3(1.,.989,.941),.61+.387*age);
  vec3 c=mix(dark,light,soft);
  c*=.829+.178*t+.069*barbs-darken+.061*patina;
  c=mix(c,vec3(.914,.831,.698),(.62-.31*soft)*shaft);
  n=normalize(n+mote(world)*.048*crisp);
  float shade=1.-(1.-cover(world,n))*skylit(world,n);
  float ao=.489+.511*smoothstep(.083,.757,t);
  float transmission=(.209+.518*soft)*(.67+.33*t);
  vec3 lit=featherLight(linearize(c),n,V,ao,shade,transmission);
  lit*=mix(.764,.924,soft)*(.947+.056*patina);
  lit+=extra(world,n,linearize(c));
  gl_FragColor=vec4(encode(lit),mask);
}
`

function blade(){
  const positions=[],indices=[],steps=29,width=8
  for(let i=0;i<=steps;i++)for(let j=0;j<=width;j++){
    const k=positions.length/3
    positions.push(i/steps,2*j/width-1,0)
    if(i&&j)indices.push(k-width-2,k-1,k,k-width-2,k,k-width-1)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  return g
}
const {sin,cos,PI}=Math
const X=new Vector3(1,0,0)

function layers(){
  const list=[],r=random(339418)
  for(let s=0;s<2;s++){
    // Flight feathers, distal greater coverts and two staggered rows of
    // shorter feathers on each face. The foremost feathers open last.
    for(const [count,layer,sign] of [[22,0,1],[13,1,1],[41,2,1],[43,3,1],[40,4,1],[34,2,-1],[36,3,-1],[34,4,-1]]){
      for(let j=0;j<count;j++){
        const t=(j+.261*r())/count
        const primary=layer===1,covert=layer>1
        const u=covert?.018+.952*t:primary?.596+.402*t:.014+.602*t
        const outer=clamp((u-.6)/.4)
        const a=u<.6?-.023+.334*u:.176+1.461*outer**1.138
        let length=(.891+.278*sin(u*2.247))*(1.-.234*outer**4)
        let width=.078+.053*outer+.024*sin(PI*u)
        if(covert){
          length*=([0,0,.667,.457,.284][layer]-.09*outer)*(.917+.138*r())
          width*=.993+.147*r()
        }
        length*=.97+.053*r()
        list.push({s,layer,sign,primary,covert,u,t,outer,a:a+(r()-.5)*.039,length,width,seed:r()})
      }
    }
  }
  return list
}

export function flightFeathers(uniforms){
  const feathers=layers()
  const g=blade(),meta=[]
  for(const f of feathers)meta.push(f.primary?1:0,f.covert?1:0,f.seed,f.sign)
  g.setAttribute('plume',new InstancedBufferAttribute(new Float32Array(meta),4))
  const material=new ShaderMaterial({uniforms,vertexShader,fragmentShader,side:DoubleSide})
  const mesh=new InstancedMesh(g,material,feathers.length)
  const depthMaterial=new ShaderMaterial({vertexShader,fragmentShader:edges+`
    void main(){notches();gl_FragColor=vec4(1.);}`,side:DoubleSide,colorWrite:false})
  const shadow=new InstancedMesh(g,depthMaterial,feathers.length)
  mesh.frustumCulled=shadow.frustumCulled=false
  mesh.visible=shadow.visible=false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  shadow.instanceMatrix=mesh.instanceMatrix
  const root=new Vector3(),span=new Vector3(),axis=new Vector3(),up=new Vector3()
  const across=new Vector3(),normal=new Vector3(),closed=new Vector3()
  const matrix=new Matrix4()
  function pose(wings,open,time){
    mesh.visible=shadow.visible=open>.091
    if(!mesh.visible)return
    for(let i=0;i<feathers.length;i++){
      const f=feathers[i],wing=wings[f.s]
      const {s,shoulder,elbow,wrist,tip,beat,lift}=wing
      const {u,primary,covert,outer,seed,layer,sign}=f
      const fold=ease(.262+.079*outer,.887+.111*outer,open)
      if(u<.253)root.lerpVectors(shoulder,elbow,u/.253)
      else if(u<.591)root.lerpVectors(elbow,wrist,(u-.253)/.338)
      else root.lerpVectors(wrist,tip,(u-.591)/.409)
      const slant=.112-.106*u+.621*beat*(.21+.79*u)+lift
      span.set(0,slant,s).normalize()
      up.crossVectors(span,X).multiplyScalar(s)
      const reach=sin(f.a)
      axis.copy(span).multiplyScalar(reach).addScaledVector(X,-cos(f.a))
      const fan=.1+.9*fold
      const flex=sin(9.1*time-3.2*u+seed*.54)*.024
      axis.addScaledVector(up,-.049-.073*outer+flex+.027*seed+.128*beat*outer)
      closed.set(-1,.062+.209*u,-.131*s).normalize()
      axis.lerp(closed,1.-fold).normalize()
      across.crossVectors(up,axis).normalize().multiplyScalar(s)
      normal.crossVectors(axis,across).multiplyScalar(s).normalize()
      const angle=(covert?.094:.061)*sin(3.1416*u)+.143*(.5-seed)
      across.applyAxisAngle(axis,angle)
      normal.applyAxisAngle(axis,angle)
      const step=1.-.584*outer
      const spread=covert?(.057+.025*(layer-2))*(.53+.74*sin(PI*u)):0.
      root.addScaledVector(up,(spread*step*sign+.032*(u-.5)+.003*seed)*fan)
      root.addScaledVector(X,(covert?.087:.0)*fold)
      // The bases lie beneath the closed coverts. As the wing unfolds the
      // primary bases move out along the hand, rotating and separating.
      const tuck=1.-ease(.104,.646,open)
      const behind=-.338+.489*u
      root.x+=(behind-root.x)*tuck
      root.y+=(1.549+.047*u-root.y)*tuck
      root.z+=(s*(.256+.036*u)-root.z)*tuck
      axis.multiplyScalar(f.length*(.721+.279*ease(.106,.536,open)))
      across.multiplyScalar(f.width*(.313+.687*ease(.124,.758,open)))
      matrix.makeBasis(axis,normal,across).setPosition(root)
      mesh.setMatrixAt(i,matrix)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
  return {mesh,shadow,pose,count:feathers.length}
}
