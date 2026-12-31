import {
  Data3DTexture,HalfFloatType,UnsignedByteType,RepeatWrapping,LinearFilter,WebGLRenderTarget,Vector2,Vector3,Matrix4,
  ShaderMaterial,PlaneGeometry,Scene,Mesh,OrthographicCamera
} from 'three'
import {weatherGrid,fieldOrigin,fieldExtent} from './weather-grid.js'
import vapour from '../../assets/vapour.webp'
import {air} from './common.js'

async function erosionMap(){
  const img=new Image()
  img.src=vapour
  await img.decode()
  const c=document.createElement('canvas')
  c.width=2048;c.height=1024
  const ctx=c.getContext('2d')
  ctx.drawImage(img,0,0)
  const src=ctx.getImageData(0,0,c.width,c.height).data
  const bytes=new Uint8Array(src.length)
  let cursor=0
  for(let z=0;z<128;z++){
    const x=z%16*128,y=(z>>4)*128
    for(let j=0;j<128;j++){
      const k=((y+j)*2048+x)*4
      bytes.set(src.subarray(k,k+512),cursor)
      cursor+=512
    }
  }
  c.width=c.height=1
  const tex=new Data3DTexture(bytes,128,128,128)
  tex.wrapS=tex.wrapT=tex.wrapR=RepeatWrapping
  tex.minFilter=tex.magFilter=LinearFilter
  tex.needsUpdate=true
  return tex
}
const vertexShader=`
uniform vec2 tanFov;
uniform mat4 aim;
varying vec3 path;
varying vec2 st;
void main(){
  st=uv;
  path=mat3(aim)*vec3(position.xy*tanFov,-1.);
  gl_Position=vec4(position.xy,0.,1.);
}
`
const fragmentShader=air+`
uniform highp sampler3D formations,erosion;
uniform highp sampler2DShadow basinMap;
uniform mat4 lightBasin;
uniform float sunMaps;
uniform vec3 solarDisc;
uniform sampler2D depth;
uniform vec3 origin,span,eye,secondaryLight,secondaryColor;
varying vec3 path;
varying vec2 st;
float profile(vec3 p){
  vec3 q=(p-origin)/span;
  float edge=max(abs(q.x-.5),max(abs(q.z-.5),abs(q.y-.5)));
  return textureLod(formations,q,0.).r*(1.-smoothstep(.448,.5,edge));
}
float billows(vec3 p,float d,float field){
  vec3 coord=p*vec3(.0059,.0068,.0059);
  vec3 a=textureLod(erosion,coord,0.).rgb;
  float f=(a.r-.511)*.634+(a.g-.516)*.324+(a.b-.488)*.061;
  if(d<515.){
    vec3 b=textureLod(erosion,p.zyx*.0337+seconds*.00046,0.).rgb;
    f+=(.156*(b.r-.513)+.108*(b.g-.532))*(1.-smoothstep(183.,515.,d));
  }
  float b=sat((field+f-.423)*3.367);
  return b*b*(3.-2.*b);
}
float column(vec3 p,vec3 drift){
  float base=profile(p);
  if(base<.068)return 0.;
  vec2 n=textureLod(erosion,(p-drift)*vec3(.0059,.0068,.0059),0.).rg;
  return sat(3.36*(base+.643*(n.r-.511)+.292*(n.g-.516)-.438));
}
float phase(float mu,float g){
  float q=1.+g*g-2.*g*mu;
  return (1.-g*g)/max(.004,q*sqrt(q));
}
void main(){
  // March in world metres and stop at the nearest opaque surface.
  float z=textureLod(depth,st,.0).x;
  float end=min(1330.,.055*length(path)/(1.-z*(1.-.055/3200.)));
  vec3 ray=normalize(path);
  if(end<8.5||(ray.y<.0&&eye.y<8.)){
    gl_FragColor=vec4(0.);
    return;
  }
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float mu=dot(ray,sun);
  float scatter=.765+.151*phase(mu,.384)+.032*min(12.,phase(mu,.757))+.071*phase(mu,-.299);
  vec3 tint=cloudLight;
  vec3 sky=cloudShade;
  vec3 drift=seconds*vec3(.258,.0034,-.174);
  float t=7.+seed*5.;
  float trans=1.;
  float stopAt=min(end,456.);
  vec3 radiance=vec3(.0);
  vec3 hazeColor=hazeAt(ray);
  for(int i=0;i<106;i++){
    if(t>=end||trans<.009)break;
    vec3 p=eye+t*ray;
    if((p.y<8.&&ray.y<0.)||(p.y>678.&&ray.y>0.))break;
    float field=profile(p);
    float dt=clamp(2.031+.0128*t,2.,15.);
    if(field<.108){
      t+=min(17.6,.017*t+8.2);
      continue;
    }
    vec3 q=p-drift;
    float extinction=billows(q,t,field);
    extinction*=smoothstep(9.,33.,t)*(1.-smoothstep(884.,1330.,t));
    if(extinction>.004){
      float depthToLight=column(p+sun*7.,drift)*.594+column(p+sun*18.,drift)*.793+
        column(p+sun*36.,drift)*.881+column(p+sun*68.,drift)*1.017;
      // First-order transport plus a wider multiple-scattering lobe.
      float direct=exp(-depthToLight*1.573);
      float bounce=exp(-depthToLight*.298);
      float energy=direct*.696+.367*bounce;
      float upper=1.-smoothstep(.141,.927,profile(p+vec3(0.,18.,0.)));
      float powder=1.-exp(-extinction*3.15);
      float rim=sat(.5+.5*mu)*(1.-.56*powder);
      vec3 diffuse=sky*(.67+.379*upper+.116*bounce);
      vec3 c=mix(diffuse,tint,.822*energy);
      c+=sunColor*(.037+.071*rim+.252*(scatter-.898))*energy;
      c+=vec3(.096,.099,.117)*upper*(1.-.769*stars);
      c*=.916+.088*powder;
      vec3 local=secondaryLight-p;
      c+=secondaryColor*(.56+.44*extinction)*.219/(1.+dot(local,local)*.000241);
      float fog=1.-exp2(-1.18*t/rangeFog);
      c=mix(c,hazeColor,.625*fog);
      float coverage=1.-exp(-.0243*extinction*min(dt,end-t));
      radiance+=trans*c*coverage;
      trans*=1.-coverage;
      if(trans<.436)stopAt=min(stopAt,t);
    }
    t+=dt;
  }
  // Forward-scattered sunlight in the clear air between this camera
  // and the first opaque layer. A sample behind a mountain, ship or
  // dense bank of cloud contributes very little to the visible shaft.
  float strength=solarDisc.z*solarDisc.y*smoothstep(.49,.914,mu);
  if(strength>.013&&stopAt>32.){
    float reach=stopAt-11.;
    float z=(.29+seed*.714)/19.;
    float airLight=0.;
    for(int j=0;j<19;j++){
      float s=11.+reach*z;
      vec3 p=eye+s*ray;
      float shadow=1.;
      vec3 obs=(lightBasin*vec4(p,1.)).xyz*.5+.5;
      if(sunMaps>.5&&max(abs(obs.x-.5),abs(obs.y-.5))<.499){
        shadow=texture(basinMap,obs-vec3(0.,0.,.00032));
      }
      float a=column(p+sun*27.,drift);
      float b=column(p+sun*82.,drift);
      float c=column(p+sun*155.,drift);
      float transmission=exp2(-3.1*(.66*a+.931*b+c));
      airLight+=transmission*shadow*exp2(-s*.0031);
      z+=1./19.;
    }
    float gleam=.241+.681*exp(-13.*max(0.,1.-mu));
    radiance+=sunColor*(strength*airLight*gleam*reach*.0000356);
  }
  gl_FragColor=vec4(radiance,1.-trans);
}
`

