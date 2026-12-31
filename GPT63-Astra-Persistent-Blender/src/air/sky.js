import {stellar} from './cosmos.js'
import {moon} from './luna.js'
import {horizonSea} from './ocean-horizon.js'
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
const fragmentShader=air+domes+horizonSea+stellar+moon+`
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
  float night=smoothstep(.196,.941,stars);
  float disc=.014;
  if(night>.0001){
    vec3 blue=mix(horizon,vec3(.016,.039,.111),smoothstep(.0,.47,h));
    vec3 sidereal=mix(blue,sky,.173);
    sidereal+=galaxy(d)*smoothstep(.013,.234,h);
    sky=mix(sky,sidereal,night);
  }
  float radius=length(sun-d);
  float halo=.22*exp(-q*4.8)+.26*exp(-q*27.)+.39*exp(-q*162.);
  sky+=sunColor*halo*mix(.241,.188,stars);
  sky=satellite(d,sky,night);
  if(h>.016){
    vec2 p=d.xz/(.2+h);
    vec2 uv=p*vec2(.111,.233)+seconds*.00053;
    vec2 w=texture2D(weather,uv).rg;
    float n=texture2D(weather,uv*vec2(2.7,5.3)+.124*w.g).r;
    float cirrus=smoothstep(.48,.94,w.r*.68+n*.43)*.48;
    cirrus+=smoothstep(.54,.84,texture2D(weather,uv*5.+.027*w).g)*.13;
    sky=mix(sky,cloudLight,cirrus*smoothstep(.016,.29,h)*(.31-.23*stars));
  }
  vec3 disk=vec3(1.39,1.31,1.17);
  float solar=(1.-smoothstep(.183,.48,stars))*(1.-smoothstep(disc*.97,disc*1.03,radius));
  return mix(sky,disk,solar);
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
