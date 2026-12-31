import {beads,beadOptics} from './beads.js'
import {iris,lensLight} from './halation.js'
import {
  WebGLRenderTarget,DepthTexture,UnsignedIntType,Vector2,Vector3,ShaderMaterial,
  Mesh,PlaneGeometry,Scene,OrthographicCamera,LinearFilter,HalfFloatType,UnsignedByteType
} from 'three'

const screenVertex=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const reduce=`
varying vec2 st;
uniform sampler2D source;
uniform vec2 stepSize;
uniform float threshold;
void main(){
  vec3 c=texture2D(source,st).rgb*4.;
  c+=texture2D(source,st+stepSize).rgb;
  c+=texture2D(source,st-stepSize).rgb;
  c+=texture2D(source,st+vec2(stepSize.x,-stepSize.y)).rgb;
  c+=texture2D(source,st+vec2(-stepSize.x,stepSize.y)).rgb;
  c*=.125;
  if(threshold>0.){
    float l=dot(c,vec3(.246,.675,.079));
    c=max(c-.38,vec3(0.))*smoothstep(.598,1.102,l);
  }
  gl_FragColor=vec4(c,1.);
}
`

const resolveAir=`
varying vec2 st;
uniform sampler2D image,depth,mist;
uniform vec2 mistSize;
uniform float hasMist;
// Bilateral reconstruction. Geometry and sky remain separate across the
// edge of an island even when the cloud integration runs at half resolution.
vec4 medium(vec2 q,float z) {
  if(hasMist<.5||z<8.)return vec4(0.);
  vec2 base=floor(q*mistSize-.5)+.5;
  vec4 c=vec4(0.);
  float total=.0001;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 coord=base+vec2(x,y);
    vec2 uv=coord/mistSize;
    float m=texture2D(depth,uv).r;
    float dist=.055/(1.-m*(1.-.055/3200.));
    float edge=abs(min(dist,970.)-min(z,970.))/(6.+min(z,dist)*.19);
    vec2 dp=coord-q*mistSize;
    float w=exp2(-2.192*dot(dp,dp)-5.12*edge*edge);
    c+=w*texture2D(mist,uv);
    total+=w;
  }
  return c/total;
}
void main(){
  vec4 light=texture2D(image,st);
  if(light.a<.001||hasMist<.5){gl_FragColor=light;return;}
  float z=texture2D(depth,st).r;
  float dist=.055/(1.-z*(1.-.055/3200.));
  vec4 fog=medium(st,dist)*light.a;
  gl_FragColor=vec4(light.rgb*(1.-fog.a)+fog.rgb,light.a);
}
`

