import {shadow,shadowUniforms} from '../render/shade.js'
import {ShaderMaterial,Vector3,Mesh} from 'three'
import {unpack} from './load.js'

export const articulate=`
attribute vec4 binding;
uniform mat4 joints[JOINT_COUNT];
mat4 pose(){
  mat4 a=joints[int(binding.x)];
  mat4 b=joints[int(binding.y)];
  return a+(b-a)*(binding.z/255.);
}
`

const vertexShader=articulate+`
attribute vec4 pigment;
varying vec4 dye;
varying vec3 norm;
varying vec3 pos;
varying vec3 rest;
varying vec2 grain;
flat varying float substance;
void main(){
  mat4 b=pose();
  vec4 p=modelMatrix*b*vec4(position,1.);
  norm=mat3(modelMatrix)*mat3(b)*normal;
  dye=pigment;
  pos=p.xyz;
  rest=position;
  substance=binding.w;
  grain=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=shadow+`
varying vec4 dye;
varying vec3 norm;
varying vec3 pos;
varying vec3 rest;
varying vec2 grain;
flat varying float substance;
uniform vec3 sun;
uniform vec3 keyTint;
uniform vec3 fillTint;
uniform vec3 bounceTint;
uniform vec3 zenithTint;
uniform float lamp,blink,mask;
float sat(float t){return clamp(t,0.,1.);}
float sq(float a){return a*a;}
float noise(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 reflection(vec3 r){
  vec3 sky=mix(vec3(1.,.92,.79),zenithTint,smoothstep(.01,.8,r.y));
  sky=mix(sky,sky*.62,smoothstep(.014,.04,r.y)*(1.-smoothstep(.08,.11,r.y)));
  vec3 floorColor=mix(vec3(.07,.125,.19),vec3(.52,.39,.29),smoothstep(-.73,-.08,r.y));
  vec3 e=mix(floorColor,sky,smoothstep(-.05,.015,r.y));
  e+=vec3(.53,.47,.31)*smoothstep(.94,.965,dot(r,normalize(vec3(-.6,.46,.6))));
  return e;
}
void main(){
  int m=int(substance);
  vec3 N=normalize(norm),V=normalize(cameraPosition-pos),L=normalize(sun);
  vec3 B=normalize(L+V);
  float nv=sat(dot(N,V)),nl=dot(N,L),nh=sat(dot(N,B));
  vec3 base=dye.rgb;
  float ao=.20+.80*dye.a;
  float fres=pow(1.-nv,3.);
  float sky=sat(.54+.46*N.y);
  vec3 fill=mix(bounceTint,fillTint,sky);
  float wrap=smoothstep(-.51,1.07,nl);
  float shade=cover(pos,N);
  vec3 irradiance=mix(fill,keyTint,wrap);
  vec3 spec=vec3(.04);
  vec3 env=reflection(reflect(-V,N));
  float gloss=.0;
  float roughLight=pow(nh,32.);
  float fine=pow(nh,164.);
  float facing=sat(dot(V,L)*-.5+.5);
  float rim=pow(1.-nv,2.8)*(.22+.93*facing);
  vec3 fluff=vec3(0.);
  bool eye=m==10||m==13||(m==12 && rest.y>2.);
  if(eye){
    vec2 e=vec2(dot(vec2(rest.x-.239,abs(rest.z)-.215),vec2(.777,-.629)),rest.y-2.36);
    float line=e.y+.012-.027*sq(e.x/.108);
    float fold=mix(.108,.0,blink);
    float edge=abs(line)-fold;
    if(edge>-.006){
      vec3 eyelid=mix(vec3(.29,.115,.099),vec3(1.,.925,.746),smoothstep(.001,.009,edge));
      vec3 tone=mix(eyelid*mix(fill,keyTint,.41),eyelid*irradiance,.32);
      gl_FragColor=vec4(tone,mask);
      return;
    }
    ao=max(ao,.88);
  }
  if(m==1||m==2){
    float fiber=noise(floor(rest*1506.))-.5;
    if(m==2){
      float side=abs(grain.y-.5);
      float line=grain.x-side*.325;
      float cover=1.-smoothstep(.004,.025,fwidth(line));
      fiber+=sin(line*296.)*.66*cover;
      base*=.994-.041*side+.042*(1.-smoothstep(0.,.045,side));
    }
    base*=1.+fiber*.042;
    irradiance=mix(fill,keyTint,smoothstep(-.64,1.02,nl));
    fluff=keyTint*(rim*.29+roughLight*.025);
  }else if(m==3||m==4||m==16){
    float reflectivity=m==16?.14:(m==3?.59:.76);
    irradiance=mix(irradiance,env*vec3(1.34,1.37,1.43)+.088,reflectivity);
    spec=m==3?vec3(1.,.77,.40):vec3(.76,.85,.99);
    gloss=.88*fine+.14*roughLight+fres*.22;
  }else if(m==11){
    base*=.45+.78*(1.-nv);
    spec=vec3(.6,.92,1.);
    gloss=fine+.44*fres;
    fluff=env*vec3(.23,.51,.69)*(.29+.79*nv);
  }else if(m==10||m==13){
    gloss=(m==13?.19:.24)*fres+.73*pow(nh,293.);
    spec=vec3(.74,.93,1.);
    fluff=env*vec3(.02,.04,.068);
  }else if(m==12){
    gl_FragColor=vec4(base*(1.06+lamp*.53),mask);
    return;
  }else if(m==5){
    base*=.89+.17*noise(floor(rest*819.));
    gloss=.13*roughLight+.19*rim;
    spec=fillTint;
  }else if(m==9||m==14){
    irradiance=mix(fill+vec3(.134,-.02,-.03),keyTint,smoothstep(-.8,1.,nl));
    spec=vec3(1.,.83,.48);
    gloss=.09*roughLight+.09*fine+rim*.28;
  }else if(m==7||m==8||m==15){
    irradiance+=vec3(.15,.027,.038);
    fluff=vec3(1.,.55,.34)*(.25*rim+.029*roughLight);
    base*=.974+.052*noise(floor(rest*1150.));
  }else{
    gloss=.11*roughLight+.59*fine+rim*.32;
    spec=keyTint;
    if(m==6)gloss*=.39;
    else fluff=.087*env*base;
  }
  irradiance=mix(irradiance,fill*vec3(.98,.92,1.018),shade*(m==9?.29:.73));
  vec3 rgb=base*irradiance*ao+(fluff+spec*gloss)*(1.-shade*.74)*sq(ao);
  float edge=pow(1.-nv,2.39);
  float key=max(dot(N,L),0.);
  if(m==1||m==2)rgb*=1.-.093*smoothstep(.26,.97,key);
  rgb+=ao*base*(.051+.072*sq(nv))*max(.0,1.-key)*smoothstep(.45,1.,keyTint.r);
  rgb+=(1.-shade)*.17*edge*keyTint*(.35+.65*key)*ao;

  gl_FragColor=vec4(rgb,mask);
}
`

export function studioLight(){
  return {
    ...shadowUniforms(),
    sun:{value:new Vector3(.52,.84,.24).normalize()},
    keyTint:{value:new Vector3(1.15,1.089,1.012)},
    fillTint:{value:new Vector3(.72,.8,.93)},
    bounceTint:{value:new Vector3(.53,.448,.531)},
    zenithTint:{value:new Vector3(.23,.57,.77)},
    lamp:{value:0},blink:{value:0},mask:{value:1}
  }
}
export async function actor(light=studioLight()){
  const model=await unpack()
  const material=new ShaderMaterial({
    uniforms:{joints:{value:model.palette},...light},
    defines:{JOINT_COUNT:model.palette.length},
    vertexShader,fragmentShader
  })
  const mesh=new Mesh(model.geometry,material)
  mesh.frustumCulled=false
  return {...model,mesh,light}
}
