import {TextureLoader} from 'three'
import transfers from '../../assets/coachwork.webp'
export async function loadInk(){
  const tex=await new TextureLoader().loadAsync(transfers)
  tex.anisotropy=8
  return {inkSheet:{value:tex},strike:{value:0}}
}
export const coachwork=`
uniform sampler2D inkSheet;
uniform float strike;
vec2 inks(vec2 coord,float row) {
  float gate=1.-step(.498,max(abs(coord.x-.5),abs(coord.y-.5)));
  vec2 uv=vec2(coord.x,(3.-row+coord.y)*.25);
  return texture(inkSheet,uv).rg*gate;
}
vec3 lampGlass(vec3 rest,vec3 N,vec3 V,float ao,float shadow){
  vec2 q=(rest.yz-vec2(1.035,0.))/.0693;
  float r=length(q);
  float a=atan(q.y,q.x);
  float cutoff=smoothstep(.0,.091,r);
  float rings=sin(191.*r+sin(a*14.11)*.625);
  float grooves=sin(81.*q.y+q.x*.667);
  float facet=.5+.5*cos(32.*a+2.*cos(r*9.173));
  float kerb=1.-smoothstep(.0,.078,abs(r-.791));
  vec3 lens=normalize(N+vec3(.026*rings,grooves*.069,rings*.057));
  vec3 col=pbr(vec3(.274,.228,.145),lens,V,ao,shadow,.669,.181,.0,.491);
  float intensity=.214+1.679*lamp+.321*strike;
  float reflector=.33+.353*facet+.163*rings-.086*grooves;
  float bowl=(.467+.732*reflector)*(.457+smoothstep(.528,.879,r))-.24*kerb;
  bowl*=1.-smoothstep(.856,1.016,r);
  float socket=1.-smoothstep(.157,.286,r);
  float filament=exp(-sq(r*6.21))+.415*exp(-sq(q.x*33.)-sq(q.y*7.1));
  col+=vec3(1.,.757,.384)*intensity*max(0.,bowl*cutoff)*(.981-.762*socket);
  col+=vec3(1.,.891,.597)*filament*(.834+4.12*intensity);
  return col;
}
vec3 rubber(vec3 rest,vec3 P,inout vec3 n,float crisp,int material,vec3 base,out float rough){
  vec2 hub=vec2(.775*sign(rest.x),.46);
  vec2 q=rest.xy-hub;
  float r=length(q);
  float angle=atan(q.y,q.x)/(2.*pi);
  float s=abs(rest.z);
  float spot=noise(rest*164.);
  float dust=noise(rest*35.);
  float h=0.;
  if(material==33){
    float band=1.-smoothstep(.0235,.026,s);
    float circum=angle*152.;
    float tread=abs(fract(circum+1.346*s*32.)-.5);
    float shoulder=1.-smoothstep(.018,.071,abs(s-.0144)*119.);
    float ring=1.-smoothstep(.014,.049,abs(s-.0076)*71.);
    float key=1.-smoothstep(.093,.17,tread);
    float wear=smoothstep(.002,.027,s);
    float visibility=1.-smoothstep(.251,.772,fwidth(circum));
    float channel=sat(key*.766*band*(.56+.44*wear)+ring+.81*shoulder)*visibility;
    base*=.729+.37*spot+.232*dust;
    base+=vec3(.078,.072,.062)*band*(1.-.738*wear)*(.47+.65*dust);
    base*=1.-.395*channel;
    h=-channel*.000838+.000293*spot;
    rough=.692+.184*dust;
  }else{
    base*=.771+.389*dust+.156*spot;
    float along=fract((angle-.25)*2.+.5)-.5;
    vec2 uv=vec2(.5-along*7.11*sign(rest.z),.5+(r-.4061)/.0199);
    vec2 mark=inks(uv,1.);
    base=mix(base,vec3(.13,.096,.071),mark.x);
    base=mix(base,vec3(.531,.097,.049),mark.y);
    float cord=.5+.5*sin(1643.*angle);
    h=spot*.000421+.000207*cord;
    rough=.635;
  }
  n=emboss(P,n,h,crisp);
  return base;
}
vec3 inscription(vec3 rest,vec3 base){
  vec2 tangent=normalize(vec2(.666,.536));
  vec2 up=vec2(-tangent.y,tangent.x);
  vec2 q=rest.xy-(vec2(-.118,.428)+vec2(.666,.536)*.542);
  vec2 uv=vec2(dot(q,tangent)*sign(rest.z)/.33,dot(q,up)/.0611)+.5;
  vec2 paint=inks(uv,0.);
  float aged=noise(rest*266.);
  base=mix(base,vec3(.584,.071,.026),paint.x*(.957+.041*aged));
  base=mix(base,vec3(.881,.513,.134),paint.y);
  return base;
}
`
