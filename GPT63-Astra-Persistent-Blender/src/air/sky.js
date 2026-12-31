import {corona} from './sunrise.js'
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
const fragmentShader=air+domes+horizonSea+corona+`
varying vec3 vRay;
vec3 vault(vec3 d){
  float h=max(d.y,0.);
  vec3 L=skyLight(d,.07)*vec3(1.158,1.047,1.006);
  vec3 sky=pow(L/(.953+.692*L),vec3(.4617));
  sky=mix(horizon,sky,1.-exp(-h*28.47));
  float glow=pow(sat(dot(d,sun)),11.);
  sky+=sunColor*glow*(.021+.081*solarDisc.z);
  return sunDisk(d,sky);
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
