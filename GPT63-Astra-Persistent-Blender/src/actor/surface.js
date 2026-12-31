import {wheelExposure} from './spin.js'
import {loadDial,cyclometer} from './dial.js'
import {lensUniforms} from '../render/reflector.js'
import {optics} from './optics.js'
import scarfPattern from './silk.json' with {type:'json'}
import {weave} from './weave.js'
import {skinPalette,skinTransform} from './palette.js'
import {headlightUniforms} from '../render/headlamp.js'
import {flightFeathers} from './remiges.js'
import {coachwork,loadInk} from './coachwork.js'
import {chainSkin,driveTexture} from './transmission.js'
import {face,lids} from './face.js'
import {terrainUniforms} from '../render/terrain-shade.js'
import {library,materials} from '../render/materials.js'
import {groom} from './groom.js'
import {materialLight} from './pbr.js'
import {loadDomes,aimSky} from '../air/domes.js'
import {weatherMap} from '../air/noise.js'
import {shadowUniforms} from '../render/shade.js'
import {ShaderMaterial,Vector3,Mesh} from 'three'
import {unpack} from './load.js'

export const articulate=lids+chainSkin+skinTransform+`
attribute vec4 binding;
mat4 pose(){
  #ifndef GROOM
  if(binding.w>=29.&&binding.w<=31.)return cycleLink(uv.x);
  #endif
  mat4 a=joint(int(binding.x));
  if(binding.z<.5)return a;
  mat4 b=joint(int(binding.y));
  float t=binding.z/255.;
  #ifndef GROOM
  // The silk rows are consecutive. Interpolate the local frame with
  // continuous tangents so the rolled hems do not kink between stations.
  const int count=${scarfPattern.links+1};
  const int first=JOINT_COUNT-count*${scarfPattern.tails.length};
  int i=int(binding.x);
  if(i>=first){
    int k=(i-first)%count;
    mat4 h=k==0?(b-a):.5*(b-joint(i-1));
    mat4 l=k==count-2?(b-a):.5*(joint(i+2)-a);
    float s=1.-t;
    return a+(b-a)*(t*t*(3.-2.*t))+(h*s-l*t)*(t*s);
  }
  #endif
  return a+(b-a)*t;
}
`

