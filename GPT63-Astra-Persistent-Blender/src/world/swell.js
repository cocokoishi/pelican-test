// Wind sea. Three spatial bands share the same 14 inverse-transform passes.
// The real height and two horizontal displacements are transformed together.
import {
  DataTexture,FloatType,HalfFloatType,RGBAFormat,NearestFilter,LinearFilter,
  LinearMipmapLinearFilter,RepeatWrapping,ShaderMaterial,WebGLRenderTarget,
  PlaneGeometry,Scene,OrthographicCamera,Mesh,GLSL3
} from 'three'
import {random} from '../air/noise.js'

export const size=128
// Length of a tile (m), largest active wavelength (m), rms height (m), chop.
export const bands=[[101,34,.211,1.02],[14.7,4.48,.0347,.976],[1.963,.537,.0043,.839]]
export function seedSpectrum(){
  const r=random(9419152)
  const grid=new Float32Array(size*size*bands.length*4)
  const sign=k=>k<size/2?k:k-size
  for(let j=0;j<bands.length;j++){
    const [length,maximum,rms,chop]=bands[j]
    const k0=2*Math.PI/length
    const theta=.734-.147*j
    const windX=Math.cos(theta),windZ=Math.sin(theta)
    const a=j*size*size*4
    let energy=0
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=a+(y*size+x)*4
      const kx=k0*sign(x),kz=k0*sign(y),k=Math.hypot(kx,kz)
      if(k<1e-6||x===size/2||y===size/2)continue
      const u=(kx*windX+kz*windZ)/k
      const wavelength=2*Math.PI/k
      // Modified directional gravity spectrum, cut off before Nyquist.
      const directional=(.093+.907*Math.abs(u)**(2.51-.4*j))*(u<0?1:.136)
      const window=Math.exp(-1.11*(wavelength/maximum)**2-(2.44*length/size/wavelength)**4)
      const power=directional*window/k**4
      const amp=Math.sqrt(-Math.log(Math.max(1.e-8,r()))*power)
      const phase=2*Math.PI*r()
      grid[i]=Math.cos(phase)*amp
      grid[i+1]=Math.sin(phase)*amp
      grid[i+2]=Math.sqrt(9.81*k+.000074*k**3)
      grid[i+3]=chop
      energy+=amp*amp*.5
    }
    const scale=rms/Math.sqrt(energy)
    for(let i=a;i<a+size*size*4;i+=4){
      grid[i]*=scale
      grid[i+1]*=scale
    }
  }
  return grid
}

const plane=`
void main(){gl_Position=vec4(position.xy,0.,1.);}
`
const evolution=`
uniform highp sampler2D spectrum;
uniform float seconds;
const int side=128;
ivec2 reverseOrder(ivec2 n){
  ivec2 k=ivec2(0);
  for(int i=0;i<7;i++){
    k=k*2+(n&1);
    n=n>>1;
  }
  return k;
}
vec2 rotateWave(vec4 f){
  float phase=f.z*seconds;
  float c=cos(phase),s=sin(phase);
  return mat2(c,s,-s,c)*f.xy;
}
void main(){
  ivec2 cell=ivec2(gl_FragCoord.xy);
  ivec2 start=ivec2(0,cell.y&(~127));
  ivec2 k=reverseOrder(cell-start);
  vec4 pos=texelFetch(spectrum,k+start,0);
  vec4 neg=texelFetch(spectrum,((-k)&127)+start,0);
  vec2 H=.5*(rotateWave(pos)+rotateWave(neg)*vec2(1.,-1.));
  vec2 f=vec2(((k+64)&127)-64);
  f*=pos.w/max(length(f),.001);
  // Pack the two real horizontal fields into one complex field.
  vec2 D=vec2(-f.x*H.y-f.y*H.x,f.x*H.x-f.y*H.y);
  gl_FragColor=vec4(H,D);
}
`
const butterflies=`
uniform highp sampler2D inputField;
uniform int stride,axis;
void main(){
  ivec2 pixel=ivec2(gl_FragCoord.xy);
  ivec2 shift=axis==0?ivec2(stride,0):ivec2(0,stride);
  int index=axis==0?pixel.x:pixel.y;
  ivec2 base=pixel&(~shift);
  vec4 a=texelFetch(inputField,base,0);
  vec4 b=texelFetch(inputField,base+shift,0);
  float angle=3.14159265359*float(index&(2*stride-1))/float(stride);
  float c=cos(angle),s=sin(angle);
  gl_FragColor=a+c*b+s*b.yxwz*vec4(-1.,1.,-1.,1.);
}
`
const slopes=`
uniform highp sampler2D spatial;
layout(location=0) out vec4 longSea;
layout(location=1) out vec4 shortSea;
layout(location=2) out vec4 capillary;
vec3 lookupWave(ivec2 p,int band){
  return texelFetch(spatial,(p&127)+ivec2(0,band*128),0).bra;
}
vec4 derivatives(ivec2 p,int band,float pitch){
  vec3 east=lookupWave(p+ivec2(1,0),band)-lookupWave(p-ivec2(1,0),band);
  vec3 north=lookupWave(p+ivec2(0,1),band)-lookupWave(p-ivec2(0,1),band);
  vec3 dx=vec3(1.,0.,0.)+east*(.5/pitch);
  vec3 dz=vec3(0.,0.,1.)+north*(.5/pitch);
  vec3 N=cross(dz,dx);
  float fold=1.-N.y;
  float h=lookupWave(p,band).y;
  return vec4(h,normalize(N).xz,fold);
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  longSea=derivatives(p,0,101./128.);
  shortSea=derivatives(p,1,14.7/128.);
  capillary=derivatives(p,2,1.963/128.);
}
`

