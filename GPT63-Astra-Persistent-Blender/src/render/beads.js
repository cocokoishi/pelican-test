import {
  Vector2,Vector3,InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,
  ShaderMaterial,WebGLRenderTarget,Scene,Mesh
} from 'three'
import {random} from '../air/noise.js'
import {ease,clamp} from '../ride/rail.js'

// Distance along the track where a sheet of fine spray hits the glass,
// how long it takes to clear the glass, windward side, and relative dose.
// Distant views only catch spray when facing the direction of travel.
export const plumes=[
  [263,117,-1,.462],
  [791,72,1,.836],
  [1208,81,-1,1.0],
  [2650,95,1,.584],
  [2851,98,-1,.698],
  [3146,91,1,.564]
]
const heading=new Vector3()
export function wetting(out,cam,frame,a,freeze){
  out.amount=0
  if(freeze||a.mild||cam.userData.detailDistance)return out
  for(let k=0;k<plumes.length;k++){
    const [at,span,side,strength]=plumes[k]
    const age=(a.s-at)/span
    if(age<=0||age>=1)continue
    const wind=cam.getWorldDirection(heading).dot(frame.x)
    const impact=cam.userData.onboard?1.:.627*ease(.37,.978,wind)
    out.amount=impact*strength*ease(.0,.044,age)*(1.-ease(.663,1,age))
    out.age=age
    out.side=side
    out.seed=k
    return out
  }
  return out
}