const vertexShader=articulate+`
vec3 sculpt(){return binding.w==24.?animateLid(position,uv.x):position;}
attribute vec4 pigment;
centroid varying vec4 dye;
centroid varying vec3 norm;
centroid varying vec3 pos;
centroid varying vec3 rest;
centroid varying vec2 grain;
flat varying float substance;
centroid varying vec3 dialEye;
void main(){
  mat4 b=pose();
  vec4 p=modelMatrix*b*vec4(sculpt(),1.);
  norm=mat3(modelMatrix)*mat3(b)*normal;
  dye=pigment;
  pos=p.xyz;
  rest=position;
  substance=binding.w;
  grain=uv;
  dialEye=substance==39.?transpose(mat3(modelMatrix*b))*(cameraPosition-p.xyz):vec3(0.);
  gl_Position=projectionMatrix*viewMatrix*p;
}
`
const fragmentShader=materialLight+materials+face+coachwork+weave+optics+cyclometer+`
centroid varying vec4 dye;
centroid varying vec3 norm,pos,rest;
centroid varying vec2 grain;
flat varying float substance;
centroid varying vec3 dialEye;

void main(){
  int m=int(substance);
  if(m==40)m=4;
  if(m==41)m=3;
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
    float patchMask=m==1?bareSkin(rest):0.;
    if(patchMask>.013){
      float crease;
      vec3 bare=orbitalSkin(rest,crease);
      base=mix(base,bare,patchMask);
      N=normalize(N+patchMask*(crease*vec3(.4,.86,.05)+fine*.136));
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
      if(m==2&&rest.x>.218&&rest.y<1.516&&rest.y>1.082){
        float t=grain.x,w=grain.y*2.-1.;
        float angle=t-.062*abs(w)+.013*w-.006*sin(7.*t);
        float q=angle*51.2;
        float root=noise(rest*20.);
        float slot=fract(sin(floor(q)*79.547)*521.37);
        float edge=.708+.261*slot+.116*sin(19.*t);
        float notch=1.-smoothstep(.009,.076,abs(fract(q)-.48));
        if(slot>.662&&t>.332&&abs(w)>edge+.182*(1.-notch)&&notch>.38)discard;
        float sheen=pow(sat(1.-nv),1.49);
        float lustre=.427+.303*cos(7.*nv+4.*root)+.116*variable;
        base+=mix(vec3(.04,.086,.096),vec3(.126,.054,.062),lustre)*(.092+.373*sheen);
        base*=.89+.133*root+.065*sin(1353.*angle)*vis;
        veil=.221+.187*t;
        ao=.174+.826*ao;
      }
      if(rest.y>2.3){
        veil=.827;
        ao=max(.846,ao);
      }
    }else{
      base*=.971+.037*variable+.057*fine.z*crisp;
      ao=.215+.785*ao;
    }
    lit=featherLight(linearize(base),N,V,ao,shade,veil);
    if(patchMask>.01){
      vec3 eyeSkin=pbr(linearize(base),N,V,max(.866,ao),shade,.0,.568,.511,0.);
      lit=mix(lit,eyeSkin,patchMask);
    }
  }else if(m==11){
    lit=crownGlass(pos,rest,grain,N,V,ao,shade);
  }else if(m==7||m==8){
    lit=cravat(base,pos,rest,grain,N,V,ao,shade,m==8);
  }else if(m==39){
    lit=speedometer(pos,rest,dialEye,N,V,ao,shade,lightArea);
  }else if(m==32){
    lit=lampGlass(rest,N,V,ao,shade);
  }else if(m==12){
    lit=linearize(base)*mix(1.34,3.741,lamp);
  }else{
    // Pores, the layered keratin of the two mandibles and the wrinkled,
    // translucent pouch have different optical responses.
    if(m==17){
      float u=grain.x;
      float a=grain.y*2.-1.;
      float taut=smoothstep(.089,.731,u);
      // Dense, almost cellular creases at the hinge gradually unfold into
      // long, translucent pleats. Their widths follow the local tension.
      vec3 p=vec3(rest.x,rest.y+.157*rest.x,abs(rest.z));
      float mass=noise(p*vec3(8.,18.,17.));
      float fibre=noise(p*vec3(31.-19.*taut,242.,154.));
      float vein=noise(p*vec3(41.-30.*taut,553.,287.));
      float cell=noise(p*vec3(276.,349.,299.));
      float pores=noise(rest*698.);
      float deep=1.-smoothstep(.008,.138,abs(cell-.487+pores*.05));
      float hinge=cell*.742+pores*.203-deep*.511;
      float lines=sin(66.*a+6.7*u+mass*4.+fibre*.644);
      float longFold=fibre*.731+vein*.594+.161*lines;
      float wrinkle=mix(hinge,longFold,.21+.752*taut);
      float broad=noise(p*vec3(15.,112.,101.));
      base*=.837+.218*mass+.136*(longFold-.573);
      base*=1.+(.208*wrinkle-.093)*crisp;
      base=mix(base,vec3(1.,.756,.176),.116);
      base+=vec3(.056,.041,.023)*(broad-.5);
      float ht=.00086*wrinkle+.00049*broad+.00021*pores;
      N=emboss(pos,N,ht,crisp);
      rough=.572+.149*pores;
      wax=.883;
    }else if(m==19||m==9||m==25){
      vec3 p=vec3(rest.x,rest.y+rest.x*.18,rest.z);
      float cortex=noise(p*vec3(16.,113.,217.));
      float faint=noise(p*vec3(7.,39.,63.));
      float crackle=noise(p*vec3(105.,362.,353.));
      float dry=noise(p*vec3(29.,261.,273.));
      float spot=noise(p*233.);
      float bruise=noise(p*68.);
      float streak=noise(p*vec3(64.,399.,537.));
      float loss=smoothstep(.741,.982,.58*bruise+.73*spot-.146*streak);
      base*=.754+.163*cortex+.169*faint+.16*dry+.187*(crackle-.5)*crisp;
      float cool=1.-smoothstep(.297,.864,rest.x);
      base=mix(base,mix(vec3(.976,.725,.441),vec3(.824,.789,.727),cool),
        (.456*loss+.136*crackle)*crisp);
      float pits=1.-smoothstep(.013,.14,spot);
      base*=1.-.277*pits*crisp;
      float ht=.000204*streak+.000271*crackle+.00022*cortex+.00016*dry-.000417*pits;
      N=emboss(pos,N,ht,crisp);
      rough=.386+.159*dry-.117*loss;
      wax=.646;
      coat=m==25?.0:.053;
    }else if(m==18||m==22||m==14||m==26||m==28){
      float pores=noise(rest*247.);
      float macula=noise(rest*86.);
      float speckle=noise(rest*428.);
      vec2 q=rest.xz*1.85+rest.y*vec2(.69,2.);
      float grooved=texture(weather,q).g;
      float ridge=0.;
      if(m==22||m==28){
        float toe=m==28?1.:0.;
        vec2 q=grain*mix(vec2(43.772,22.),vec2(31.3,9.),toe);
        q+=vec2(.57*macula+.29*pores,.52*pores+.24*speckle);
        vec2 edge=scaleCells(q);
        float scales=1.-smoothstep(.021,.271,edge.x);
        float fade=1.-smoothstep(.22,.69,max(fwidth(q.x),fwidth(q.y)));
        float band=q.x*.861+.095*edge.y;
        float scute=1.-smoothstep(.012,.181,abs(fract(band)-.5));
        ridge=fade*mix(scales,scute,toe*.544);
        base*=.922+.114*edge.y*fade+.093*macula-ridge*.166;
        base=mix(base,vec3(.729,.433,.301),.151*scales);
      }
      if(m==26){
        float stretch=grain.y+.036*macula;
        float cord=smoothstep(.682,.99,cos(stretch*17.99));
        base=mix(base,vec3(.941,.674,.359),.271*cord);
        ridge=cord*.37;
      }
      base*=.811+.182*pores+.109*grooved+.101*macula;
      float displacement=.000691*pores+.00041*speckle-.000428*ridge;
      N=emboss(pos,N,displacement,crisp);
      rough=.577+.116*fine.x;
      wax=m==26?.978:.677;
    }else if(m==27){
      base*=.823+.24*noise(rest*157.);
      N=normalize(N+fine*.059*crisp);
      wax=.134;
      rough=.414;
    }else if(m==24){
      float crease;
      vec3 pigments=orbitalSkin(rest,crease);
      base=mix(pigments,base,smoothstep(.31,.98,grain.x));
      base*=1.+.6*crease;
      ao=max(.867,ao);
      vec3 derivative=cross(dFdx(pos),dFdy(pos));
      vec3 geometric=derivative*inversesqrt(max(1.e-22,dot(derivative,derivative)));
      N=normalize(mix(N,geometric,.52*blink)+fine*.142+vec3(.31,.78,.21)*crease);
      rough=.515-.282*smoothstep(.91,.99,grain.x);
      wax=.531;
    }else if(m==10||m==13||m==23){
      if(m==23)base=irisColor(rest,crisp);
      ao=max(.854,ao);
      rough=.096;
      coat=.417;
    }else if(m==37){
      base=handbell(rest,pos,N,lightArea,rough);
      metal=.946;
      coat=.223;
    }else if(m==3||m==4||m==16||(m>=29&&m<=31)){
      float d=noise(rest*42.);
      rough=(m==16?.269:.153)+.162*d+.091*fine.z;
      metal=m==16?.727:.961;
      if(m==29)rough=.347+.19*fine.y;
      base*=.894+.184*d;
      N=normalize(N+fine*.016);
    }else if(m==38){
      base=flightBadge(rest,N,pos,base,metal);
      rough=.269;
      coat=.463;
    }else if(m==33||m==34){
      base=rubber(rest,pos,N,crisp,m,base,rough);
    }else if(m==6||m==5||m==36){
      float hide=noise(rest*221.);
      if(m==6||m==36){
        vec3 detail;float r;
        vec3 leather=outcrop(rest*4.46,N,9.,detail,r);
        base*=vec3(.779)+.817*leather;
        N=normalize(N+detail*.51);
      }
      base*=.901+.179*hide;
      N=normalize(N+fine*.109*crisp);
      rough=m==5?.786:.492;
      coat=m==5?.0:.066;
      if(m==36){
        vec2 hole=fract(grain*vec2(73.,23.))-.5;
        float d=1.-smoothstep(.129,.217,length(hole));
        float f=1.-smoothstep(.1,.511,fwidth(grain.x)*73.);
        base*=1.-.677*d*f;
        N=emboss(pos,N,-d*.0017,f);
      }
    }else if(m==15){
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
      if(m==35)base=inscription(rest,base);
      float grit=noise(rest*476.);
      float soot=noise(rest*49.);
      float dust=smoothstep(.776,.993,grit*.579+soot*.563);
      base*=.953+.086*soot;
      base=mix(base,vec3(.471,.309,.167),.261*dust*crisp);
      rough=.19+.081*soot+.112*dust;
      metal=.129;
      N=normalize(N+fine*.021*crisp);
      coat=.539;
    }
    lit=pbr(linearize(base),N,V,ao,shade,metal,rough,wax,coat);
    if(lensAmount>.001&&metal>.4){
      vec3 r=reflect(-V,N);
      vec3 k=fresnel(mix(vec3(.039),linearize(base),metal),nv)*(.99-.29*rough);
      vec3 live=glassWorld(r,rough)-environment(r,rough);
      lit+=live*k*ao*(.579+.421*ao);
    }
    if(m==23||m==10){
      vec3 sky=reflect(-V,N);
      vec3 disk=normalize(vec3(.09,.924,.206)+.293*V);
      float catchlight=pow(sat(dot(sky,disk)),268.);
      float accent=pow(sat(dot(sky,normalize(disk+vec3(.164,.0,.107)))),527.);
      lit+=linearize(fillTint)*(.728*catchlight+.194*accent)*ao;
    }
  }
  if(m!=39)lit+=extra(pos,N,linearize(base));
  gl_FragColor=vec4(encode(lit),mask);
}
`
export function studioLight(){
  return {
    ...lensUniforms(),...shadowUniforms(),...terrainUniforms(),...headlightUniforms(),linkMatrices:driveTexture(),
    sun:{value:new Vector3(.52,.84,.24).normalize()},
    keyTint:{value:new Vector3(1.15,1.089,1.012)},
    fillTint:{value:new Vector3(.72,.8,.93)},
    bounceTint:{value:new Vector3(.53,.448,.531)},
    zenithTint:{value:new Vector3(.23,.57,.77)},
    lamp:{value:0},gust:{value:0},clock:{value:0},blink:{value:0},mask:{value:1}
  }
}
export async function actor(light=studioLight()){
  const [model,domes,atlas,ink,dial]=await Promise.all([unpack(),loadDomes(),library(),loadInk(),loadDial()])
  Object.assign(light,domes,atlas,ink,dial,{weather:{value:weatherMap()}})
  light.jointRows=skinPalette(model.palette)
  aimSky(light)
  const material=new ShaderMaterial({
    uniforms:light,
    defines:{JOINT_COUNT:model.palette.length},
    vertexShader,fragmentShader
  })
  const mesh=new Mesh(model.geometry,material)
  mesh.frustumCulled=false
  const plumes=groom(model,light,articulate)
  const remiges=flightFeathers(light)
  const spin=wheelExposure(model,light)
  mesh.add(plumes.mesh,remiges.mesh,spin.mesh)
  return {...model,mesh,light,plumes,remiges,detail(n,speed=0,frozen=false){
    model.detail(n)
    spin.use(speed,frozen)
    plumes.detail(n===0?1:.258)
  }}
}
