// Seed a narrow volume along the entire ride, including the two open
// rail gaps. Each glint has a fixed world position and its own drift.
// Projecting the ends of a short exposure gives the correct vanishing
// point from either side of the bike, looking backwards and during a roll.
import {
  DoubleSide,Group,InstancedBufferGeometry,InstancedBufferAttribute,Mesh,
  PlaneGeometry,ShaderMaterial,Vector2,Vector3
} from 'three'
import {ease,frame} from '../ride/rail.js'
import {soar} from '../ride/glide.js'
import {softDepth,gauze} from '../render/layers.js'
import {random} from './noise.js'

const vertex=`
uniform vec3 advance;
uniform float seconds,flux;
uniform vec2 pixels;
attribute vec4 dust;
attribute vec2 seed;
centroid varying vec2 shape;
centroid varying vec2 intensity;
void main(){
  float angle=seconds*(.377+seed.x*.261)+seed.y;
  vec3 p=dust.xyz+vec3(.581*cos(angle),.411*sin(angle*2.39),.552*cos(angle*1.747));
  vec4 center=modelViewMatrix*vec4(p,1.);
  vec4 a=projectionMatrix*center;
  if(a.w<.97||a.w>47.||any(greaterThan(abs(a.xy),vec2(1.591*a.w)))){
    gl_Position=vec4(3.,3.,3.,1.);
    return;
  }
  vec4 b=projectionMatrix*(center+viewMatrix*vec4(advance,0.));
  vec2 span=.5*(a.xy/a.w-b.xy/max(.473,b.w))*pixels;
  float travel=length(span);
  vec2 x=span/max(.0001,travel);
  vec2 y=vec2(-x.y,x.x);
  float blur=.474+.699*dust.w+2.767/(.864+a.w);
  float strength=smoothstep(.96,3.47,a.w)*(1.-smoothstep(14.,46.,a.w));
  strength*=smoothstep(.692,4.,travel)*(1.-smoothstep(.147,.29,travel/pixels.y));
  strength*=.592+.408*sin(angle*3.78);
  float scale=clamp(pixels.y/734.,.75,2.18);
  float width=scale*blur;
  vec2 q=position.xy*2.;
  vec2 offset=x*q.x*(.5*travel+width)+y*q.y*width;
  shape=q;
  intensity=vec2(flux*strength*(.084+.356*dust.w*dust.w),dust.w);
  gl_Position=a+vec4(offset*2.*a.w/pixels,.0,.0);
}
`
const fragment=softDepth+`
uniform vec3 sunColor;
uniform float stars;
centroid varying vec2 shape;
centroid varying vec2 intensity;
void main(){
  float area=dot(shape,shape);
  float falloff=exp(-2.618*area)*(1.-smoothstep(.641,1.123,area));
  float a=falloff*intensity.x*visibleThrough(.221);
  vec3 light=mix(vec3(1.3,1.47,1.57),sunColor*1.71,intensity.y*.72);
  light=mix(light,vec3(.472,1.184,1.194),stars*.45);
  gl_FragColor=vec4(light,a);
}
`
export function glintStrength(a,frozen){
  if(frozen||a.mild)return 0
  const high=ease(21,47,a.speed)
  const weather=ease(224,302,a.s)*(1.-ease(367,454,a.s))
  const salt=ease(740,786,a.s)*(1.-ease(840,884,a.s))
    +ease(1137,1182,a.s)*(1.-ease(1233,1280,a.s))
  const cold=ease(4480,4536,a.s)*(1.-ease(4771,4850,a.s))
  return high*(.32+.59*weather+.54*cold)+a.effort*.263+salt*.46
}

export function traces(rail,u){
  const group=new Group(),rnd=random(92354)
  const plane=new PlaneGeometry()
  const count=72,step=rail.length/count
  const perChunk=498
  const here=frame(),pose={effort:0,s:0},center=new Vector3()
  const uniforms={...u,advance:{value:new Vector3()},flux:{value:0},pixels:{value:new Vector2()}}
  const mat=new ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
    ...gauze,side:DoubleSide})
  mat.forceSinglePass=true
  for(let j=0;j<count;j++){
    const data=[],seeds=[]
    const g=new InstancedBufferGeometry()
    g.index=plane.index
    g.setAttribute('position',plane.attributes.position)
    for(let i=0;i<perChunk;i++){
      pose.s=step*(j+(i+rnd())/perChunk)
      rail.at(pose.s,here)
      soar(pose,here)
      const azimuth=rnd()*Math.PI*2
      const span=1.436+11.231*rnd()
      center.copy(here.p).addScaledVector(here.y,1.331+span*Math.sin(azimuth))
        .addScaledVector(here.z,span*Math.cos(azimuth))
      data.push(center.x,center.y,center.z,rnd())
      seeds.push(rnd(),rnd()*19.127)
    }
    g.setAttribute('dust',new InstancedBufferAttribute(new Float32Array(data),4))
    g.setAttribute('seed',new InstancedBufferAttribute(new Float32Array(seeds),2))
    g.instanceCount=perChunk
    const mesh=new Mesh(g,mat)
    mesh.frustumCulled=false
    group.add(mesh)
  }
  function update(a,f,frozen,w,h){
    const power=glintStrength(a,frozen)
    group.visible=power>.008
    if(!group.visible)return
    const current=a.s/step-.5
    for(let k=0;k<count;k++){
      const d=Math.abs(k-current)
      group.children[k].visible=Math.min(d,count-d)<1.394
    }
    uniforms.pixels.value.set(w,h)
    uniforms.flux.value=power*.372
    uniforms.advance.value.copy(f.x).multiplyScalar(a.speed*.0126)
  }
  return {group,update}
}
