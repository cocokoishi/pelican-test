import {
  DoubleSide,DynamicDrawUsage,Group,InstancedBufferAttribute,InstancedBufferGeometry,
  Mesh,PlaneGeometry,ShaderMaterial,Vector3,Vector4
} from 'three'
import {luster} from '../render/layers.js'
import {air} from '../air/common.js'
import {ease} from '../ride/rail.js'
import {TAU,Craft,v,Y} from './workshop.js'
import {lift,procession} from './procession.js'

function makePaper(close){
  const b=new Craft()
  // Height, radius. A light bamboo hoop, a soft square crown and the
  // small folds where the wet paper has been gathered under a rib.
  const profile=close?[
    [-.498,.185],[-.464,.206],[-.223,.267],[-.051,.311],[.152,.329],
    [.316,.327],[.447,.304],[.483,.273],[.5,.186],[.51,.006]
  ]:[[-.492,.183],[-.156,.296],[.158,.332],[.443,.306],[.493,.246],[.5,.001]]
  const n=close?32:8
  let previous
  for(const [y,radius] of profile){
    const start=b.points.length/3
    for(let i=0;i<=n;i++){
      const a=TAU*i/n
      const p=(i% (n/4))/(n/4)
      const r=radius*(1.019-.045*(1.+cos(p*TAU)))
      const x=Math.sign(cos(a))*Math.abs(cos(a))**.857
      const z=Math.sign(sin(a))*Math.abs(sin(a))**.857
      const normal=v(x,y*.423,z).normalize()
      const crease=close?.0081*sin(14.871*y+2.676*i)+.0051*sin(i*15.+y*29.41):0
      b.vert(v(x*(r+crease),y,z*(r+crease)),normal,0xffffff,0,i/n,y+.5)
    }
    if(previous!==undefined)b.link(previous,start,n+1,true)
    previous=start
  }
  b.drum(0,-.492,0,[.191,.201],.032,0xb47841,2,close?19:8)
  b.ellipsoid([0,-.518,0],.047,.053,.047,0xffcc69,1,close?10:6,close?6:4)
  if(close){
    b.ring([0,-.48,0],Y,.199,.009,0x633b21,2,23,5)
    for(const s of [-1,1])b.rod([.134,-.507,.134*s],[-.134,-.507,-.134*s],.0049,0x775130,2,5)
  }
  return b.geo()
}
const attributes=`
attribute vec4 mountLamp;
attribute vec4 bearing;
`
const vertexShader=attributes+`
attribute vec4 dye;
flat varying int part;
varying vec3 world,tone,paperState;
varying vec2 grain;
void main(){
  vec3 p=position;
  if(dye.w==1.)p.y-=(bearing.z-.79)*.269;
  float a=bearing.x;
  float b=bearing.y;
  p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
  p.xy=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xy;
  world=p*mountLamp.w+mountLamp.xyz;
  part=int(dye.w);
  tone=dye.rgb*(1./255.);
  paperState=vec3(bearing.z,bearing.w,mountLamp.w);
  grain=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`
