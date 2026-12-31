import {softDepth,gauze} from '../render/layers.js'
import {
  DataTexture,FloatType,InstancedBufferGeometry,InstancedBufferAttribute,Matrix4,
  Mesh,PlaneGeometry,RGBAFormat,ShaderMaterial,Vector3,Vector4
} from 'three'
import {random} from '../air/noise.js'
import {castaway,swim} from './migration.js'
import {stroke} from '../actor/cetacean.js'

const stations=23,reach=2.407
const vertexShader=`
uniform sampler2D track;
uniform float lengthUnit,locus,exhale,heightPx;
uniform vec3 cloudLight,sun,cloudShade;
uniform float stars;
attribute vec4 dice;
attribute vec3 kind;
varying vec2 st;
varying vec4 dye;
varying float soft;
varying vec2 flow;
vec3 origin(int emitter,float index){
  int k=int(index);
  vec3 a=texelFetch(track,ivec2(emitter,k),0).xyz;
  vec3 b=texelFetch(track,ivec2(emitter,k+1),0).xyz;
  return mix(a,b,fract(index));
}
void main(){
  bool jet=kind.x<.5;
  float life=fract(locus+dice.x);
  float distance=life*lengthUnit*REACH;
  float age=distance*.0615;
  float idx=life*LAST;
  float p=dice.y*6.28318531;
  vec2 lateral=vec2(cos(p),sin(p));
  float w=kind.y;
  soft=kind.z;
  float fade=(1.-smoothstep(.28,1.,life))*smoothstep(0.,.036,life);
  vec3 q,velocity;
  if(jet){
    // Twin blowholes. A dense early core turns into a fan of mist
    // and falling beads. The head has moved away by the time it clears.
    float at=exhale-distance;
    float thrust=smoothstep(-.8,1.48,at)*(1.-smoothstep(5.,14.1,at));
    if(thrust<.006){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 up=normalize(origin(1,idx));
    float spread=sqrt(dice.z);
    vec3 lateralAxis=origin(2,idx)*(dice.w>.5?1.:-1.);
    q=origin(0,idx)+lateralAxis*.022*lengthUnit;
    velocity=up*(13.5+9.321*thrust)*(1.-.39*spread);
    velocity+=vec3(lateral.x,0.,lateral.y)*spread*5.85;
    velocity+=lateralAxis*1.97+vec3(1.2,0.,-.653);
    velocity*=sqrt(lengthUnit*.057);
    float past=min(LAST-.001,idx+1.);
    float ahead=max(0.,idx-1.);
    float span=(past-ahead)*lengthUnit*REACH/LAST;
    velocity+=.648*(origin(0,ahead)-origin(0,past))*16.25/span;
    fade*=thrust*(1.-smoothstep(.737,1.951,age));
  }else{
    int emitter=int(kind.x);
    float k=pow(w,1.44);
    q=mix(origin(emitter,idx),origin(emitter+1,idx),k);
    float spur=1.-k*.49;
    velocity=vec3(lateral.x,1.5*dice.z-.71,lateral.y)*vec3(2.56,1.37,2.04)*spur;
    velocity+=vec3(1.18,.121,-.97);
    fade*=spur*(.395+.605*smoothstep(.1,.68,dice.z));
  }
  float floating=soft*(jet?.53:.67);
  float gravity=(1.-floating)*4.905;
  float drift=age/(1.+age*mix(.273,.059,soft));
  q+=velocity*drift;
  q.y-=gravity*age*age;
  velocity.y-=2.*gravity*age;
  vec4 centre=viewMatrix*vec4(q,1.);
  float pxSize=max(.001,-centre.z)*2./(heightPx*projectionMatrix[1][1]);
  vec2 dir=(mat3(viewMatrix)*velocity).xy;
  float speed=length(dir);
  dir=dir/max(.05,speed);
  float radius=.004+pow(dice.w,3.)*.048;
  float size=max(radius,pxSize*.637);
  float energy=min(1.,radius/size);
  float tip=1.-smoothstep(0.,.2,w);
  float glimmer=pow(.5+.5*cos(life*56.+dice.z*58.),8.);
  vec3 tone=mix(cloudLight,vec3(.66,.82,.96),.28);
  float falloff=fade*energy*(.32+.51*glimmer+.16*tip);
  if(soft>.5){
    float seed=jet?.371+age*(1.2+dice.w*3.16):.179+age*(.7+dice.w*1.59);
    size=min(3.9,seed*sqrt(.044*lengthUnit));
    falloff=fade*(jet?.301:.132)*(1.-smoothstep(.2,1.73,age));
    tone=mix(cloudShade,cloudLight,.826+.278*glimmer)*1.09;
  }else{
    float silver=.7+2.691*glimmer+.307*tip;
    tone*=silver;
    if(!jet&&dice.w>.894)tone=mix(tone,vec3(.853,1.347,1.914),stars*.71);
  }
  st=position.xy*2.;
  vec2 extent=vec2(size,size+mix(min(.19,.0092*speed),.34*size,soft));
  vec2 xy=st*extent;
  centre.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*xy;
  flow=vec2(dice.y,dice.w)+vec2(-life,life*.33)*.19;
  gl_Position=projectionMatrix*centre;
  dye=vec4(tone,falloff);
}
`

