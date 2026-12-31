import {domes} from './domes.js'
import {Mesh,PlaneGeometry,ShaderMaterial} from 'three'
import {air} from './common.js'

const vertexShader=`
varying vec3 vRay;
void main(){
  vec3 ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
  vRay=ray*mat3(viewMatrix);
  gl_Position=vec4(position.xy,1.,1.);
}
`
const fragmentShader=air+domes+`
varying vec3 vRay;
vec3 vault(vec3 d){
  float h=max(d.y,0.);
  float sunCos=max(dot(d,sun),.0);
  float q=1.-sunCos;
  // Photometric calibration with a soft shoulder. The horizon band is
  // shared with the ocean and the aerial perspective of the geometry.
  vec3 light=skyLight(d,0.);
  vec3 c=light*(1.04-.22*stars);
  vec3 sky=pow(c/(.69+c*.68),vec3(.47));
  vec3 gradient=mix(low,high,smoothstep(.01,.76,h));
  sky=mix(sky,gradient,.245+.091*stars);
  sky=mix(horizon,sky,1.-exp(-h*17.5));
  float disc=mix(.014,.092,stars*stars);
  float radius=length(sun-d);
  float halo=.22*exp(-q*4.8)+.26*exp(-q*27.)+.39*exp(-q*162.);
  sky+=sunColor*halo*mix(.241,.188,stars);
  if(h>.016){
    vec2 p=d.xz/(.2+h);
    vec2 uv=p*vec2(.111,.233)+seconds*.00053;
    vec2 w=texture2D(weather,uv).rg;
    float n=texture2D(weather,uv*vec2(2.7,5.3)+.124*w.g).r;
    float cirrus=smoothstep(.48,.94,w.r*.68+n*.43)*.48;
    cirrus+=smoothstep(.54,.84,texture2D(weather,uv*5.+.027*w).g)*.13;
    sky=mix(sky,cloudLight,cirrus*smoothstep(.016,.29,h)*(.31-.23*stars));
    if(stars>.015){
      vec2 s=d.xz/(.7+h)*137.;
      vec2 grid=floor(s);
      float r=hash(grid);
      float l=length(fract(s)-vec2(.22+.56*hash(grid+1.),.22+.56*hash(grid+2.)));
      float st=smoothstep(.962,.999,r)*exp(-l*l*129.)*(.81+.19*sin(seconds*2.8+154.*r));
      float band=exp(-32.*sq(dot(d,normalize(vec3(.42,.42,.91)))+.05));
      float milk=smoothstep(.23,.9,w.r*.67+n*.58);
      sky+=stars*(vec3(.9,.92,1.)*st+vec3(.119,.153,.228)*band*milk)*smoothstep(.016,.23,h);
    }
  }
  float moon=stars*stars;
  vec3 disk=mix(vec3(1.39,1.31,1.17),vec3(.94,1.,1.14),moon);
  if(radius<disc*1.09){
    vec2 uv=(d.xy-sun.xy)/disc;
    vec2 m=texture2D(weather,uv*.33).rg;
    disk-=moon*(.15*vec3(m.r*m.g)+.094*m.r);
  }
  return mix(sky,disk,1.-smoothstep(disc*.97,disc*1.03,radius));
}
vec3 ocean(vec3 ray){
  float t=max(.1,cameraPosition.y)/max(-ray.y,.0001);
  vec2 p=cameraPosition.xz+ray.xz*t;
  float tm=mod(seconds,4800.);
  vec2 flow=vec2(.71,-.41)*tm;
  vec2 far=texture2D(weather,(p+flow)/806.).rg;
  vec2 m=texture2D(weather,(p+flow*2.)*vec2(.028,.057)).rg;
  vec2 q=texture2D(weather,(p-flow)*vec2(.075,.181)+m*.09).rg;
  vec2 hi=texture2D(weather,(p+flow*.81)*vec2(.15,.49)+q*.089).rg;
  vec2 slope=(m-.48)*.32+(q-.48)*.30+(hi-.48)*.11;
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 ref=reflect(ray,N);
  float glint=max(0.,dot(ref,sun));
  float blaze=pow(glint,162.);
  float fres=pow(1.-max(.0,-dot(ray,N)),4.);
  float patchwork=smoothstep(.18,.89,far.r+.135*far.g);
  vec3 water=mix(deep,lagoon,.13+.55*patchwork+.16*m.r+.141*q.r);
  float crest=smoothstep(.682,.82,.52*q.r+.24*m.r+.24*hi.r);
  water=mix(water,cloudLight,crest*.57);
  vec3 reflection=mix(horizon,low,smoothstep(.02,.7,ref.y));
  water=mix(water,reflection,.72*fres+.041);
  water+=sunColor*(.09*pow(glint,12.)+.45*blaze+1.02*pow(glint,859.));
  return mix(water,horizon,(1.-exp(-t/(rangeFog*2.6)))*.85+.15*(1.-smoothstep(.0,.21,-ray.y)));
}
void main(){
  vec3 d=normalize(vRay);
  vec3 c=d.y<0.?ocean(d):vault(d);
  c=mix(horizon,c,smoothstep(.0,.022,abs(d.y)));
  c=mix(c,hazeAt(d),eyeCloud*.86);
  gl_FragColor=vec4(c,1.);
}
`
export function sky(u){
  const m=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({uniforms:u,
    vertexShader,fragmentShader,depthWrite:false}))
  m.frustumCulled=false
  m.renderOrder=999
  return m
}