const fragmentShader=air+`
flat varying int part;
varying vec3 world,tone,paperState;
varying vec2 grain;
float emblem(vec2 p){
  float wing=abs(p.y-.669*abs(p.x)+.28);
  float edge=1.-smoothstep(.718,.822,abs(p.x));
  float v=1.-smoothstep(.057,.143,wing);
  float w=1.-smoothstep(.035,.098,abs(wing-.297));
  return max(v,w*.648)*edge;
}
void main(){
  float pulse=paperState.x;
  float paper=paperState.y;
  vec3 color;
  if(part==0){
    float y=grain.y;
    float u=fract(grain.x*4.);
    float up=1.-smoothstep(.287,1.,y);
    float clampAtBase=1.-smoothstep(.0,.04,y);
    vec2 fibre=texture2D(weather,grain*vec2(2.,.64)).rg;
    float wrinkle=texture2D(weather,grain*vec2(4.6,1.04)+.067*fibre).g;
    float thin=1.-smoothstep(.006,.083,fwidth(grain.x));
    float spine=1.-smoothstep(.0,.052,min(u,1.-u));
    float ring=smoothstep(.84,.91,cos((y-.059)*22.27)*.98);
    vec3 peach=mix(vec3(.65,.116,.031),vec3(1.205,.387,.08),up);
    vec3 honey=mix(vec3(.885,.417,.123),vec3(1.24,.654,.239),up);
    color=mix(peach,honey,smoothstep(.426,.921,paper));
    float energy=.813+.321*fibre.r+.261*(wrinkle-.463);
    color*=energy*(.687+.442*pulse);
    float centre=exp(-sq((y-.094)*5.87));
    color+=vec3(.69,.631,.397)*centre*(.621+.59*pulse);
    vec2 q=vec2((u-.5)*2.34,(y-.617)*6.31);
    float signet=emblem(q)*smoothstep(.712,.743,paper)*thin;
    float border=1.-smoothstep(.006,.012,abs(abs(y-.5)-.39));
    color*=1.-thin*(.317*spine+.097*ring+.327*border+.383*signet)-.151*clampAtBase;
  }else if(part==1){
    color=vec3(2.82,1.764,.616)*pulse;
  }else{
    color=tone*(.417+pulse*.359)+vec3(.241,.122,.045);
  }
  gl_FragColor=vec4(aerial(color,world),1.);
}
`
const haloVertex=attributes+`
uniform float heightPx;
varying vec2 q;
varying vec3 optical;
void main(){
  vec4 p=viewMatrix*vec4(mountLamp.xyz,1.);
  float distance=-p.z;
  float size=mountLamp.w;
  float radius=size*1.714;
  float pxSize=distance*2./(heightPx*projectionMatrix[1][1]);
  float halo=max(pxSize*4.016,radius);
  q=position.xy*2.;
  float energy=(.416+.451*bearing.z)*min(1.,radius/halo);
  p.xy+=q*halo;
  p.z+=.37*size;
  p.y-=.186*size;
  optical=mix(vec3(.947,.29,.048),vec3(1.177,.648,.21),bearing.w)*energy;
  gl_Position=projectionMatrix*p;
}
`
const haloFragment=`
varying vec2 q;
varying vec3 optical;
void main(){
  float r=dot(q,q);
  float a=.119*exp(-r*6.)+.212*exp(-r*41.)+.219*exp(-r*182.);
  gl_FragColor=vec4(optical*a,1.);
}
`

function lamps(u,count,close){
  const coords=new InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(DynamicDrawUsage)
  const motion=new InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(DynamicDrawUsage)
  function instance(base){
    const g=new InstancedBufferGeometry()
    g.attributes={...base.attributes}
    g.index=base.index
    g.setAttribute('mountLamp',coords)
    g.setAttribute('bearing',motion)
    return g
  }
  const body=new Mesh(instance(makePaper(close)),new ShaderMaterial({
    uniforms:u,vertexShader,fragmentShader,side:DoubleSide
  }))
  const rect=new Vector4()
  const heightPx={value:900}
  const halo=new Mesh(instance(new PlaneGeometry(1,1)),new ShaderMaterial({
    uniforms:{heightPx},vertexShader:haloVertex,fragmentShader:haloFragment,...luster
  }))
  body.frustumCulled=halo.frustumCulled=false
  halo.onBeforeRender=renderer=>{heightPx.value=renderer.getCurrentViewport(rect).w}
  halo.renderOrder=4
  let i=0
  function add(p,l,t,f){
    const yaw=l.yaw+.189*sin(l.phase*98.+.527*t)
    const tilt=l.tilt*sin(.714*t+l.yaw*13)+.054*cos(1.27*t+l.phase*7.32)
    const pulse=l.glow*(.93+.103*sin(8.93*t+l.phase*183)+.08*cos(3.17*t+l.phase*14))
    coords.setXYZW(i,p.x,p.y,p.z,l.size*f)
    motion.setXYZW(i,yaw,tilt,pulse,l.tone)
    i++
  }
  function upload(){
    body.geometry.instanceCount=halo.geometry.instanceCount=i
    body.visible=halo.visible=i>0
    coords.needsUpdate=motion.needsUpdate=true
    i=0
  }
  return {body,halo,add,upload}
}

const {sin,cos}=Math
export function festival(u,rail){
  const list=procession(rail)
  const near=lamps(u,list.length,true)
  const far=lamps(u,list.length,false)
  const group=new Group()
  group.add(far.body,near.body,far.halo,near.halo)
  const p=new Vector3(),dir=new Vector3(),delta=new Vector3()
  function update(cam,a){
    const fade=ease(3997,4111,a.s)*ease(4750,4607,a.s)
    group.visible=fade>.001
    if(!group.visible)return
    cam.getWorldDirection(dir)
    for(const l of list){
      const weight=lift(l,a.time,p)*fade
      if(weight<.03)continue
      delta.subVectors(p,cam.position)
      if(delta.dot(dir)<-.11)continue
      const d=delta.length()
      if(d>387)continue
      const f=weight*ease(387,273,d)
      if(f<.04)continue
      const row=d<61*l.size?near:far
      row.add(p,l,a.time,f)
    }
    near.upload()
    far.upload()
  }
  return {group,update}
}
