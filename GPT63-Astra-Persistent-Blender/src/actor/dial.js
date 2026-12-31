import {cyclometer as readout} from './cyclometer.js'
import {TextureLoader} from 'three'
import dial from '../../assets/dial.webp'

export async function loadDial(){
  const tex=await new TextureLoader().loadAsync(dial)
  tex.anisotropy=8
  const value=new Float32Array(6)
  return {
    enamel:{value:tex},
    instrument:{value,update(speed,distance){
      readout(value,speed,distance)
    }}
  }
}

// Read the pointer, hub and scale on three distinct planes under the crown
// glass. Light from the engraved enamel passes through the crystal twice.
export const cyclometer=`
uniform sampler2D enamel;
uniform float instrument[6];
vec3 drum(vec2 p,float blur,vec3 paint){
  vec2 w=(p+vec2(0.,.512))*vec2(1.721,6.68);
  if(max(abs(w.x),abs(w.y))<.51){
    float x=clamp((w.x+.5)*5.,0.,4.9999);
    float y=instrument[1+int(x)];
    float scroll=y+.5-.992*w.y;
    vec2 uv=vec2((32.+96.*(mod(floor(scroll),10.)+fract(x)))/1024.,
                 (1.-fract(scroll))/9.);
    float glyph=textureLod(enamel,uv,max(0.,log2(blur*766.))).r;
    vec3 seat=x>=4.?vec3(.815,.162,.057):vec3(.05,.099,.125);
    float seam=smoothstep(.428,.5,abs(fract(x)-.5));
    vec3 dial=mix(seat,vec3(.987,.951,.786),glyph);
    dial*=1.-.723*seam-.241*sq(2.*w.y);
    float frame=1.-smoothstep(.441,.499,max(abs(w.x),abs(w.y)));
    paint=mix(paint,dial,frame);
  }
  return paint;
}
float pointer(vec2 p,float spread){
  float w=.044-.029*p.y+.022*(1.-smoothstep(-.205,-.117,p.y));
  float bound=max(abs(p.x)-w,max(p.y-.886,-p.y-.277));
  return 1.-smoothstep(-spread,spread,bound);
}
vec3 speedometer(vec3 P,vec3 rest,vec3 localEye,vec3 N,vec3 V,float ao,float shade,float footprint){
  vec3 n=normalize(vec3(-.682,.73135,0.));
  vec3 u=vec3(n.y,-n.x,0.);
  vec3 rel=rest-vec3(.636,1.322,-.108);
  float cosine=dot(n,localEye);
  vec2 ray=vec2(localEye.z,dot(u,localEye))/max(.137,cosine);
  float depth=dot(n,rel);
  float r=.0499;
  vec2 lid=vec2(rel.z,dot(u,rel));
  vec2 p=(lid-ray*(depth+.0035))/r;
  vec2 g=(lid-ray*(depth+.00129))/r;
  vec2 h=(lid-ray*(depth+.00085))/r;
  float scale=clamp(footprint/r,.0004,1.);
  float edge=length(p);
  vec2 st=clamp(.5+.5*p,.0,1.);
  vec3 ink=textureLod(enamel,vec2(st.x,(1.+8.*st.y)/9.),max(.0,log2(scale*512.))).rgb;
  ink=drum(p,scale,ink);
  ink*=1.-.468*smoothstep(.828,.988,edge);
  ink*=.974+.053*noise(rest*1344.);
  float angle=instrument[0];
  vec2 a=vec2(cos(angle),-sin(angle));
  mat2 transform=mat2(a.x,-a.y,a.y,a.x);
  vec2 q=transform*g;
  vec2 w=transform*(p-vec2(.019,-.029));
  float visibility=1.-smoothstep(.1,.49,scale);
  ink*=1.-.36*visibility*pointer(w,.036+scale);
  vec3 red=mix(vec3(.62,.043,.016),vec3(.983,.199,.073),smoothstep(-.047,.017,q.x));
  ink=mix(ink,red,visibility*pointer(q,scale*.683));
  ink=mix(ink,vec3(.082,.142,.188),smoothstep(.124,.157,length(q))*
    (1.-smoothstep(.151,.182,length(q)))*visibility);
  vec3 base=linearize(ink);
  vec3 lit=base*(softSky(N)*.91+directTint()*sat(.277+.823*dot(N,sun))*(1.-.843*shade));
  lit+=base*(.064+lamp*vec3(.677,.525,.223));
  lit+=.241*extra(P,N,base);
  float pin=length(h);
  vec3 jewel=mix(vec3(.117,.068,.016),vec3(.889,.501,.199),smoothstep(.032,.071,pin));
  jewel+=vec3(.927,.891,.743)*exp(-413.*dot(h-vec2(.043),h-vec2(.043)));
  lit=mix(lit,jewel,(1.-smoothstep(.09-scale*.72,.09+scale*.72,pin))*visibility);
  float lip=smoothstep(.972,1.002,edge);
  lit=mix(lit,vec3(.043,.053,.067),lip);
  float glint=.022+.614*fifth(1.-sat(dot(N,V)));
  vec3 film=glassWorld(reflect(-V,N),.089)*glint;
  film+=ggx(sun,V,N,vec3(.012),.152)*directTint()*(1.-shade);
  return lit*(1.-glint)*(.746+.254*ao)+film;
}
`
