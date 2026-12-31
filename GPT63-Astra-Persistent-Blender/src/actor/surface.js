import {terrainUniforms} from '../render/terrain-shade.js'
import {library,materials} from '../render/materials.js'
import {groom} from './groom.js'
import {materialLight} from './pbr.js'
import {loadDomes,aimSky} from '../air/domes.js'
import {weatherMap} from '../air/noise.js'
import {shadowUniforms} from '../render/shade.js'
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
const fragmentShader=materialLight+materials+`
varying vec4 dye;
varying vec3 norm,pos,rest;
varying vec2 grain;
flat varying float substance;

void main(){
  int m=int(substance);
  vec3 N=normalize(norm),V=normalize(cameraPosition-pos);
  float ao=mix(.16,1.,dye.a);
  float nv=sat(dot(N,V));
  vec3 base=dye.rgb;
  float rough=.415,metal=0.,wax=0.,coat=.0;
  vec3 fine=mote(rest);
  float lightArea=max(length(dFdx(rest)),length(dFdy(rest)));
  float crisp=1.-smoothstep(.005,.027,lightArea);
  float shade=1.-(1.-cover(pos,N))*skylit(pos,N);
  vec3 lit;
  bool feather=(m==1||m==2||m==20);
  if(feather){
    float variable=noise(rest*51.);
    float veil=.32;
    float patchMask=m==1?skinPatch(rest):0.;
    if(patchMask>.013){
      float skin=noise(rest*138.);
      vec3 bare=mix(vec3(.914,.411,.129),vec3(1.,.808,.351),sat(.57+.38*sin(rest.y*37.)+.19*skin));
      base=mix(base,bare*(.907+.142*skin),patchMask);
      ao=max(ao,.79);
    }
    if(m==2||m==20){
      float flank=abs(grain.y-.5);
      float u=grain.x-.248*flank-.014*variable;
      float vis=1.-smoothstep(.004,.024,fwidth(u));
      float barbs=.45*sin(396.*u)+.55*sin(521.*u+8.*grain.x);
      float rib=(1.-smoothstep(.004,.039,flank))*(1.-grain.x);
      base*=.989+.066*vis*barbs-.11*flank+.097*rib+.019*fine.y;
      N=normalize(N+.016*fine*vis);
      veil=.106+.406*grain.x;
      ao=mix(ao,.74+.26*ao,.369);
      if(rest.y>2.3){
        veil=.827;
        ao=max(.846,ao);
      }
    }else{
      base*=.971+.037*variable+.057*fine.z*crisp;
      ao=.215+.785*ao;
    }
    lit=featherLight(linearize(base),N,V,ao,shade,veil);
  }else if(m==12){
    lit=linearize(base)*mix(1.34,3.741,lamp);
  }else{
    // Pores, the layered keratin of the two mandibles and the wrinkled,
    // translucent pouch have different optical responses.
    if(m==17){
      float u=grain.x;
      float a=cos(grain.y*2.*pi);
      float fold=a*(129.+7.*sin(3.41*u))+15.8*u+3.72*sin(a*19.-u*9.)+
        4.44*noise(vec3(19.,71.,51.)*rest)+13.*noise(vec3(5.4,12.,8.4)*rest);
      float pores=noise(rest*293.);
      float ridge=.53*sin(fold)+.27*cos(fold*2.71)+.204*sin(fold*5.89+4.*pores);
      float t=smoothstep(.04,.611,u);
      float broad=noise(rest*vec3(10.,32.,31.));
      float crease=1.-smoothstep(.05,.18,abs(a+.071*sin(u*6.)));
      float wrinkles=(1.-t)*(.26*(pores-.5)+.182*(noise(rest*152.)-.5))+ridge*(.056+.055*t);
      base*=.914+.11*broad+.75*wrinkles-.081*crease;
      base=mix(base,vec3(.966,.653,.143),.251+.078*ridge);
      vec3 grainDir=vec3(0.,1.,0.);
      N=normalize(N+grainDir*(wrinkles*1.076+.056*ridge)+fine*.107*crisp);
      rough=.563+.152*pores;
      wax=1.11;
    }else if(m==19||m==9||m==25){
      float l=grain.x;
      float h=cos(grain.y*2.*pi);
      vec2 p=vec2(l*.411,h*1.21);
      float fibre=texture2D(weather,p*vec2(.79,4.62)).r;
      float patina=noise(rest*37.);
      float stria=texture2D(weather,vec2(l*.21,h*.91)+.012*patina).g;
      base*=.853+.152*patina+.168*fibre+.113*(stria-.5);
      float worn=pow(sat(noise(vec3(rest.x*42.,rest.yz*177.))),3.);
      base=mix(base,vec3(.98,.81,.585),.297*worn*crisp);
      N=normalize(N+vec3(.006*fine.x,.042*(fibre-.5),.0145*fine.y)*crisp);
      rough=.28+.147*patina;
      wax=.764;
      coat=m==25?.0:.171;
    }else if(m==18||m==22||m==14){
      float pores=noise(rest*199.);
      vec2 q=rest.xz*1.85+rest.y*vec2(.69,2.);
      float grooved=texture2D(weather,q).g;
      base*=.892+.14*pores+.108*grooved;
      N=normalize(N+fine*.166*crisp);
      rough=.56+.066*fine.x;
      wax=.77;
    }else if(m==10||m==13||m==23){
      vec2 e=vec2(dot(vec2(rest.x-.227,abs(rest.z)-.154),vec2(.871,-.481)),rest.y-2.565);
      float fold=abs(e.y-.0025-.005*sq(e.x/.036))-mix(.047,-.001,blink);
      ao=max(.861,ao);
      if(fold>-.002){
        base=mix(vec3(.257,.094,.038),vec3(.863,.574,.31),smoothstep(-.0008,.005,fold));
        rough=.545;
        wax=.43;
      }else{
        if(m==23){
          float a=atan(e.y,e.x);
          float r=length(e)/.031;
          float spokes=sin(a*71.+noise(rest*235.)*6.)+sin(147.*a);
          base=mix(vec3(.434,.26,.122),vec3(.517,.661,.73),smoothstep(.34,.886,r));
          base*=1.+.151*spokes*crisp;
        }
        rough=.093;
        coat=.711;
      }
    }else if(m==3||m==4||m==16){
      float d=noise(rest*42.);
      rough=(m==16?.269:.153)+.162*d+.091*fine.z;
      metal=m==16?.727:.961;
      base*=.894+.184*d;
      N=normalize(N+fine*.016);
    }else if(m==11){
      base=vec3(.066,.17,.187);
      rough=.107;
      coat=.727;
      metal=.518;
      ao=max(ao,.776);
    }else if(m==6||m==5){
      float hide=noise(rest*221.);
      if(m==6){
        vec3 detail;float r;
        vec3 leather=outcrop(rest*4.46,N,9.,detail,r);
        base*=vec3(.779)+.817*leather;
        N=normalize(N+detail*.51);
      }
      base*=.901+.179*hide;
      N=normalize(N+fine*.109*crisp);
      rough=m==6?.471:.786;
      coat=m==6?.071:0.;
    }else if(m==7||m==8||m==15){
      float threads=noise(rest*535.);
      float weave=noise(rest*89.);
      vec2 weft=(rest.xy+rest.z*vec2(.32,.78))*3.977;
      vec3 stitching=sampleDetail(weft,8.);
      float lustre=dot(samplePaint(weft,8.),vec3(.375,.477,.148));
      base*=.724+.151*weave+.109*threads+.557*lustre;
      N=surfaceNormal(N,pos,weft,stitching.xy*.477);
      N=normalize(N+fine*.067*crisp);
      rough=.796;
      wax=.431;
      ao=max(.461,ao);
    }else{
      rough=.223+fine.g*.041;
      metal=.164;
      coat=.731;
    }
    lit=pbr(linearize(base),N,V,ao,shade,metal,rough,wax,coat);
    if(m==7||m==8)lit+=vec3(.491,.123,.117)*(.153*pow(1.-nv,2.8)+.028)*ao;
    if(m==11)lit+=vec3(.039,.122,.154)*(.72-nv*.65);
  }
  lit+=extra(pos,N,linearize(base));
  gl_FragColor=vec4(encode(lit),mask);
}
`
export function studioLight(){
  return {
    ...shadowUniforms(),...terrainUniforms(),
    sun:{value:new Vector3(.52,.84,.24).normalize()},
    keyTint:{value:new Vector3(1.15,1.089,1.012)},
    fillTint:{value:new Vector3(.72,.8,.93)},
    bounceTint:{value:new Vector3(.53,.448,.531)},
    zenithTint:{value:new Vector3(.23,.57,.77)},
    lamp:{value:0},gust:{value:0},clock:{value:0},blink:{value:0},mask:{value:1}
  }
}
export async function actor(light=studioLight()){
  const [model,domes,atlas]=await Promise.all([unpack(),loadDomes(),library()])
  Object.assign(light,domes,atlas,{weather:{value:weatherMap()}})
  aimSky(light)
  const material=new ShaderMaterial({
    uniforms:{joints:{value:model.palette},...light},
    defines:{JOINT_COUNT:model.palette.length},
    vertexShader,fragmentShader
  })
  const mesh=new Mesh(model.geometry,material)
  mesh.frustumCulled=false
  const plumes=groom(model,light,articulate)
  mesh.add(plumes.mesh)
  return {...model,mesh,light,plumes,detail(n){
    model.detail(n)
    plumes.detail(n===0?1:.258)
  }}
}
