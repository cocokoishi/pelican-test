import {
  BufferAttribute,DataTexture,DoubleSide,FloatType,Group,InstancedBufferAttribute,
  InstancedBufferGeometry,Matrix4,Mesh,PlaneGeometry,RGBAFormat,ShaderMaterial,Vector3
} from 'three'
import {air} from '../air/common.js'
import {random} from '../air/noise.js'
import {gauze,softDepth} from '../render/layers.js'
import {leapFrame,rise,undulate} from '../actor/breach.js'


const reach=.904,frames=28


// Skin attachments along the underside, paired flukes and pectoral tips.
// Sample the original animation in the past. This remains deterministic
// across a scrub, an orbit, and a skipped display frame.
const sources=[
  ['root',1.43,-.117,0],['root',1.054,-.18,.068],['root',.37,-.281,-.133],
  ['lumbar3',-.164,-.265,.103],['lumbar6',-.504,-.233,-.083],
  ['lumbar10',-.929,-.213,0],['lumbar13',-1.26,-.15,0],
  ['fluke',-1.579,-.082,.219],['fluke',-1.662,-.102,.53],
  ['fluke',-1.587,-.082,-.214],['fluke',-1.682,-.102,-.533],
  ['pectoral1',.083,-.353,.651],['pectoral-1',.08,-.353,-.651],
  ['pectoral1',.294,-.279,.479],['pectoral-1',.293,-.291,-.487]
]
function dripAtlas(pass){
  const step=pass.step
  const buffer=new Float32Array(4*sources.length*frames)
  const map=new DataTexture(buffer,sources.length,frames,RGBAFormat,FloatType)
  const bone={root:new Matrix4(),fluke:new Matrix4(),'pectoral1':new Matrix4(),'pectoral-1':new Matrix4()}
  for(let j=1;j<=14;j++)bone['lumbar'+j]=new Matrix4()
  const pose=leapFrame(),p=new Vector3()
  function sample(s){
    let n=0
    for(let i=0;i<frames;i++){
      const ago=reach*i/(frames-2)
      rise(pass,s-ago/step,pose)
      undulate(bone,pose)
      for(const [key,x,y,z] of sources){
        p.set(x,y,z).applyMatrix4(bone[key]).applyMatrix4(pose.matrix)
        buffer[n++]=p.x
        buffer[n++]=p.y
        buffer[n++]=p.z
        buffer[n++]=pose.t
      }
    }
    map.needsUpdate=true
  }
  return {map,sample}
}

const surface=`
uniform sampler2D displacement;
uniform float oceanBands;
uniform vec3 site,along;
uniform float age,scale,seed,exitSign;
const float g=9.81;
const float tau=6.2831853;
float water(vec3 p){
  if(oceanBands<.5)return .02;
  ivec2 cell=ivec2(fract(p.xz/101.)*128.);
  return texelFetch(displacement,cell,0).r;
}
vec3 jet(float a,float speed,float height){
  vec3 side=vec3(-along.z,0.,along.x);
  float flow=exitSign>.0?.486:1.784;
  float surge=1.+.192*sin(7.*a+seed)+.226*sin(4.*a+1.4*seed)+.17*cos(2.*a+seed);
  vec3 v=along*(flow+.798*speed*cos(a))+side*(speed*sin(a));
  v.y=height*surge;
  return scale*v;
}
`

