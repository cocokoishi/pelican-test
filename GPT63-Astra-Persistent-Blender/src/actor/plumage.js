import {specimen} from './skull.js'
import {TextureLoader} from 'three'
import wing from '../../assets/natural/wing.webp'
import epidermis from '../../assets/natural/keratin.webp'
export async function plumage(){
  const loader=new TextureLoader()
  const [mantle,skin]=await Promise.all([wing,epidermis].map(src=>loader.loadAsync(src)))
  mantle.anisotropy=skin.anisotropy=8
  return {mantleColor:{value:mantle},keratinColor:{value:skin}}
}

// The facial reference is registered to the millimetre grid of the skull
// at bind time. The two eyes remain separate three-dimensional organs:
// displace the sampled coordinate past the limbus, including during blinks.
export const birdSurface=specimen+`
uniform sampler2D mantleColor,keratinColor;
vec3 skullLayer(vec3 p,float lid){
  p=skullReference(p);
  vec2 q=vec2(p.x+.3305,2.727-p.y);
  float front=smoothstep(.577,.683,q.x)*(1.-smoothstep(.053,.129,abs(p.z)));
  q.x=mix(q.x,min(.638,q.x),front);
  q.y+=.018*front;
  vec2 edge=q-vec2(.555,.171);
  float t=length(edge);
  q=vec2(.555,.171)+edge*max(1.,(.0336+lid*.0032)/max(.00001,t));
  return texture2D(keratinColor,vec2(q.x/1.774,1.-q.y/.887)).rgb;
}
float maskEdge(vec3 p){
  p=skullReference(p);
  vec2 q=vec2(p.x+.3305,2.727-p.y);
  float left=.461+.571*(q.y-.123)-.014*sin((q.y-.124)*21.);
  float cap=.112+2.19*(q.x-.559)*(q.x-.559);
  float e=min(min(q.x-left,q.y-cap),.298-.214*(q.x-.55)-q.y);
  return smoothstep(-.016,.004,e)*smoothstep(.003,.021,abs(p.z)+max(.0,.018-p.x*.046));
}
vec3 mantleLayer(vec3 p){
  float u=clamp((p.x+1.183)*.691,.012,.988);
  float v=(p.y-1.154-.239*u)/.459;
  v+=.049*sin(p.z*15.97+p.x*5.64)+.074*(abs(p.z)-.289);
  return texture2D(mantleColor,vec2(u,clamp(v,.016,.986))).rgb;
}
vec3 birdColor(vec3 p,vec3 painted,float vane){
  vec3 c=painted;
  if(p.y>1.745){
    vec3 hair=skullLayer(p,0.);
    float close=smoothstep(1.791,2.109,p.y);
    float zoneMask=maskEdge(p);
    float feather=smoothstep(.553,.792,hair.r);
    // Suppress the neutral photographic surround where a silhouette
    // turns out of the registration plane of the scalp.
    float keep=max(zoneMask,feather);
    float cut=smoothstep(.329,.446,2.727-skullReference(p).y);
    keep*=1.-.94*cut*smoothstep(.233,.41,skullReference(p).x+.33)*(1.-smoothstep(.342,.38,2.727-skullReference(p).y));
    vec3 wool=mix(vec3(.956,.899,.836),hair*1.104,keep);
    float cheeks=(1.-smoothstep(2.42,2.474,p.y))*smoothstep(.104,.265,p.x);
    c=mix(c,wool,(.916-.266*cheeks)*close);
    c=mix(c,hair*1.049,zoneMask*.853);
  }
  if(p.y<2.098){
    float blend=1.-smoothstep(1.769,2.098,p.y);
    float cover=smoothstep(.209,.284,abs(p.z))*(1.-smoothstep(-.119,.154,p.x));
    cover*=smoothstep(1.257,1.384,p.y);
    float folded=max(vane,cover);
    vec3 plumage=mantleLayer(p);
    vec2 zoneMask=vec2(.904+(p.x+.115*p.y)*.173,.181+.254*(p.y-1.3)-.26*abs(p.z));
    vec3 soft=texture2D(mantleColor,clamp(zoneMask,vec2(.664,.021),vec2(.985,.42))).rgb;
    c=mix(c,soft*1.123,blend*.526*smoothstep(.34,.66,c.r));
    float black=1.-smoothstep(.323,.668,painted.r);
    vec3 detail=mix(max(plumage*1.121,vec3(.629)),plumage*.289+vec3(.093,.085,.081),black);
    c=mix(c,detail,folded*blend*.574*(1.-smoothstep(.124,.346,p.x)));
  }
  return min(c,vec3(1.048));
}
vec3 cornified(vec3 p,int part,vec3 pigment,out float structure){
  p=skullReference(p);
  vec2 q=vec2(p.x+.3305,2.727-p.y);
  if(part==17){
    q.y-=.006+.006*smoothstep(1.42,1.655,q.x);
    q.x=max(.383,q.x);
  }else if(part==9)q.y+=.004;
  else if(part==19)q.y-=.0008;
  vec2 st=vec2(q.x/1.774,1.-q.y/.887);
  vec3 layer=texture2D(keratinColor,st).rgb;
  vec3 local=textureLod(keratinColor,st,2.6).rgb;
  float detail=1.-smoothstep(.0013,.0117,max(length(dFdx(p)),length(dFdy(p))));
  structure=dot(layer-local,vec3(.251,.631,.118))*detail;
  if(part==17){
    float gold=smoothstep(.08,.234,layer.r-layer.b)*smoothstep(.346,.472,layer.g);
    vec3 tissue=mix(pigment*.912,layer*vec3(1.219,1.216,.997),gold*.926);
    return tissue*(1.+structure*.356);
  }
  float edge=1.-smoothstep(1.669,1.72,q.x);
  float mid=abs(p.z);
  float weight=(.893+.075*smoothstep(.013,.053,mid))*smoothstep(.545,.704,q.x);
  float ivory=1.-smoothstep(.006,.062,abs(layer.r-layer.b));
  weight*=1.-ivory*(1.-smoothstep(.532,.681,layer.r))*.672;
  if(part==25)return mix(pigment,vec3(.211,.099,.085),.623);
  return mix(pigment,layer*1.079,weight*edge)+.211*structure;
}
`