// Draw on the protective glass, in lens space. Small beads pin themselves
// to the surface, while heavier drops slip under gravity and air drag.
const vertexShader=`
attribute vec4 birth;
attribute vec4 drop;
uniform vec2 gravity;
uniform float age,side,pattern,ratio,wind;
varying vec4 film;
varying vec2 move;
varying vec2 chart;
void main(){
  float t=clamp((age-birth.w)*1.54,0.,1.);
  float r=birth.z;
  vec2 home=fract(birth.xy+pattern*vec2(.317,.476))-.5;
  float mass=r*42.;
  float stick=.098+.23*drop.y;
  float slide=max(.0,t-stick);
  slide=slide*slide*(.285+mass*1.15);
  float straight=side*(.064+.083*wind);
  vec2 here=vec2(home.x*side,home.y);
  vec2 travel=normalize(here+.11*gravity+vec2(straight,.0)+.0001);
  vec2 direction=travel*(.058+.209*wind)+.154*gravity;
  here+=drop.zw*vec2(.013/ratio,.013);
  direction.x/=ratio;
  here+=direction*slide;
  here.x+=.009*sin(drop.y*19.4+slide*24.7)*slide;
  float hit=smoothstep(.0,.026+drop.y*.064,t);
  float clear=1.-smoothstep(.451+drop.x*.326,.977,t);
  float area=length(here*vec2(1.,1.3));
  float gate=smoothstep(.144,.381,area);
  float radial=hit*clear*(.274+.726*gate);
  float size=r*(.614+.386*hit)*(.384+.616*clear);
  float stretch=slide*(.46+.619*mass)+.49*exp(-t*29.);
  vec2 axial=normalize(direction*vec2(ratio,1.)+.0001);
  vec2 transverse=vec2(axial.y,-axial.x);
  chart=position.xy*2.9;
  vec2 border=transverse*chart.x+axial*(chart.y*(1.+stretch));
  move=axial;
  film=vec4(size,radial,stretch,drop.y);
  gl_Position=vec4(2.*(here+border*size*vec2(1./ratio,1.)),.0,1.);
}
`
const fragmentShader=`
uniform vec2 key;
varying vec4 film;
varying vec2 move;
varying vec2 chart;
void main(){
  vec2 p=chart;
  float a=film.w*6.283;
  p.x*=1.-p.y*min(.31,film.z*.377);
  p.x+=.112*p.y*p.y*sin(a);
  float radius=length(p);
  radius*=1.+.053*sin(5.21*p.x+a)*cos(6.59*p.y+a*2.);
  float soft=.04+.141/(1.+film.x*76.);
  float density=film.y*(1.-smoothstep(.93-soft,1.051+soft,radius));
  if(density<.001)discard;
  vec2 n=mat2(move.y,-move.x,move)*p;
  float bend=mix(1.56,2.71,smoothstep(.31,1.,radius));
  float offset=film.x*bend;
  vec2 dst=.5-clamp(n*offset*7.3,vec2(-.49),vec2(.49));
  float ring=exp(-84.*(radius-.812)*(radius-.812));
  float shine=.75*exp(-19.*dot(n-key*.591,n-key*.591));
  float bounce=.487*exp(-30.*dot(n+key*.764,n+key*.764));
  float cup=shine+bounce+.024-.178*ring-.053*n.y;
  gl_FragColor=vec4(density,dst,clamp(.396+cup*.661,0.,1.));
}
`
export const beadOptics=`
uniform sampler2D frontGlass;
uniform float spray;
vec3 salt(vec3 current,vec2 st,vec2 sceneUV,float aspect,sampler2D light,sampler2D lowRes){
  if(spray<.001)return current;
  vec4 window=texture2D(frontGlass,st);
  if(window.x<.013)return current;
  vec2 refracted=sceneUV+(window.yz-.5)*vec2(aspect,1.)/7.3;
  vec3 col=texture2D(light,refracted).rgb;
  col=col*.926+.198*texture2D(lowRes,refracted).rgb;
  float energy=(window.w-.396)/.661;
  col+=max(.0,energy)*vec3(.973,1.,1.061);
  col*=1.+min(energy,.0)*1.614;
  return mix(current,col,spray*window.x*.819);
}
`
export function beads(sun){
  const randomNumber=random(355168)
  const birth=[],data=[]
  function drop(x,y,r,t,sx,sy){
    birth.push(x,y,r,t)
    data.push(randomNumber(),randomNumber(),sx,sy)
  }
  for(let i=0;i<67;i++){
    const r=.00216+.0203*randomNumber()**3.4
    const x=randomNumber(),y=randomNumber(),t=randomNumber()*.311
    drop(x,y,r,t,0,0)
    if(r<.0061)continue
    const phi=6.283*randomNumber()
    for(let k=0;k<5;k++){
      const a=phi+1.006*randomNumber(),j=1.1+4.11*randomNumber()
      drop(x,y,.00192+.0037*randomNumber(),t+.017*randomNumber(),j*Math.cos(a),j*Math.sin(a))
    }
  }
  const glass=new WebGLRenderTarget(2,2,{depthBuffer:false})
  const plane=new PlaneGeometry()
  const geo=new InstancedBufferGeometry()
  geo.index=plane.index
  geo.setAttribute('position',plane.attributes.position)
  geo.setAttribute('birth',new InstancedBufferAttribute(new Float32Array(birth),4))
  geo.setAttribute('drop',new InstancedBufferAttribute(new Float32Array(data),4))
  geo.instanceCount=data.length/4
  const uniforms={gravity:{value:new Vector2()},key:{value:new Vector2()},
    ratio:{value:1},age:{value:0},side:{value:1},pattern:{value:0},wind:{value:0}}
  const scene=new Scene()
  const mesh=new Mesh(geo,new ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false}))
  mesh.frustumCulled=false
  scene.add(mesh)
  const params={frontGlass:{value:null},spray:{value:0}}
  const beam=new Vector3(),down=new Vector3(),status={}
  function render(renderer,ortho,cam,f,a,frozen,w,h){
    const pass=wetting(status,cam,f,a,frozen)
    params.spray.value=pass.amount
    if(pass.amount<.001)return
    const cap=Math.min(1,1170/h,2048/w)
    glass.setSize(Math.max(1,Math.ceil(w*cap)),Math.max(1,Math.ceil(h*cap)))
    renderer.setRenderTarget(glass)
    uniforms.ratio.value=w/h
    uniforms.age.value=pass.age
    uniforms.side.value=pass.side
    uniforms.pattern.value=pass.seed
    uniforms.wind.value=clamp(a.wind)
    down.set(0,-1,0).transformDirection(cam.matrixWorldInverse)
    uniforms.gravity.value.set(down.x,down.y)
    beam.copy(sun.value).transformDirection(cam.matrixWorldInverse)
    uniforms.key.value.set(beam.x,beam.y).normalize()
    renderer.render(scene,ortho)
    params.frontGlass.value=glass.texture
  }
  return {params,render,dispose(){mesh.geometry.dispose();mesh.material.dispose();glass.dispose()}}
}