const fragmentShader=softDepth+`
uniform sampler2D weather;
varying vec2 st;
varying vec4 dye;
varying float soft;
varying vec2 flow;
void main(){
  float r=dot(st,st);
  if(r>=1.)discard;
  float value=(1.-r)*(1.-r)*visibleThrough(.061+.851*soft);
  if(soft>.5){
    vec2 n=texture2D(weather,flow+st*.127).rg;
    value*=smoothstep(.031,.659,n.r+.361*n.g-.254*r);
  }else value*=1.38;
  gl_FragColor=vec4(dye.rgb,clamp(value*dye.a,.0,.98));
}
`

// Reconstruct where each fin actually was when a bead was shed. A short,
// regularly spaced history is rebuilt from the same kinematics on a seek
// or a pause, so the spray also works without a simulation warm-up.
const n=9
function quads(seed){
  const randomAt=random(Math.round(106591*seed)),count=8104
  const base=new PlaneGeometry(1,1)
  const g=new InstancedBufferGeometry()
  g.index=base.index
  g.attributes.position=base.attributes.position
  const dice=new Float32Array(count*4),kind=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    for(let k=0;k<4;k++)dice[i*4+k]=randomAt()
    const jet=randomAt()<.326
    kind[3*i]=jet?0:3+2*Math.floor(randomAt()*3)
    kind[3*i+1]=randomAt()
    kind[3*i+2]=randomAt()<(jet?.405:.132)?1:0
  }
  g.setAttribute('dice',new InstancedBufferAttribute(dice,4))
  g.setAttribute('kind',new InstancedBufferAttribute(kind,3))
  g.instanceCount=count
  return g
}

export function spindrift(u,route,skeleton){
  const {seed,size}=route
  const data=new Float32Array(n*stations*4)
  const path=new DataTexture(data,n,stations,RGBAFormat,FloatType)
  const bone=Object.fromEntries(Object.keys(skeleton).map(name=>[name,new Matrix4()]))
  const position=new Vector3(),state=castaway(),viewport=new Vector4()
  const uniforms={...u,lengthUnit:{value:size},track:{value:path},locus:{value:0},
    exhale:{value:0},heightPx:{value:900}}
  const g=quads(seed)
  const mesh=new Mesh(g,new ShaderMaterial({
    uniforms,defines:{LAST:(stations-1).toFixed(1),REACH:reach},
    vertexShader,fragmentShader,...gauze
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=3
  mesh.onBeforeRender=renderer=>{
    uniforms.heightPx.value=renderer.getCurrentViewport(viewport).w
  }
  function update(a,detail){
    const count=detail?3600:8104
    g.instanceCount=count
    uniforms.locus.value=a.s/(size*reach)
    let exhale=-20
    for(const s of route.breath)if(s<=a.s+1)exhale=a.s-s
    uniforms.exhale.value=exhale
    let index=0
    function store(x,y,z,joint='root',axis=false){
      position.set(x,y,z)
      if(axis)position.applyQuaternion(state.q)
      else position.applyMatrix4(bone[joint]).multiplyScalar(size).applyQuaternion(state.q).add(state.p)
      position.toArray(data,index*4)
      index++
    }
    for(let i=0;i<stations;i++){
      const d=i/(stations-1)*size*reach
      swim(route,a.s-d,a.time-d*.0615,state)
      stroke(bone,state.phase,state.power,state.bank)
      store(.777,.262,0)
      store(0,1,0,'root',true)
      store(0,0,1,'root',true)
      for(const s of [-1,1]){
        store(-.106,-.215,1.028*s,'fan'+s+'.5')
        store(.152,-.204,.633*s,'fan'+s+'.3')
      }
      store(-1.48,.072,-.454,'fluke')
      store(-1.48,.072,.454,'fluke')
    }
    path.needsUpdate=true
  }
  return {mesh,update}
}