const sprayVertex=surface+`
uniform sampler2D trail;
uniform float resolutionY,clock;
attribute vec4 dice,randoms;
varying vec2 st;
varying vec3 point;
varying vec4 tint;
varying vec2 mixMode;
void main(){
  float a=dice.y*tau+seed;
  vec3 p,v;
  float r,opacity,steam;
  float life;
#ifdef DRIPS
  const float end=${reach};
  const float sampleCount=${frames-2}.;
  float t=end*fract(dice.x+clock/end);
  float src=floor(randoms.x*${sources.length}.);
  float k=t/end*sampleCount;
  ivec2 i=ivec2(src,k);
  vec4 from=texelFetch(trail,i,0);
  vec4 then=texelFetch(trail,i+ivec2(0,1),0);
  vec4 at=mix(from,then,fract(k));
  vec3 velocity=(from.xyz-then.xyz)*(sampleCount/end);
  p=at.xyz;
  p.xz+=.083*vec2(cos(a),sin(a))*scale;
  float release=smoothstep(-.03,.21,p.y)*smoothstep(-1.34,-.92,at.w)*(1.-smoothstep(.224,1.1,at.w));
  float retention=.167+randoms.y*.52;
  v=velocity*retention+vec3(.76*cos(a),.72*dice.z-.56,sin(a));
  p+=v*(1.-exp(-1.761*t))*.56786;
  p.y-=.5*g*t*t;
  v*=exp(-1.761*t);
  v.y-=g*t;
  opacity=release*mix(.46,.89,dice.w)*(1.-smoothstep(.22,end,t));
  steam=.0;
  r=(.0037+.011*randoms.w*randoms.w)*scale;
  life=t;
#else
  float t=age+.039-.214*dice.x*dice.x;
  float centre=1.-randoms.w;
  steam=smoothstep(.846,.943,dice.z);
  v=jet(a,.612+2.843*centre,2.261+randoms.y*3.74);
  v.y*=1.-.426*steam;
  float w=scale*(.159+.427*randoms.x);
  p=site+w*(along*cos(a)+vec3(-along.z,0.,along.x)*sin(a));
  p.y+=water(site)-.141;
  p+=v*max(0.,t);
  p.y-=.5*g*t*t;
  v.y-=g*t;
  float base=(.0057+.035*pow(dice.w,3.))*scale;
  r=mix(base,scale*(.051+.164*t)*(.53+randoms.z),steam);
  opacity=smoothstep(.0,.071,t)*(1.-smoothstep(.49,1.37,t));
  opacity*=mix(.856,.094,steam);
  life=t;
#endif
  opacity*=smoothstep(-.126,.061,p.y);
  if(opacity<.003||r<.0001){
    gl_Position=vec4(3.,3.,3.,1.);
    return;
  }
  vec4 local=viewMatrix*vec4(p,1.);
  vec2 speed=(mat3(viewMatrix)*v).xy;
  float minimum=max(.0001,-local.z/(resolutionY*projectionMatrix[1][1]));
  float radius=max(minimum,r);
  opacity*=min(1.,r/minimum);
  vec2 axis=normalize(speed+vec2(.0001));
  float streak=min(.068,.0043*length(speed))*(1.-steam);
  vec2 q=position.xy;
  local.xy+=vec2(axis.y,-axis.x)*q.x*radius+axis*q.y*(radius+streak);
  gl_Position=projectionMatrix*local;
  tint=vec4(randoms.xyz,opacity);
  st=q;
  point=p;
  mixMode=vec2(steam,life);
}
`

const sprayFragment=air+softDepth+`
varying vec2 st;
varying vec3 point;
varying vec4 tint;
varying vec2 mixMode;
void main(){
  float r=dot(st,st);
  if(r>1.)discard;
  float haze=mixMode.x;
  float f=visibleThrough(mix(.031,.229,haze));
  vec2 q=st*.113+tint.rg*1.835+vec2(mixMode.y*.097,0.);
  float detail=texture(weather,q).g;
  float particle=1.-smoothstep(.451,1.,r);
  float mist=(1.-r)*(.265+detail);
  float alpha=f*tint.a*mix(particle,mist,haze);
  float shade=.46+.54*tint.r;
  vec3 foam=mix(cloudShade,cloudLight,.46+.49*shade);
  vec3 sky=mix(vec3(.362,.728,.893),cloudLight,.803);
  vec2 uv=st+vec2(.27,-.29);
  float fire=exp(-23.*dot(uv,uv))*(.74+.81*tint.g);
  vec3 ink=mix(foam,sky,.371)+fire*sunColor*(1.-haze);
  ink+=vec3(.047,.121,.157)*shade;
  gl_FragColor=vec4(aerial(ink,point),alpha);
}
`

// A thinning, broken curtain between the foamy jet and the waterline.
// The rest of the crest is made from the isolated droplets above.
const crownVertex=surface+`
varying vec3 point;
varying vec2 flow;
varying float density;
void main(){
  float a=uv.x*tau+seed;
  float u=uv.y;
  float t=max(.0,age+.057-.246*(1.-u));
  float lobe=.663+.14*sin(5.*a+seed)+.097*cos(11.*a)+.064*sin(26.*a);
  vec3 speed=jet(a,1.23+.413*u+1.013*lobe,2.64+2.731*lobe);
  float radius=scale*(.267+.123*sin(8.*a+seed));
  vec3 p=site+radius*(along*cos(a)+vec3(-along.z,0.,along.x)*sin(a));
  p+=t*speed;
  p.y=water(site)-.064+u*(p.y-.5*g*t*t);
  p.xz+=vec2(.114*sin(12.*u+3.*a),.122*cos(8.*u-7.*a))*u;
  flow=vec2(uv.x*4.,uv.y);
  density=smoothstep(.0,.094,t)*(1.-smoothstep(.293,.882,t))*(.81+.289*lobe);
  point=p;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const crownFragment=air+softDepth+`