export function swell(){
  const u={oceanBands:{value:0},longWaves:{value:null},shortWaves:{value:null},
    capillaries:{value:null},displacement:{value:null}}
  let gpu
  function compute(){
    const src=new DataTexture(seedSpectrum(),size,size*3,RGBAFormat,FloatType)
    src.needsUpdate=true
    const opts={type:HalfFloatType,depthBuffer:false,minFilter:NearestFilter,magFilter:NearestFilter}
    const ping=new WebGLRenderTarget(size,size*3,opts)
    const pong=new WebGLRenderTarget(size,size*3,opts)
    const resolved=new WebGLRenderTarget(size,size,{type:HalfFloatType,count:3,
      depthBuffer:false,generateMipmaps:true,magFilter:LinearFilter,minFilter:LinearMipmapLinearFilter,
      wrapS:RepeatWrapping,wrapT:RepeatWrapping})
    u.longWaves.value=resolved.textures[0]
    u.shortWaves.value=resolved.textures[1]
    u.capillaries.value=resolved.textures[2]
    u.displacement.value=ping.texture
    const camera=new OrthographicCamera(-1,1,1,-1,0,2)
    const screen=new Scene(),quad=new Mesh(new PlaneGeometry(2,2),null)
    quad.frustumCulled=false
    screen.add(quad)
    function pass(fragmentShader,uniforms,glslVersion=null){
      return new ShaderMaterial({uniforms,vertexShader:plane,fragmentShader,
        depthTest:false,depthWrite:false,glslVersion})
    }
    const first=pass(evolution,{seconds:{value:0},spectrum:{value:src}})
    const step=pass(butterflies,{axis:{value:0},stride:{value:0},inputField:{value:null}})
    const last=pass(slopes,{spatial:{value:ping.texture}},GLSL3)
    let previous=-1
    function render(renderer,time){
      if(previous===time)return
      previous=time
      const saved=renderer.getRenderTarget()
      function write(material,target){
        quad.material=material
        renderer.setRenderTarget(target)
        renderer.render(screen,camera)
      }
      first.uniforms.seconds.value=time
      write(first,ping)
      let a=ping,b=pong
      for(let d=0;d<2;d++){
        step.uniforms.axis.value=d
        for(let stride=1;stride<size;stride*=2){
          step.uniforms.stride.value=stride
          step.uniforms.inputField.value=a.texture
          step.uniformsNeedUpdate=true
          write(step,b)
          const swap=a;a=b;b=swap
        }
      }
      write(last,resolved)
      renderer.setRenderTarget(saved)
    }
    function dispose(){
      for(const p of [src,ping,pong,resolved,quad.geometry,first,step,last])p.dispose()
    }
    return {render,dispose,resolved,ping}
  }
  function update(renderer,time,on){
    u.oceanBands.value=on&&renderer.extensions.has('EXT_color_buffer_float')?1:0
    if(!u.oceanBands.value)return
    if(!gpu)gpu=compute()
    gpu.render(renderer,time)
    return gpu
  }
  return {uniforms:u,update,dispose(){gpu?.dispose()}}
}

// A low-pass analytic sample for the hulls. Retain the dominant travelling
// modes of the same seed and average them over each boat's footprint. A buoy
// follows short chop that a 10 m hull spans without pitching.
let strongest
function components(){
  if(strongest)return strongest
  const spectrum=seedSpectrum()
  const modes=[]
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const a=4*(i+j*size)
    const amplitude=Math.hypot(spectrum[a],spectrum[a+1])
    if(!amplitude)continue
    const period=2*Math.PI/bands[0][0]
    const kx=period*(i<size/2?i:i-size),kz=period*(j<size/2?j:j-size)
    modes.push({kx,kz,amplitude,w:spectrum[a+2],p:Math.atan2(spectrum[a+1],spectrum[a])})
  }
  strongest=modes.sort((a,b)=>b.amplitude-a.amplitude).slice(0,292)
  return strongest
}

export function floatingBody(yaw,width,depth){
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const spectrum=components()
  const n=spectrum.length,table=new Float64Array(n*7)
  for(let i=0;i<n;i++){
    const o=7*i
    const {kx,kz,amplitude,w,p}=spectrum[i]
    const dx=cs*kx-sn*kz,dz=sn*kx+cs*kz
    const damping=Math.exp(-.033*((width*dx)**2+(depth*dz)**2))
    table[o]=kx
    table[o+1]=kz
    table[o+2]=w
    table[o+3]=p
    table[o+4]=amplitude*damping
    table[o+5]=-dx*amplitude*damping
    table[o+6]=-dz*amplitude*damping
  }
  const sample={height:0,dX:0,dZ:0}
  let last=NaN,lastX=NaN,lastZ=NaN
  return function(x,z,t){
    if(t===last&&x===lastX&&z===lastZ)return sample
    last=t;lastX=x;lastZ=z
    let y=0,a=0,b=0
    for(let i=0;i<table.length;i+=7){
      const phase=table[i]*x+table[i+1]*z+table[i+2]*t+table[i+3]
      const s=Math.sin(phase)
      y+=Math.cos(phase)*table[i+4]
      a+=s*table[i+5]
      b+=s*table[i+6]
    }
    sample.height=y
    sample.dX=a;sample.dZ=b
    return sample
  }
}
