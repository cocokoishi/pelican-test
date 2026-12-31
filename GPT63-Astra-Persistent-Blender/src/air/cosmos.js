import {
  BufferAttribute,BufferGeometry,Matrix3,Matrix4,Points,RepeatWrapping,
  ShaderMaterial,TextureLoader,Vector3,Vector4
} from 'three'
import {luster} from '../render/layers.js'
import {moonCentre,moonRadius} from './luna.js'
import galaxy from '../../assets/sky/galaxy.webp'
import luna from '../../assets/sky/luna.webp'
import stars from '../../assets/sky/stars.wing'

const vertexShader=`
attribute vec4 tone;
uniform float heightPx,seconds,stars;
uniform vec3 lunarPosition;
uniform mat3 milkyWay;
varying vec3 light;
varying float glow;
void main(){
  vec3 d=position*milkyWay;
  float above=smoothstep(.013,.223,d.y);
  float air=above*smoothstep(.046,.912,stars);
  float occult=1.-smoothstep(.983,1.012,length(d-lunarPosition)/${moonRadius});
  air*=1.-occult*smoothstep(.361,.874,stars);
  vec3 p=mat3(viewMatrix)*d;
  if(air<=.0||p.z>-.037){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
  vec4 s=projectionMatrix*vec4(p,1.);
  gl_Position=s.xyww;
  float phase=14741.*dot(d,vec3(.856,.614,.157));
  float flicker=1.+.128*sin(phase+seconds*3.967)+.076*sin(1.137*phase+seconds*6.72);
  glow=.137+.863*pow(tone.w,1.262);
  float extent=heightPx*projectionMatrix[1][1]*.001018;
  gl_PointSize=clamp((.88+glow*4.395)*extent,3.,28.);
  float gain=(.192+1.443*pow(tone.w,1.68))*flicker;
  light=air*mix(tone.rgb,vec3(.761,.86,1.),.163)*gain;
}
`
const fragmentShader=`
varying vec3 light;
varying float glow;
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  float r=dot(q,q);
  float value=exp(-r*(4.427+21.664*glow))+.267*exp(-r*3.54)*glow;
  vec2 f=abs(q);
  float spikes=exp(-2.661*f.x-31.*f.y)+exp(-3.741*f.y-31.*f.x);
  value+=glow*spikes*.317;
  gl_FragColor=vec4(light*value,1.);
}
`

export const stellar=`
uniform sampler2D galactic;
uniform mat3 milkyWay;
vec3 galaxy(vec3 d){
  vec3 g=milkyWay*d;
  vec2 coord=vec2(.5+atan(g.z,g.x)*.159154943,.5+asin(clamp(g.y,-1.,1.))*.318309886);
  vec3 v=textureLod(galactic,coord,.24).rgb;
  vec3 lane=textureLod(galactic,coord,3.751).rgb;
  vec3 gas=pow(v+.263*lane,vec3(1.371))*vec3(.388,.436,.661);
  vec3 core=(v-lane)*max(vec3(0.),v)*vec3(.38,.45,.459);
  return max(vec3(.0),gas+core);
}
`
export async function cosmos(u){
  const loader=new TextureLoader()
  const [color,height]=await Promise.all([loader.loadAsync(galaxy),loader.loadAsync(luna)])
  color.wrapS=RepeatWrapping
  color.anisotropy=4
  const x=new Vector3(.36,.596,.697).normalize()
  const y=new Vector3(.31,.617,-.72).projectOnPlane(x).normalize()
  const z=new Vector3().crossVectors(x,y)
  const basis=new Matrix3().setFromMatrix4(new Matrix4().makeBasis(x,y,z)).transpose()
  u.lunar={value:height}
  u.galactic={value:color}
  u.lunarPosition={value:new Vector3(...moonCentre).normalize()}
  u.milkyWay={value:basis}
  const count=stars.length/8
  const pos=new Float32Array(count*3)
  const tone=new Uint8Array(count*4)
  const view=new DataView(stars.buffer,stars.byteOffset,stars.byteLength)
  for(let i=0;i<count;i++){
    const lon=(view.getUint16(i*8,true)/65535-.5)*Math.PI*2
    const lat=(.5-view.getUint16(i*8+2,true)/65535)*Math.PI
    pos[3*i]=Math.cos(lon)*Math.cos(lat)
    pos[3*i+1]=Math.sin(lat)
    pos[3*i+2]=Math.sin(lon)*Math.cos(lat)
    tone.set([stars[8*i+5],stars[8*i+6],stars[8*i+7],stars[8*i+4]],4*i)
  }
  const field=new BufferGeometry()
  field.setAttribute('position',new BufferAttribute(pos,3))
  field.setAttribute('tone',new BufferAttribute(tone,4,true))
  const px={value:900}
  const lights=new Points(field,new ShaderMaterial({vertexShader,fragmentShader,...luster,
    uniforms:{heightPx:px,seconds:u.seconds,stars:u.stars,lunarPosition:u.lunarPosition,milkyWay:u.milkyWay}}))
  const rect=new Vector4()
  lights.onBeforeRender=renderer=>{px.value=renderer.getCurrentViewport(rect).w}
  lights.renderOrder=-8
  lights.frustumCulled=false
  return lights
}
