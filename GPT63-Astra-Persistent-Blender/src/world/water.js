import {landscapeShade} from '../render/terrain-shade.js'
import {
  BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,PerspectiveCamera,WebGLRenderTarget,
  DoubleSide,Matrix4,Vector3,Vector2,Vector4
} from 'three'
import {air} from '../air/common.js'
import {domes} from '../air/radiance.js'
import {horizonSea} from '../air/ocean-horizon.js'
import {ease} from '../ride/rail.js'
import {swell} from './swell.js'
import {tideChart} from './tide.js'
import {reliefFrame} from './fjord.js'

function grid(n){
  const vertices=[],ids=[]
  const nonlinear=t=>t*(14+331*t*t+2048*t**8)
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    vertices.push(nonlinear(i/n*2-1),0,nonlinear(j/n*2-1))
    const a=i*(n+1)+j
    if(i*j!==0)ids.push(a,a-1,a-n-1,a-1,a-n-2,a-n-1)
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geo.setIndex(ids)
  return geo
}
const vertexShader=`
uniform float seconds,oceanBands;
uniform sampler2D displacement;
varying vec3 point;
varying vec2 materialPoint;
varying vec2 face;

vec3 tile(ivec2 p,int i){
  return texelFetch(displacement,(p&127)+ivec2(0,128*i),0).bra;
}
vec3 surface(vec2 q,int band){
  vec2 uv=fract(q)*128.;
  ivec2 p=ivec2(uv);
  vec2 t=fract(uv);
  vec3 a=mix(tile(p,band),tile(p+ivec2(1,0),band),t.x);
  vec3 b=mix(tile(p+ivec2(0,1),band),tile(p+ivec2(1),band),t.x);
  return mix(a,b,t.y);
}
void wave(vec2 d,float k,float a,vec2 p){
  float phase=dot(d,p)*k+seconds*sqrt(9.81*k);
  point.y+=a*sin(phase);
  point.xz+=d*cos(phase)*a*.74;
  face-=d*(a*cos(phase)*k);
}
void main(){
  vec2 p=position.xz+floor(cameraPosition.xz*8.)*.125;
  float l=length(position.xz);
  point=vec3(p.x,0.,p.y);
  materialPoint=p;
  face=vec2(0.);
  float fade=1.-smoothstep(72.,179.,l);
  if(oceanBands>.0){
    point+=fade*surface(p/101.,0);
    point+=(1.-smoothstep(14.,42.,l))*surface(p/14.7,1);
  }else{
    wave(vec2(.799,.6),.357,.233*fade,p);
    wave(vec2(.985,-.172),.634,.133*fade,p);
    wave(vec2(-.491,.87),.881,.078*fade,p);
    wave(vec2(.97,.236),1.479,.048*fade,p);
    wave(vec2(-.61,-.79),2.814,.036*fade,p);
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}
`
const fragmentShader=air+landscapeShade+domes+horizonSea+`
uniform highp sampler2D mirror,shore,fjordChart,longWaves,shortWaves,capillaries;
uniform float reflected,oceanBands;
uniform vec4 fleet[6],breakers[6],markers[6];
uniform mat4 reflection;
varying vec3 point;
varying vec2 materialPoint;
varying vec2 face;

vec2 ripples(vec2 p){
  return vec2(texture(weather,p).r,texture(weather,p.yx+.167).r)-.5;
}
vec3 horizonLight(vec3 d){
  vec3 env=skyLight(vec3(d.x,abs(d.y),d.z),3.673);
  vec3 up=pow(env/(.68+.739*env),vec3(.461));
  up=mix(up,low,.156);
  return mix(horizon,up,smoothstep(-.055,.224,d.y));
}
vec3 linearSea(vec3 c){return pow(max(c,vec3(0.)),vec3(2.214));}
void main(){
  vec3 r=point-cameraPosition;
  float distanceEye=length(r);
  vec3 ray=r/distanceEye;
  float l=distanceEye;
  float extent=(1.-smoothstep(393.,941.,l))*(1.-smoothstep(451.,574.,cameraPosition.y));
  if(l>=948.)discard;
  vec2 p=materialPoint;
  vec2 wind=vec2(.839,.399)*seconds;
  vec2 flow=(p+wind*.491);
  vec2 nearUV=(point.xz+vec2(152.,934.)+vec2(.3333))/1024.;
  vec2 relief=texture(shore,nearUV).rg;
  if(min(nearUV.x,nearUV.y)<0.||max(nearUV.x,nearUV.y)>1.)relief=vec2(1.);
  vec2 westUV=(point.xz-vec2(${reliefFrame.x}.,${reliefFrame.z}.)+${reliefFrame.step/2})/${(reliefFrame.n*reliefFrame.step).toFixed(1)};
  if(min(westUV.x,westUV.y)>.0&&max(westUV.x,westUV.y)<1.){
    relief=min(relief,texture(fjordChart,westUV).rg);
  }
  float shoreDistance=relief.r*25.5;
  float spray=1.-smoothstep(.31,7.4,shoreDistance);
  float local=1.-smoothstep(12.,64.,l);
  float offshore=smoothstep(46.,173.,l);
  vec2 tide=current(p,seconds);
  vec2 w=p+offshore*21.12*tide;
  vec2 cloud=texture(weather,(gyre*w+wind*.112)/626.).rg;
  vec2 gust=textureLod(weather,(counterFlow*w+wind*.37)*.005171,2.5).rg;
  w+=offshore*7.175*(gust-.456);
  vec2 micro=ripples(flow*vec2(.187,.294));
  vec2 micro2=ripples(p.yx*.746+wind*.064+micro*.137);
  vec2 slope=face;
  float height=point.y,compression=0.;
  if(oceanBands>.0){
    vec4 a=texture(longWaves,w/101.+.00390625);
    vec4 b=texture(shortWaves,w/14.7+.00390625);
    vec4 c=texture(capillaries,p/1.963+.00390625);
    if(l>46.){
      // Rotate a second wave train into the wind. Rotate its slopes back
      // before superposition. Normalise by rms, not by crest height.
      vec4 d=texture(longWaves,(gyre*w*.92673)/101.+.19171);
      vec4 e=texture(shortWaves,(counterFlow*w*1.13829)/14.7+.347);
      d.gb=d.gb*gyre;
      e.gb=e.gb*counterFlow;
      float weight=offshore*(.529+.655*cloud.x);
      float rms=inversesqrt(1.+weight*weight);
      a=(a+weight*d)*rms;
      b=(b+weight*e)*rms;
    }
    slope+=a.gb+.924*b.gb+.701*c.gb;
    height=a.r+b.r+c.r;
    compression=a.a+.843*b.a+.46*c.a;
    slope+=(.054*micro+.041*micro2)*local;
  }else{
    vec2 d=ripples(flow*.036);
    slope+=d*.193+micro*.227+micro2*.146;
    compression=height*.464+d.x*.331+micro.x*.179;
  }
  slope+=spray*(.147*micro+.087*micro2);
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  float nv=sat(dot(N,-ray));
  vec3 R=reflect(ray,N);
  float nl=sat(dot(N,sun));
  float spec=sat(dot(R,sun));
  float light=skylit(point,vec3(.0,1.,.0));
  float sunVis=light*(.773+.244*cloud.x);
  float froth=smoothstep(.062,.312,compression);
  float crest=smoothstep(.109,.51,height)*(.761+.449*gust.r);
  vec2 seabed=texture(weather,(w+slope*4.18)*.0178).rg;
  float shallow=1.-smoothstep(.17,.891,relief.g+.119*seabed.y);
  float tint=sat(.234+.277*cloud.r+.077*seabed.r+.331*shallow+.087*crest);
  vec3 subsurface=linearSea(mix(deep,lagoon,tint));
  float caustic=texture(weather,(p+micro*.372+wind*.108)*.155).g;
  caustic=smoothstep(.53,.898,caustic);
  subsurface+=vec3(.0,.052,.034)*shallow*(.21+caustic*.77);
  subsurface*=mix(vec3(.289,.376,.547),vec3(1.,1.134,1.089),sunVis);
  float rim=sat(dot(sun,ray)+.221);
  subsurface+=vec3(.015,.117,.076)*sunVis*(crest+.29*froth)*(.31+.69*rim);
  subsurface+=vec3(.003,.026,.021)*micro.x;

  // Perspective projection from the virtual camera to a point along the
  // perturbed reflection ray. Flat normals produce an undistorted mirror.
  vec3 env=horizonLight(R);
  if(reflected>.0){
    vec3 mirrorNormal=normalize(mix(vec3(.0,1.,.0),N,.552));
    vec3 F=reflect(ray,mirrorNormal);
    vec4 clip=reflection*vec4(vec3(point.x,.0,point.z)+F*min(16.,l*1.41),1.);
    vec2 uv=clip.xy/max(.001,clip.w)*.5+.5;
    float bound=max(abs(uv.x-.5),abs(uv.y-.5));
    vec3 image=texture(mirror,uv).rgb;
    env=mix(env,image,reflected*(1.-smoothstep(.424,.499,bound)));
  }
  float fresnel=.025+.962*pow(1.-nv,4.58);
  float reflective=sat(fresnel+.091*reflected);
  vec3 c=mix(subsurface,linearSea(env),reflective);
  float fire=(5.4*pow(spec,3021.)+1.67*pow(spec,716.)+.148*pow(spec,116.)+.017*pow(spec,17.));
  c+=linearSea(sunColor)*fire*sunVis*nl;
  // Foam nucleates where the displaced surface folds. A run-up phase travels
  // toward each contour of the coast instead of following a circular proxy.
  float pulse=sin(shoreDistance*1.82+seconds*2.58+micro.x*4.81);
  float wash=shoreDistance+.657*pulse+1.41*micro.y+height*1.081;
  float scum=1.-smoothstep(.0,2.723+micro2.x,abs(wash)-.229);
  vec2 sheet=texture(weather,flow*.146+micro2*.11).rg;
  float bubble=texture(weather,(p-wind*.218)*.854+micro*.143).g;
  float lace=smoothstep(.413,.764,sheet.r*.557+.617*bubble+.299*micro2.y);
  float shoal=scum*(.243+.773*lace)+spray*froth*lace;
  float breaker=smoothstep(.206,.338,compression+.079*micro.x+.046*micro2.y);
  float ribbon=breaker*(.19+.721*lace)*(.316+crest)*(1.-.49*offshore);
  float bow=0.,crown=0.;
  if(l<123.){
    for(int i=0;i<6;i++){
      vec4 vessel=fleet[i];
      vec2 xz=point.xz-vessel.xy;
      vec2 q=vec2(dot(xz,vessel.zw),dot(xz,vec2(-vessel.w,vessel.z)));
      if(q.x>5.9||q.x< -19.1||abs(q.y)>6.7)continue;
      float aft=4.962-q.x;
      float breadth=abs(q.y+.114*micro.x+.095*micro2.y);
      float arc=abs(breadth-(.42+sqrt(max(.0,aft))*.62));
      float lip=1.-smoothstep(.08,.41+.015*aft,arc);
      float fade=(1.-smoothstep(5.,23.7,aft))*smoothstep(.0,.729,aft);
      float keel=1.-smoothstep(.31,1.71+.013*aft,breadth);
      float trail=smoothstep(8.17,10.97,aft)*keel*(1.-smoothstep(10.,20.,aft));
      bow+=lip*fade*(.163+.68*lace)+trail*(.069+.349*lace);
    }
    if(l<52.)for(int i=0;i<6;i++){
      vec4 marker=markers[i];
      vec2 delta=point.xz-marker.xy;
      float radius=length(delta);
      if(radius>2.36)continue;
      float ripple=sin(9.68*radius-5.83*seconds+marker.w);
      float run=.123*ripple+.132*micro.x+.129*micro2.y;
      float skin=1.-smoothstep(.052,.311,abs(radius-.647-.531*run));
      float fanning=(.5+.5*ripple)*(1.-smoothstep(.652,2.06,radius));
      bow+=(.846*skin+.382*fanning)*(.185+.851*lace+.128*bubble);
    }
    for(int i=0;i<6;i++){
      vec4 jet=breakers[i];
      float f=jet.z;
      if(f<=0.)continue;
      float radius=length(point.xz-jet.xy);
      float delta=abs(radius-(.67+2.46*f)*jet.w+.419*micro.y+.087*micro2.x);
      float ring=1.-smoothstep(.0,.5+.217*f,delta);
      float spill=1.-smoothstep(.149,1.89*jet.w,radius);
      crown+=((.37+.663*lace)*ring+(.66+.47*bubble)*spill)*(1.-smoothstep(.33,1.716,f));
    }
  }
  float bowFade=1.-smoothstep(73.,123.,l);
  float foam=sat(shoal*1.18+ribbon+.021*froth*lace+(crown+bow)*bowFade)*(1.-smoothstep(261.,701.,l));

  vec3 white=linearSea(mix(cloudShade,cloudLight,.106+.771*sunVis))*(.789+.291*bubble);
  c=mix(c,white,foam);
  c=pow(max(c,vec3(0.)),vec3(.456));
  c=mix(c,hazeAt(ray),1.-exp2(-l/(1.641*rangeFog)));
  if(extent<.999)c=mix(ocean(ray),c,extent);
  c=mix(c,hazeAt(ray),eyeCloud*.862);
  gl_FragColor=vec4(c,1.);
}
`