uniform float seed;
varying vec3 point;
varying vec2 flow;
varying float density;
void main(){
  float depth=visibleThrough(.129);
  if(density<.004||point.y<-.351)discard;
  vec2 p=flow+vec2(0.,seed);
  vec2 g=texture(weather,p*vec2(2.,.528)).rg;
  vec2 q=texture(weather,p*vec2(6.,1.951)+g*.179).rg;
  vec2 speck=texture(weather,point.xz*.316+point.y*.591).rg;
  float power=g.x*.39+q.y*.414+.279*speck.x;
  float lace=smoothstep(.293,.672,power-.202*flow.y);
  float edge=1.-smoothstep(.672,1.3,flow.y+.261*(q.x-.42));
  float alpha=depth*density*lace*edge;
  if(alpha<.011)discard;
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  vec3 foam=mix(lagoon,cloudLight,.53+.446*q.y);
  float flare=.087+.129*abs(dot(n,sun));
  gl_FragColor=vec4(aerial(foam+flare*cloudLight,point),alpha*.758);
}
`

function droplets(count,seed){
  const g=new InstancedBufferGeometry()
  g.setAttribute('position',new BufferAttribute(Float32Array.of(
    -1,-1,0, 1,-1,0, 1,1,0, -1,1,0),3))
  g.setIndex([0,1,2,2,3,0])
  const r=random(seed)
  for(const key of ['dice','randoms']){
    const data=Float32Array.from({length:count*4},r)
    g.setAttribute(key,new InstancedBufferAttribute(data,4))
  }
  g.instanceCount=count
  return g
}

export function whitewater(u,sea,passes){
  const group=new Group()
  const rain=droplets(1576,83221),mist=droplets(2834,94251)
  const crown=new PlaneGeometry(1,1,89,13)
  const resolutionY={value:900}
  const terms={...u,displacement:sea.displacement,oceanBands:sea.oceanBands,resolutionY}
  function mount(geometry,uniforms,order,program){
    const mat=new ShaderMaterial({uniforms,...gauze,...program})
    mat.forceSinglePass=true
    const mesh=new Mesh(geometry,mat)
    mesh.frustumCulled=false
    mesh.renderOrder=order
    group.add(mesh)
    return mesh
  }
  const emitters=passes.map((pass,k)=>{
    const track=dripAtlas(pass)
    const clock={value:0}
    const uniforms={...terms,clock,
      scale:{value:pass.size},seed:{value:1.15+k*35.631},trail:{value:track.map}}
    const drip=mount(rain,uniforms,14,{defines:{DRIPS:1},
      vertexShader:sprayVertex,fragmentShader:sprayFragment})
    const events=pass.contacts.map(c=>{
      const age={value:0}
      const inputs={...uniforms,site:{value:c.origin},along:{value:c.direction},age,exitSign:{value:c.sign}}
      const drops=mount(mist,inputs,13,{vertexShader:sprayVertex,fragmentShader:sprayFragment})
      const sheet=mount(crown,inputs,12,{vertexShader:crownVertex,
        fragmentShader:crownFragment,side:DoubleSide})
      return {c,age,drops,sheet}
    })
    return {track,drip,events,pass,clock,rate:pass.step}
  })
  function update(s,lod,h){
    group.visible=(s>735&&s<939)||(s>1157&&s<1307)
    if(!group.visible)return
    resolutionY.value=h
    rain.instanceCount=lod?854:1576
    mist.instanceCount=lod?1628:2834
    for(const {track,drip,events,pass,clock,rate} of emitters){
      const t=(s-pass.middle)*2/pass.duration
      drip.visible=t> -1.18&&t<1.531
      if(drip.visible){
        clock.value=(s-pass.middle)*rate
        track.sample(s)
      }
      for(const {c,age,drops,sheet} of events){
        const dt=(s-c.s)*rate
        age.value=dt
        drops.visible=dt>-.06&&dt<1.609
        sheet.visible=dt>-.06&&dt<1.109
      }
    }
  }
  return {group,update}
}
