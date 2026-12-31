import {
  BackSide,CylinderGeometry,Group,Mesh,PlaneGeometry,ShaderMaterial,Vector3
} from 'three'
import {luster,softDepth} from './layers.js'

export function headlightUniforms(){
  return {
    headlight:{value:new Vector3(.853,1.035,0)},
    beam:{value:new Vector3(1,-.217,0).normalize()},
    transverse:{value:new Vector3(0,0,1)}
  }
}

export const lampVolume=`
uniform vec3 headlight,beam,transverse;
const float throwRange=11.76;
const vec2 spread=vec2(.354,.192);
vec3 beamSpace(vec3 v){
  return vec3(vec2(dot(v,transverse),dot(v,cross(transverse,beam)))/spread,dot(v,beam));
}
float density(vec3 p){
  vec2 q=p.xy/max(.157,p.z+.276);
  float angle=dot(q,q);
  float cut=1.-smoothstep(.66,1.,angle);
  float cone=exp(-3.737*angle)+.141*exp(-79.*abs(angle-.46));
  return cut*cone*(1.-smoothstep(5.,throwRange,p.z));
}
`

const coneVertex=lampVolume+`
varying vec3 world;
void main(){
  float d=(position.y+.5)*throwRange;
  vec2 offset=position.xz*spread*(d+.276)*1.011;
  world=headlight+d*beam+transverse*offset.x+cross(transverse,beam)*offset.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const coneFragment=lampVolume+softDepth+`
uniform float lamp,seconds,eyeCloud;
uniform sampler2D weather;
varying vec3 world;
void main(){
  vec3 path=world-cameraPosition;
  float len=length(path);
  vec3 ray=path/len;
  float limit=texelFetch(layerDepth,ivec2(gl_FragCoord.xy),0).r;
  float axial=.055/(1.-limit*(1.-.055/3200.));
  float exitAt=min(len,axial*len*gl_FragCoord.w);
  vec3 o=beamSpace(cameraPosition-headlight);
  vec3 d=beamSpace(ray);
  // Intersect the view ray with the elliptical lens cone. Clip both
  // against opaque depth and against its start and end caps.
  float base=o.z+.276;
  float a=dot(d.xy,d.xy)-d.z*d.z;
  float b=dot(d.xy,o.xy)-base*d.z;
  float c=dot(o.xy,o.xy)-base*base;
  float disc=b*b-a*c;
  if(disc<=0.)discard;
  float enterAt=max(0.,(-b-sqrt(disc))/(abs(a)<.00001?.00001:a));
  if(d.z>.0001)enterAt=max(enterAt,-o.z/d.z);
  if(d.z<-.0001)enterAt=max(enterAt,(throwRange-o.z)/d.z);
  if(enterAt>exitAt)discard;
  float delta=(exitAt-enterAt)/14.;
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 p=o+d*(enterAt+delta*seed);
  float strength=0.;
  for(int i=0;i<14;i++){
    if(p.z>=.0&&p.z<throwRange){
      float q=density(p);
      strength+=q/(.336+p.z+p.z*p.z*.357);
    }
    p+=delta*d;
  }
  strength*=delta;
  vec3 centre=cameraPosition+ray*(exitAt+enterAt)*.5;
  vec2 uv=(centre.xz+centre.y*vec2(.643,-.586))*.103+seconds*vec2(.062,.044);
  float wisp=texture2D(weather,uv).g;
  float opacity=lamp*lamp*(.621+wisp*.529+eyeCloud*1.38);
  float phase=1.041+pow(max(0.,-dot(ray,beam)),5.)*1.031;
  gl_FragColor=vec4(vec3(.679,.447,.18)*opacity*phase*min(.498,strength*.684),1.);
}
`
const flareVertex=lampVolume+`
varying vec2 q;
varying float glow;
uniform float lamp;
void main(){
  vec3 center=headlight+beam*.019;
  float facing=dot(beam,normalize(cameraPosition-center));
  glow=lamp*lamp*smoothstep(-.274,.621,facing)*(.353+.826*pow(max(.0,facing),4.));
  q=position.xy*2.;
  vec4 p=viewMatrix*vec4(center,1.);
  p.z+=.063;
  p.xy+=q*.788;
  gl_Position=projectionMatrix*p;
}
`
const flareFragment=softDepth+`
varying vec2 q;
varying float glow;
void main(){
  float r=dot(q,q);
  if(r>1.)discard;
  float intensity=glow*visibleThrough(.024);
  float glass=.634*exp(-121.*r)+.187*exp(-24.*r)+.082*exp(-4.*r);
  float glint=.36*exp(-6.5*abs(q.x)-173.*abs(q.y));
  gl_FragColor=vec4(vec3(1.417,.854,.291)*intensity*(glass+glint),1.);
}
`

export function headlamp(u){
  const group=new Group()
  const cone=new Mesh(new CylinderGeometry(1,1,1,28),new ShaderMaterial({
    uniforms:u,vertexShader:coneVertex,fragmentShader:coneFragment,side:BackSide,
    ...luster,depthTest:false
  }))
  cone.frustumCulled=false
  cone.renderOrder=3
  const glass=new Mesh(new PlaneGeometry(1,1),new ShaderMaterial({
    uniforms:u,vertexShader:flareVertex,fragmentShader:flareFragment,...luster
  }))
  glass.frustumCulled=false
  glass.renderOrder=5
  group.add(cone,glass)
  function update(f,steer,graded){
    const source=u.headlight.value
    source.set(.853,1.035,0).applyMatrix4(steer).applyQuaternion(f.q).add(f.p)
    u.beam.value.set(1,-.217,0).transformDirection(steer).applyQuaternion(f.q)
    u.transverse.value.set(0,0,1).transformDirection(steer).applyQuaternion(f.q)
    group.visible=u.lamp.value>.062
    cone.visible=graded
  }
  return {group,update}
}
