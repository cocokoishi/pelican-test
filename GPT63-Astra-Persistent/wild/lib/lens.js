import { renderWindow, activeSampling, reconstruct } from '../film/resample.js'
import { T, V, clamp } from './space.js'

// The scene stays linear, including glints and emissive glass, until the
// very last pass. Lens dimensions and circle of confusion are viewport-relative.
const screenVertex = `
varying vec2 uvScreen;
void main(){
 uvScreen=.5*position.xy+.5;
 gl_Position=vec4(position.xy,0.,1.);
}`
const bloomFragment = `
varying vec2 uvScreen;
uniform sampler2D image;
uniform vec2 texel;
uniform vec4 frameArea;
${activeSampling}
void main(){
 vec3 sum=vec3(0.);
 for(int y=0;y<4;y++) for(int x=0;x<4;x++){
  vec3 color=texture2D(image,sampleUV(uvScreen+texel*(vec2(float(x),float(y))-1.5),frameArea)).rgb;
  float l=dot(color,vec3(.24,.664,.096));
  sum+=min(color,vec3(15.))*(max(l-.98,0.)/(l+.22));
 }
 gl_FragColor=vec4(sum*.0625,1.);
}`
const blurFragment = `
varying vec2 uvScreen;
uniform sampler2D image;
uniform vec2 axis;
uniform vec4 glowArea;
${activeSampling}
void main(){
 vec3 s=texture2D(image,sampleUV(uvScreen,glowArea)).rgb*.165053;
 for(int i=1;i<=6;i++){
   float f=float(i);
   vec2 t=axis*f;
   float w=.165053*exp(-.084*f*f);
   s+=w*(texture2D(image,sampleUV(uvScreen+t,glowArea)).rgb+texture2D(image,sampleUV(uvScreen-t,glowArea)).rgb);
 }
 gl_FragColor=vec4(s,1.);
}`
const finishColor = `
 #include <tonemapping_fragment>
 float luma=dot(gl_FragColor.rgb,vec3(.22,.70,.08));
 vec3 c=mix(vec3(luma),gl_FragColor.rgb,1.083);
 c=clamp((c-.22)*contrast+.22,vec3(0.),vec3(1.));
 c+=vec3(.004,.005,.007)*pow(1.-clamp(luma,0.,1.),4.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=vec3((noise-.5)*grain);
`
const filmBase = `
${activeSampling}
uniform vec4 frameArea,glowArea;
varying vec2 uvScreen;
uniform sampler2D image,rangeMap,halo;
uniform vec2 dims,resolution;
uniform vec2 planes,viewHalf,principal;
uniform float focus,aperture;
uniform float grain;
uniform float contrast;
uniform vec3 grade;
uniform mat4 eyeToStage;
uniform vec3 travel,rider;
uniform float spread,pressure;
const mat2 golden=mat2(-.73736888,.67549029,-.67549029,-.73736888);
float zAt(vec2 p){
 float sampleDepth=texture2D(rangeMap,sampleUV(p,frameArea)).x;
 return (planes.x*planes.y)/(planes.y-sampleDepth*(planes.y-planes.x));
}
float randomPixel(vec2 p){
 return fract(52.982013*fract(dot(p,vec2(.06711056,.00583715))));
}
vec3 viewPoint(vec2 uv,float distance){
 return vec3(((uv-principal)*2.-1.)*viewHalf*distance,-distance);
}
float occlusion(vec2 uv,vec3 p,float z,float angle){
 vec3 nx=dFdx(p)*frameArea.x;
 vec3 ny=dFdy(p)*frameArea.y;
 vec3 n=normalize(cross(nx,ny));
 if(z>21.||dot(nx,nx)>z*z*.00016||dot(ny,ny)>z*z*.00016) return 1.;
 vec2 turn=vec2(cos(angle),sin(angle));
 float dark=0.;
 float r=min(.045,.051/(max(.15,z)*viewHalf.y));
 for(int i=0;i<9;i++){
  float t=(float(i)+.44)/9.;
  vec2 q=uv+turn*(.064+.936*t*t)*r*vec2(resolution.y/resolution.x,1.);
  vec3 v=viewPoint(q,zAt(q))-p;
  float len2=dot(v,v)+.000009;
  dark+=max(0.,dot(n,v)*inversesqrt(len2)-.126)*.0038/(.0038+len2);
  turn=golden*turn;
 }
 return clamp(1.-dark*.157,.56,1.);
}
vec3 focusDisk(vec2 uv,vec3 base,float z,float angle){
 float radius=min(2.55,max(0.,abs(1.-focus/max(.02,z))-.084))*aperture*resolution.y;
 if(radius<.4)return base;
 vec2 spiral=vec2(cos(angle),sin(angle));
 vec3 sum=base;
 float weights=1.;
 for(int i=0;i<22;i++){
   vec2 sampleUv=uv+spiral*sqrt((float(i)+.37)/22.)*radius*dims;
   float dz=zAt(sampleUv);
   float weight=smoothstep(.65,.97,dz/z);
   if(z<focus)weight=mix(.65,1.,weight);
   sum+=min(texture2D(image,sampleUV(sampleUv,frameArea)).rgb,vec3(20.))*weight;
   weights+=weight;
   spiral=golden*spiral;
 }
 return mix(base,sum/weights,smoothstep(.4,1.26,radius));
}
// Integrate a physical shutter along the direction of travel. Neighbouring
// depth and a tight subject volume protect feathers, tyres and passers-by.
vec3 shutter(vec2 uv,vec3 col,float depth,float noise){
 if(depth>147.||dot(travel,travel)<.000001)return col;
 vec3 ray=viewPoint(uv,depth);
 vec3 local=(eyeToStage*vec4(ray,1.)).xyz-rider;
 vec3 d=local/vec3(1.37,1.182,.546+spread*1.347);
 float still=smoothstep(1.,1.43,length(d));
 if(still<.011)return col;
 vec3 rear=ray+travel;
 vec2 stepUV=(rear.xy/max(.06,-rear.z)-ray.xy/depth)*.5/viewHalf;
 vec2 motion=stepUV*still;
 float strength=length(motion*resolution);
 if(strength<.64)return col;
 motion*=min(1.,resolution.y*.076/max(.1,strength));
 vec3 total=col*2.3;
 float w=2.3;
 for(int j=0;j<12;j++){
   float u=(float(j)+noise)/12.-.5;
   vec2 tap=uv+motion*u;
   float z=zAt(tap);
   float k=(1.-.69*abs(u))*(1.-smoothstep(.02,.19,abs(z-depth)/depth));
   total+=min(vec3(16.),texture2D(image,sampleUV(tap,frameArea)).rgb)*k;
   w+=k;
 }
 return mix(col,total/w,still*smoothstep(.6,3.76,strength)*.942);
}
void main(){
 vec2 uv=uvScreen;
 float z=zAt(uv);
 float noise=randomPixel(gl_FragCoord.xy);
 float occ=occlusion(uv,viewPoint(uv,z),z,6.283185*noise);
 vec3 point=texture2D(image,sampleUV(uv,frameArea)).rgb;
 vec3 col=focusDisk(uv,point,z,noise*6.283185);
 col=shutter(uv,col,z,noise);
 col*=mix(1.,occ,.87);
 vec3 scatter=texture2D(halo,sampleUV(uv,glowArea)).rgb;
 vec2 edge=uv-.5;
 col*=1.-(.34+.341*pressure)*dot(edge,edge);
 col=col*grade+scatter*(.091+.052*pressure);
 gl_FragColor=vec4(max(vec3(0.),col),1.);
`
const filmFragment = filmBase + finishColor + '}'
const opticsFragment = filmBase + '}'
const presentFragment = `
 varying vec2 uvScreen;
 uniform float contrast,grain;
 ${reconstruct}
 float displayNoise(vec2 p){
   return fract(52.982013*fract(dot(p,vec2(.06711056,.00583715))));
 }
 void main(){
   float noise=displayNoise(gl_FragCoord.xy);
   gl_FragColor=vec4(reconstructColor(uvScreen),1.);
   ${finishColor}
 }`