export async function atmosphere(u,list,rail,places,hdr=false){
  const params={...u,formations:{value:weatherGrid(list,rail,places)},erosion:{value:await erosionMap()},
    depth:{value:null},tanFov:{value:new Vector2()},aim:{value:new Matrix4()},
    origin:{value:fieldOrigin},span:{value:fieldExtent},eye:{value:new Vector3()}}
  const rt=new WebGLRenderTarget(4,4,{type:hdr?HalfFloatType:UnsignedByteType,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  const plane=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
    uniforms:params,vertexShader,fragmentShader,depthTest:false,depthWrite:false
  }))
  plane.frustumCulled=false
  const pass=new Scene()
  pass.add(plane)
  const ortho=new OrthographicCamera(-1,1,1,-1,.1,2)
  const uniforms={mist:{value:rt.texture},mistSize:{value:new Vector2()},hasMist:{value:0}}
  function resize(w,h){
    const scale=Math.min(.515,Math.sqrt(672000/(w*h)))
    rt.setSize(Math.max(2,Math.ceil(w*scale)),Math.max(2,Math.ceil(h*scale)))
    uniforms.mistSize.value.set(rt.width,rt.height)
  }
  function render(renderer,cam,depth,enabled){
    uniforms.hasMist.value=enabled?1:0
    if(!enabled)return
    params.aim.value.copy(cam.matrixWorld)
    params.eye.value.copy(cam.position)
    params.tanFov.value.set(1/cam.projectionMatrix.elements[0],1/cam.projectionMatrix.elements[5])
    params.depth.value=depth
    renderer.setRenderTarget(rt)
    renderer.render(pass,ortho)
  }
  return {uniforms,render,resize,dispose:()=>rt.dispose()}
}
