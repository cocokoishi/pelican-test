import {softDepth,luster} from '../render/layers.js'
import {
  InstancedBufferAttribute,InstancedBufferGeometry,
  Mesh,PlaneGeometry,ShaderMaterial
} from 'three'

// Haloes are fixed to real lamp centres. A depth test hides them when the
// stem goes behind the carriage or an arch. No whole-screen overlay.
const vertexShader=`
attribute vec3 anchor;
attribute vec4 tint;
attribute vec3 drive;
uniform float seconds;
uniform float night;
varying vec3 light;
varying vec2 q;
void main(){
  vec4 p=viewMatrix*vec4(anchor,1.);
  float d=-p.z;
  float halo=drive.z;
  float visible=(1.-smoothstep(.618*halo,halo,d))*smoothstep(.18,2.2,d);
  if(visible<=.0){gl_Position=vec4(2.,2.,2.,1.);return;}
  float flash=drive.y>0.?pow(.5+.5*cos(seconds*drive.y-drive.x),6.):.5;
  float energy=.414+.718*flash;
  q=position.xy*2.;
  float r=tint.w*(.596+.244*energy)*(.96+.26*night);
  p.xy+=q*r;
  p.z+=.077*r;
  light=tint.rgb*energy*visible;
  gl_Position=projectionMatrix*p;
}
`
const fragmentShader=softDepth+`
varying vec3 light;
varying vec2 q;
void main(){
  float r=dot(q,q);
  float soft=.79*exp(-134.*r)+.114*exp(-14.*r)+.043*exp(-3.5*r);
  float ray=.292*exp(-7.8*abs(q.x)-84.*abs(q.y));
  float star=.116*exp(-101.*abs(q.x)-13.*abs(q.y));
  gl_FragColor=vec4(light*(soft+star+ray)*visibleThrough(.037),1.);
}
`
export function beacons(u,points){
  const base=new PlaneGeometry(1,1)
  const shape=new InstancedBufferGeometry()
  shape.index=base.index
  shape.setAttribute('position',base.attributes.position)
  const a=[],d=[],r=[]
  for(const [p,color,radius,phase=0,speed=0,range=431] of points){
    a.push(p.x,p.y,p.z)
    d.push(phase,speed,range)
    r.push(...color,radius)
  }
  function field(name,data,n){
    shape.setAttribute(name,new InstancedBufferAttribute(new Float32Array(data),n))
  }
  field('anchor',a,3)
  field('drive',d,3)
  field('tint',r,4)
  shape.instanceCount=points.length
  const material=new ShaderMaterial({vertexShader,fragmentShader,uniforms:{
    seconds:u.seconds,night:u.stars,layerDepth:u.layerDepth,resolved:u.resolved
  },...luster})
  const lamps=new Mesh(shape,material)
  lamps.frustumCulled=false
  lamps.renderOrder=5
  return lamps
}