export function oceanSurface(uniforms,shoals,tidelands){
  const rt=new WebGLRenderTarget(512,288)
  const mirror=new PerspectiveCamera()
  const simulation=swell()
  const reflected={value:0},reflection={value:new Matrix4()}
  const fleet=Array.from({length:6},()=>new Vector4())
  const breakers=Array.from({length:6},()=>new Vector4())
  const markers=Array.from({length:6},()=>new Vector4())
  const selection=[]
  function wake(world,cam,state){
    selection.length=0
    const time=state.time
    for(const boat of world.fleet){
      const {x,z,angle,course,scale}=boat
      const d=course(time)
      const X=x+d*Math.cos(angle),Z=z-d*Math.sin(angle)
      const l=Math.hypot(X-cam.position.x,Z-cam.position.z)
      if(l>148)continue
      if(!boat.wake)boat.wake=new Vector4()
      boat.wake.set(X,Z,Math.cos(angle)/scale,-Math.sin(angle)/scale)
      boat.distance=l
      selection.push(boat)
    }
    selection.sort((a,b)=>a.distance-b.distance)
    for(let j=0;j<fleet.length;j++){
      if(j<selection.length)fleet[j].copy(selection[j].wake)
      else fleet[j].set(16000,16000,1,0)
      breakers[j].set(0,0,-1,0)
    }
    selection.length=0
    for(const mark of world.marks){
      const d=Math.hypot(cam.position.x-mark.x,cam.position.z-mark.z)
      if(d>55)continue
      mark.distance=d
      selection.push(mark)
    }
    selection.sort((a,b)=>a.distance-b.distance)
    for(let i=0;i<markers.length;i++){
      const p=selection[i]
      if(p)markers[i].set(p.x,p.z,1,p.x*.697+p.z*1.941)
      else markers[i].set(16000,16000,0,0)
    }
    let j=0
    for(const event of world.whitewater){
      const t=(state.s-event.s)*event.step+.061
      if(t<0||t>1.73||j>=breakers.length)continue
      breakers[j++].set(event.x,event.z,t,event.size)
    }
  }
  const u={...uniforms,...simulation.uniforms,mirror:{value:rt.texture},
    fleet:{value:fleet},breakers:{value:breakers},markers:{value:markers},
    shore:{value:tideChart(shoals,tidelands)},reflected,reflection}
  const material=new ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:DoubleSide})
  const sea=new Mesh(grid(203),material)
  sea.frustumCulled=false
  sea.renderOrder=125
  const look=new Vector3(),pixels=new Vector2()
  function update(renderer,cam,scene,world,cloud,state,quality,pip){
    const h=cam.position.y
    sea.visible=h>0&&h<578
    reflected.value=0
    if(sea.visible)wake(world,cam,state)
    simulation.update(renderer,state.time,quality&&h<166&&sea.visible)
    const upper=cam.position.x< -332?184:88
    if(!quality||!sea.visible||h>upper)return
    renderer.getDrawingBufferSize(pixels)
    const scale=Math.min(.621,Math.sqrt(974000/(pixels.x*pixels.y)))
    rt.setSize(Math.max(2,Math.floor(pixels.x*scale)),Math.max(2,Math.floor(pixels.y*scale)))
    mirror.copy(cam,false)
    mirror.position.y=-h
    cam.getWorldDirection(look)
    look.y*=-1
    mirror.up.set(0,1,0).applyQuaternion(cam.quaternion)
    mirror.up.y*=-1
    mirror.lookAt(look.add(mirror.position))
    mirror.updateMatrixWorld()
    reflection.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    const target=renderer.getRenderTarget()
    sea.visible=false
    world.update(mirror,state.s,state.time,mirror.position,1.28)
    cloud?.update(mirror)
    pip.mesh.visible=h<8.4
    const base=pip.geometry.index
    pip.geometry.setIndex(pip.shadowGeometry.index)
    pip.plumes.mesh.visible=false
    renderer.setRenderTarget(rt)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(target)
    pip.mesh.visible=true
    pip.plumes.mesh.visible=true
    pip.geometry.setIndex(base)
    sea.visible=true
    reflected.value=1-ease(upper===88?47:131,upper,h)
  }
  return {mesh:sea,update,waves:simulation.uniforms}
}