function target(depth = false) {
  const rt = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: depth,
    type: T.HalfFloatType,
    colorSpace: T.LinearSRGBColorSpace,
    generateMipmaps: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  })
  if (depth) {
    rt.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType)
    rt.depthTexture.minFilter = T.NearestFilter
    rt.depthTexture.magFilter = T.NearestFilter
  }
  return rt
}
function pass(fragmentShader, uniforms) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: screenVertex,
    fragmentShader,
    depthWrite: false,
    depthTest: false,
    toneMapped: fragmentShader === filmFragment || fragmentShader === presentFragment,
  })
}
export function lens(renderer) {
  const color = target(true)
  const reduced = target()
  const glare = target()
  const spread = target()
  color.samples = Math.min(4, renderer.capabilities.maxSamples)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.info.autoReset = false
  const scene = new T.Scene()
  const ortho = new T.Camera()
  const plate = new T.BufferGeometry()
  plate.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const dims = new T.Vector2()
  const frameArea = new T.Vector4()
  const glowArea = new T.Vector4()
  const renderPixels = new T.Vector2()
  const texel = new T.Vector2()
  const crispness = { value: 0 }
  const inverse = new T.Quaternion()
  const neutral = V(0, 0.88, 0)
  const resolution = new T.Vector2()
  const planes = new T.Vector2()
  const viewHalf = new T.Vector2()
  const uniforms = {
    image: { value: color.texture },
    frameArea: { value: frameArea },
    glowArea: { value: glowArea },
    rangeMap: { value: color.depthTexture },
    halo: { value: glare.texture },
    dims: { value: dims },
    resolution: { value: resolution },
    planes: { value: planes },
    viewHalf: { value: viewHalf },
    principal: { value: new T.Vector2() },
    focus: { value: 3 },
    aperture: { value: 0.0034 },
    grain: { value: 0.011 },
    contrast: { value: 1.027 },
    grade: { value: V(1, 1, 1) },
    eyeToStage: { value: new T.Matrix4() },
    travel: { value: V() },
    rider: { value: V() },
    spread: { value: 0 },
    pressure: { value: 0 },
  }
  const finish = pass(filmFragment, uniforms)
  const optics = pass(opticsFragment, uniforms)
  const present = pass(presentFragment, {
    reduced: { value: reduced.texture },
    renderPixels: { value: renderPixels },
    frameArea: uniforms.frameArea,
    crispness,
    contrast: uniforms.contrast,
    grain: uniforms.grain,
  })
  const bloom = pass(bloomFragment, {
    image: { value: color.texture },
    texel: { value: texel },
    frameArea: uniforms.frameArea,
  })
  const axis = new T.Vector2()
  const blur = pass(blurFragment, {
    image: { value: glare.texture },
    axis: { value: axis },
    glowArea: uniforms.glowArea,
  })
  const quad = new T.Mesh(plate, finish)
  quad.frustumCulled = false
  scene.add(quad)
  let changed = false
  function fit(w, h, rw, rh) {
    if (w === resolution.x && h === resolution.y && rw === renderPixels.x && rh === renderPixels.y) return
    changed = rw !== w || rh !== h
    resolution.set(w, h)
    renderPixels.set(rw, rh)
    dims.set(1 / w, 1 / h)
    texel.set(1 / rw, 1 / rh)
    renderWindow(color, w, h, rw, rh, frameArea)
    if (changed) renderWindow(reduced, w, h, rw, rh)
    // Preserve optical radii in display pixels. The depth of field,
    // ambient occlusion and physical shutter keep the same world scale.
    crispness.value = 0.194 * clamp(2 * (1 - Math.min(rw / w, rh / h)))
    const cw = Math.ceil(w / 4),
      ch = Math.ceil(h / 4),
      gw = Math.ceil(rw / 4),
      gh = Math.ceil(rh / 4)
    renderWindow(glare, cw, ch, gw, gh, glowArea)
    renderWindow(spread, cw, ch, gw, gh)
  }
  function expose(
    stage,
    camera,
    {
      focus,
      aperture = 0.0031,
      gain = 1,
      contrast = 1.025,
      tint = [1, 1, 1],
      grain = 0.011,
      velocity,
      subject,
      wings = 0,
      pressure = 0,
      pixelWidth,
      pixelHeight,
    } = {},
  ) {
    const { width: w, height: h } = renderer.domElement
    fit(w, h, pixelWidth ?? w, pixelHeight ?? h)
    renderer.info.reset()
    renderer.toneMappingExposure = gain
    renderer.setRenderTarget(color)
    renderer.render(stage, camera)
    uniforms.rangeMap.value = color.depthTexture
    quad.material = bloom
    renderer.setRenderTarget(glare)
    renderer.render(scene, ortho)
    quad.material = blur
    const s = clamp(h / 960, 0.72, 3.5)
    axis.set(s / glare.width, 0)
    blur.uniforms.image.value = glare.texture
    renderer.setRenderTarget(spread)
    renderer.render(scene, ortho)
    axis.set(0, s / glare.height)
    blur.uniforms.image.value = spread.texture
    renderer.setRenderTarget(glare)
    renderer.render(scene, ortho)
    uniforms.focus.value = focus ?? camera.position.distanceTo(neutral)
    uniforms.aperture.value = aperture
    uniforms.grade.value.fromArray(tint)
    uniforms.contrast.value = contrast
    uniforms.grain.value = grain
    uniforms.eyeToStage.value.copy(camera.matrixWorld)
    uniforms.travel.value.setScalar(0)
    if (velocity)
      uniforms.travel.value.copy(velocity).applyQuaternion(inverse.copy(camera.quaternion).invert())
    if (subject) uniforms.rider.value.copy(subject)
    uniforms.spread.value = wings
    uniforms.pressure.value = pressure
    const tan = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom
    viewHalf.set(tan * camera.aspect, tan)
    const view = camera.view
    if (view?.enabled)
      uniforms.principal.value.set(-view.offsetX / view.fullWidth, view.offsetY / view.fullHeight)
    else uniforms.principal.value.set(0, 0)
    planes.set(camera.near, camera.far)
    if (changed) {
      quad.material = optics
      renderer.setRenderTarget(reduced)
      renderer.render(scene, ortho)
      quad.material = present
    } else quad.material = finish
    renderer.setRenderTarget(null)
    renderer.render(scene, ortho)
  }
  return {
    expose,
    uniforms,
    renderPixels,
    frameArea,
    glowArea,
    dispose() {
      for (const t of [color, glare, spread, reduced, finish, optics, present, bloom, blur, plate])
        t.dispose()
    },
  }
}
export function rendererFor(canvas) {
  const context = canvas.getContext('webgl2', {
    // Only one opaque fullscreen triangle targets the default framebuffer.
    // Geometry keeps all four samples in the offscreen HDR color buffer.
    antialias: false,
    depth: false,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  })
  if (!context) return null
  const r = new T.WebGLRenderer({ canvas, context, antialias: false, alpha: false, depth: false })
  if (!r.extensions.has('EXT_color_buffer_float')) return null
  return r
}