const grade=lensLight+beadOptics+`
varying vec2 st;
uniform sampler2D image,depth,haloA,haloB,haloC,haloD;
uniform vec2 resolution;
uniform sampler2D mist;
uniform vec2 mistSize;
uniform float hasMist;
uniform vec3 sunlight;
uniform vec3 travel;
uniform vec3 sunColor;
uniform float portrait,aperture;
uniform float focal,focus,strength,shutter,stars,roll,disableBlur;
float sq(float f){return f*f;}
float luma(vec3 c){return dot(c,vec3(.235,.676,.089));}
float sat(float x){return clamp(x,.0,1.);}
float grain(vec2 fragCoord){
  return fract(52.982*fract(dot(fragCoord.xy,vec2(.06711056,.00583715))));
}
vec3 shoulder(vec3 c){
  // Preserve painted whites while compressing the hot glints.
  vec3 hot=max(vec3(0.),c-.817);
  return min(c,vec3(.817))+.185*(1.-1./((1.+hot*2.701)*(1.+hot*2.701)));
}
void main(){
  vec2 px=1./resolution;
  vec2 lens=st-.5;
  float radius=dot(lens,lens);
  float speed=strength;
  vec2 q=.5+lens*(1.-speed*.048*(.5-radius));
  vec4 centre=texture2D(image,q);
  float z=texture2D(depth,q).r;
  float dist=.055/(1.-z*(1.-.055/3200.));
  float seed=grain(gl_FragCoord.xy);
  vec3 c=centre.rgb;
  float scale=resolution.y/900.;
  float screenRatio=resolution.y/resolution.x;
  // The alpha channel contains fractional coverage of the moving rider.
  // Expose the stationary scenery along the projected direction of travel.
  if(centre.a>.028 && disableBlur<.5){
    vec2 base=lens*vec2(1./screenRatio,1.);
    vec2 velocity=(-travel.xy*focal+base*travel.z)*(shutter/max(.09,dist));
    velocity+=vec2(-base.y,base.x)*roll;
    velocity+=base*(speed*.028*(.32+radius*1.5));
    velocity*=vec2(screenRatio,1.);
    velocity/=max(1.,length(velocity)*15.);
    float coc=clamp(abs(1.-focus/dist)*1.66,.03,4.2)*scale;
    vec3 sum=c*.155;
    float count=.155;
    vec2 axis=vec2(cos(seed*6.283),sin(seed*6.283));
    for(int i=0;i<TAPS;i++){
      float t=(float(i)+seed)/float(TAPS);
      vec2 offset=velocity*(t-.5)+axis*px*coc*sqrt(fract(t*3.));
      vec4 samp=texture2D(image,q+offset);
      float k=samp.a*(1.-sq(t-.5)*2.);
      sum+=samp.rgb*k;
      count+=k;
      axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
    }
    c=mix(c,sum/count,smoothstep(.22,1.,centre.a));
  }

  // For the still camera, use a second, depth-aware aperture. The
  // footprint scales with the focus distance. Reject samples which are
  // in focus or belong to an occluder at a very different depth.
  if(portrait>0.){
    float extent=min(30.,resolution.y*aperture);
    float circle=clamp((1.-portrait/dist)*extent,-extent,extent);
    float spread=abs(circle);
    if(spread>.411){
      vec2 axis=vec2(cos(seed*6.283),sin(seed*6.283));
      vec3 sum=c*c*.724;
      float weight=.724;
      for(int i=0;i<37;i++){
        float u=(float(i)+seed)/37.;
        float tap=sqrt(u)*spread;
        vec2 at=q+axis*px*tap;
        float dz=texture2D(depth,at).r;
        float k=(1.-portrait*(1.-dz*(1.-.055/3200.))/.055)*extent;
        float gate=smoothstep(tap*.511,tap*.977+.01,abs(k));
        gate*=circle<0.?1.-smoothstep(circle*.51,0.,k):smoothstep(.0,.54,k);
        vec3 sampleRGB=texture2D(image,at).rgb;
        float exposure=gate*(1.+.294*min(2.,luma(sampleRGB)));
        sum+=sampleRGB*sampleRGB*exposure;
        weight+=exposure;
        axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
      }
      c=mix(c,sqrt(sum/weight),smoothstep(.411,1.44,spread));
    }
  }
  vec3 glow=texture2D(haloA,q).rgb*.26+texture2D(haloB,q).rgb*.259+
            texture2D(haloC,q).rgb*.27+texture2D(haloD,q).rgb*.27;
  c+=glow*vec3(.076,.071,.069)*mix(1.,1.4,stars);
  if(sunlight.z>0.){
    vec2 aspect=vec2(1./screenRatio,1.);
    c+=optics((q-.5)*aspect,(sunlight.xy-.5)*aspect,sunColor)*sunlight.z;
  }
  c=salt(c,st,q,screenRatio,image,haloB);
  // A neutral print with a mild toe and a longer highlight shoulder.
  float L=luma(c);
  c=mix(vec3(L),c,.948);
  c=(c-.421)*1.063+.427;
  c+=vec3(.009,.011,.014)*sq(max(0.,1.-L));
  c*=1.-(.207+.052*speed)*radius;
  c=shoulder(c);
  c+=(seed-.5)*(.0127-.004*sat(L));
  gl_FragColor=vec4(c,1.);
}
`
function fullPlane(fragmentShader,uniforms,defines={}){
  const scene=new Scene()
  const material=new ShaderMaterial({vertexShader:screenVertex,fragmentShader,uniforms,
    defines,depthTest:false,depthWrite:false})
  const plane=new Mesh(new PlaneGeometry(2,2),material)
  plane.frustumCulled=false
  scene.add(plane)
  return scene
}
const direction=new Vector3(),p=new Vector3()
export function film(renderer,uniforms,pip,atmosphere,effects,{samples=4,hdr=true,taps=12}={}){
  const floatBuffer=hdr&&renderer.extensions.has('EXT_color_buffer_float')
  const type=floatBuffer?HalfFloatType:UnsignedByteType
  const main=new WebGLRenderTarget(2,2,{samples,depthTexture:new DepthTexture(2,2,UnsignedIntType),type})
  const exposed=new WebGLRenderTarget(2,2,{type,depthBuffer:false,stencilBuffer:false})
  const develop=fullPlane(resolveAir,{...atmosphere.uniforms,
    image:{value:main.texture},depth:{value:main.depthTexture}
  })
  const glow=Array.from({length:4},()=>new WebGLRenderTarget(2,2,{type,depthBuffer:false,
     minFilter:LinearFilter,magFilter:LinearFilter}))
  const camera=new OrthographicCamera(-1,1,1,-1,0,2)
  const downsample={source:{value:null},stepSize:{value:new Vector2()},threshold:{value:0}}
  const k=fullPlane(reduce,downsample)
  const glass=beads(uniforms.sun)
  const params={...atmosphere.uniforms,...glass.params,
    image:{value:exposed.texture},depth:{value:main.depthTexture},
    haloA:{value:glow[0].texture},haloB:{value:glow[1].texture},haloC:{value:glow[2].texture},haloD:{value:glow[3].texture},
    resolution:{value:new Vector2()},focal:{value:1},focus:{value:5},travel:{value:new Vector3()},
    sunlight:{value:new Vector3()},sunColor:uniforms.sunColor,stars:uniforms.stars,strength:{value:0},
    portrait:{value:0},aperture:{value:0},shutter:{value:0},roll:{value:0},disableBlur:{value:0}
  }
  const diskSize={value:new Vector2()}
  const transmittance=new WebGLRenderTarget(1,1,{depthBuffer:false})
  const transmission=fullPlane(iris,{...atmosphere.uniforms,
    depth:params.depth,sunlight:params.sunlight,diskSize})
  params.solarMask={value:transmittance.texture}
  params.solarDisc=uniforms.solarDisc
  const post=fullPlane(grade,params,{TAPS:taps})
  function resize(w,h){
    main.setSize(w,h)
    exposed.setSize(w,h)
    atmosphere.resize(w,h)
    params.resolution.value.set(w,h)
    for(let i=0;i<4;i++)glow[i].setSize(Math.max(1,w>>(2+i)),Math.max(1,h>>(2+i)))
  }
  function overlays(cam,resolved){
    uniforms.layerDepth.value=resolved?main.depthTexture:null
    uniforms.resolved.value=resolved
    const clear=renderer.autoClear
    renderer.autoClear=false
    renderer.render(effects,cam)
    renderer.autoClear=clear
  }
  function draw(scene,cam,state,f,enabled=true,freeze=false,volume=false){
    const dest=renderer.getRenderTarget()
    pip.light.mask.value=enabled?0:1
    if(!enabled){
      renderer.render(scene,cam)
      overlays(cam,false)
      return
    }
    renderer.setRenderTarget(main)
    renderer.render(scene,cam)
    atmosphere.render(renderer,cam,main.depthTexture,volume)
    renderer.setRenderTarget(exposed)
    renderer.render(develop,camera)
    overlays(cam,true)
    let previous=exposed
    for(let i=0;i<4;i++){
      downsample.source.value=previous.texture
      downsample.threshold.value=i===0?1:0
      const d=i===0?1.37:1.19
      downsample.stepSize.value.set(d/previous.width,d/previous.height)
      renderer.setRenderTarget(glow[i])
      renderer.render(k,camera)
      previous=glow[i]
    }
    const wind=freeze||state.mild?0:state.wind
    params.focal.value=.5*cam.projectionMatrix.elements[5]
    params.focus.value=cam.userData.onboard?3.37:p.copy(f.p).addScaledVector(f.y,1.352).distanceTo(cam.position)
    params.strength.value=freeze||state.mild?0:state.effort*.851+.149*wind
    params.shutter.value=freeze||state.mild?0:.0039+.0032*wind+.0017*state.effort
    params.roll.value=wind*state.turn*.006
    params.disableBlur.value=freeze?1:0
    params.portrait.value=cam.userData.detailDistance||(cam.userData.onboard?0:cam.userData.cinematicDistance||0)
    params.aperture.value=cam.userData.aperture||cam.userData.cinematicIris||0
    params.travel.value.copy(f.x).transformDirection(cam.matrixWorldInverse).multiplyScalar(state.speed)
    params.travel.value.z*=-1
    const alignment=cam.getWorldDirection(direction).dot(uniforms.sun.value)
    params.sunlight.value.copy(cam.position).addScaledVector(uniforms.sun.value,415)
      .project(cam).multiplyScalar(.5).addScalar(.5)
    const sx=cam.projectionMatrix.elements[0],sy=cam.projectionMatrix.elements[5]
    const radius=uniforms.solarDisc.value.x
    const screen=params.sunlight.value
    const angular=radius*.5/Math.max(.21,alignment*alignment)
    diskSize.value.set(angular*sx,angular*sy)
    const inside=Math.abs(screen.x-.5)<.5+angular*sx&&Math.abs(screen.y-.5)<.5+angular*sy
    screen.z=inside&&uniforms.solarDisc.value.y>.001?Math.max(0,alignment):0
    if(screen.z>0){
      renderer.setRenderTarget(transmittance)
      renderer.render(transmission,camera)
    }
    glass.render(renderer,camera,cam,f,state,freeze,main.width,main.height)
    renderer.setRenderTarget(dest)
    renderer.render(post,camera)
  }
  function dispose(){
    glass.dispose()
    atmosphere.dispose()
    for(const rt of [main,exposed,transmittance,...glow])rt.dispose()
    for(const s of [post,k,develop,transmission])s.children.forEach(o=>{o.material.dispose();o.geometry.dispose()})
  }
  return {resize,draw,dispose}
}
