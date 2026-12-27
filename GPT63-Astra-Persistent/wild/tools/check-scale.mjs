// Small offline WebGL fixture. Full production multisample, lens, reflection
// and reconstruction shaders, with measured color readback and no screenshots.
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
const shader = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {T,V} from './wild/lib/space.js'
import {preparePlumage} from './wild/animal/palette.js'
import {bindPlumage} from './wild/animal/skin.js'
import {lens,rendererFor} from './wild/lib/lens.js'
import {roadMirror,reflected} from './wild/coast/reflection.js'
import {rasterSize} from './wild/film/resolution.js'
window.verify=()=>{
 const canvas=document.createElement('canvas')
 const r=rendererFor(canvas)
 if(!r)throw Error('WebGL2 HDR unavailable')
 const gl=r.getContext()
 const faults=[]
 r.debug.onShaderError=(ctx,p,vs,fs)=>faults.push([ctx.getShaderInfoLog(vs),ctx.getShaderInfoLog(fs),ctx.getProgramInfoLog(p)])
 const w=227,h=141
 r.setSize(w,h,false)
 const film=lens(r)
 const scene=new T.Scene()
 const mirror=roadMirror(r,scene)
 const camera=new T.PerspectiveCamera(42,w/h,.05,112)
 camera.position.set(0,1,5)
 camera.lookAt(0,1,0)
 camera.updateMatrixWorld(true)
 const flag=reflected(new T.Mesh(new T.BoxGeometry(1.42,2.11,.12),new T.MeshBasicMaterial({color:0xffb829})))
 scene.add(flag)
 flag.position.set(0,1,0)
 const data=new Uint8Array(w*h*4)
 const render=(percent,color)=>{
   scene.background=new T.Color(color)
   const {width,height}=rasterSize(w,h,percent)
   mirror.capture(camera,V(0,1,0),true,width,height)
   film.expose(scene,camera,{pixelWidth:width,pixelHeight:height,grain:0,focus:5,aperture:.0013,velocity:V(.13,.01,0),subject:V(0,1,0)})
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   const center=4*(Math.floor(h/2)*w+Math.floor(w/2)),c=[...data.slice(center,center+3)]
   const pixels=[...film.renderPixels]
   const frame=[...film.frameArea], reflection=[...mirror.uniforms.wetWindow.value]
   let sum=0,samples=0,green=0
   for(let i=0;i<data.length;i+=4){
     const x=(i/4)%w,y=Math.floor(i/4/w)
     if(x>w-5||y>h-5||x<4||y<4)green=Math.max(green,data[i+1]-data[i+2])
     sum+=data[i]+data[i+1]+data[i+2]
     if(data[i]>data[i+2]+65)samples++
   }
   return {percent,pixels,frame,reflection,c,mean:sum/(3*w*h),green,samples,glError:gl.getError(),out:[canvas.width,canvas.height]}
 }
 const frames=[]
 const base=0x194b82
 frames.push(render(100,base))
 const full=data.slice()
 // Deliberately fill inactive storage with green to catch old pixels at edges.
 render(100,0x15ff25)
 for(const p of [50,65,90,85,55,100])frames.push(render(p,base))
 let maxDiff=0
 for(let i=0;i<full.length;i++)maxDiff=Math.max(maxDiff,Math.abs(data[i]-full[i]))
 const programs=r.info.programs.length
 const scales=[r.capabilities.maxSamples,film.uniforms.image.value.image.width,film.uniforms.image.value.image.height]
 // Deliberately poison the rows the real asphalt cannot sample. Check
 // both signs of the largest legal normal offset against an uncropped pass.
 r.setSize(592,368,false)
 camera.aspect=592/368
 camera.position.set(0,1.8,4)
 camera.lookAt(0,1.8,0)
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld(true)
 const ground=new T.Mesh(new T.PlaneGeometry(35,89,2,36),new T.ShaderMaterial({
    uniforms:mirror.uniforms,
    vertexShader:'uniform mat4 wetCamera; varying vec4 reflectedPoint; void main(){vec4 p=modelMatrix*vec4(position,1.);reflectedPoint=wetCamera*p; gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:\`uniform sampler2D reflector; uniform vec4 wetWindow; varying vec4 reflectedPoint;
      void main(){
        vec2 uv=.5+.5*reflectedPoint.xy/reflectedPoint.w;
        vec2 p=(uv+vec2(0.,gl_FragCoord.x<296.?.067:-.067))*wetWindow.xy;
        gl_FragColor=vec4(textureLod(reflector,p,3.95).rgb,1.);
      }\`
 }))
 ground.geometry.rotateX(-Math.PI/2)
 ground.position.set(0,0,-39)
 const roads={pieces:new Set([ground]),root:new T.Group()}
 const floor=new T.Scene()
 floor.add(ground)
 const compare=new Uint8Array(592*368*4)
 const drawWet=crop=>{
   const normal=V(0,1,0)
   scene.background=new T.Color(0x10ff10)
   mirror.capture(camera,normal,true,592,368)
   scene.background=new T.Color(0x264685)
   mirror.capture(camera,normal,true,592,368,crop)
   r.setRenderTarget(null)
   r.render(floor,camera)
   gl.readPixels(0,0,592,368,gl.RGBA,gl.UNSIGNED_BYTE,compare)
 }
 let covered=0
 scene.onBeforeRender=(engine)=>{
    const t=engine.getRenderTarget()
    if(t)covered=t.scissor.w/t.viewport.w
 }
 drawWet()
 const uncropped=compare.slice()
 drawWet(roads)
 let mirrorError=0,roadPixels=0
 for(let i=0;i<compare.length;i+=4){
    if(compare[i+2]>10)roadPixels++
    for(let c=0;c<3;c++)mirrorError=Math.max(mirrorError,Math.abs(uncropped[i+c]-compare[i+c]))
 }
 const mirrorCheck={covered,mirrorError,roadPixels,error:gl.getError()}
 const poses=new T.Scene()
 const lamp=new T.DirectionalLight(0xffffff,3)
 lamp.position.set(1,2,6)
 lamp.castShadow=true
 lamp.shadow.mapSize.set(128,128)
 Object.assign(lamp.shadow.camera,{left:-3,right:3,bottom:-3,top:3})
 lamp.shadow.camera.updateProjectionMatrix()
 poses.add(lamp,lamp.target,new T.AmbientLight(0xffffff,.36))
 const wall=new T.Mesh(new T.PlaneGeometry(9,5),new T.MeshStandardMaterial({color:0x29405f}))
 wall.position.z=-.67
 wall.receiveShadow=true
 poses.add(wall)
 const parts=[]
 for(const n of [2,3]){
   const root=new T.Group()
   poses.add(root)
   const part=new T.Mesh(new T.BoxGeometry(1.35,1.42,.176,32,32,2),new T.MeshStandardMaterial({color:0xffbc22}))
   part.castShadow=true
   const bones=Array.from({length:n},()=>new T.Bone())
   root.add(part,...bones)
   root.position.x=n===2?-.92:.92
   bones[1].rotation.z=-.3
   bones[1].position.x=.23
   if(n===3)bones[2].rotation.y=.74
   const skeleton=new T.Skeleton(bones, bones.map(()=>new T.Matrix4()))
   bindPlumage(root,skeleton,-2,(y,x,w,k)=>{
     w[k]=.5-.54*y
     w[k+1]=(1-w[k])*(n===2?1:.61)
     w[k+2]=1-w[k]-w[k+1]
     if(n===2)w[k+2]=0
   })
   parts.push(root)
 }
 const sensor=new T.OrthographicCamera(-2.4,2.4,1.5,-1.5,.1,12)
 sensor.position.z=5
 const frameBuffer=new T.WebGLRenderTarget(193,121)
 const skinDraw=()=>{
   const pixels=new Uint8Array(193*121*4)
   r.shadowMap.autoUpdate=true
   r.setRenderTarget(frameBuffer)
   r.render(poses,sensor)
   r.setRenderTarget(null)
   r.readRenderTargetPixels(frameBuffer,0,0,193,121,pixels)
   return pixels
 }
 const before=skinDraw()
 preparePlumage(parts)
 poses.traverse(m=>{if(m.isSkinnedMesh)m.material.needsUpdate=true})
 const after=skinDraw()
 let skinError=0,skinPixels=0
 for(let i=0;i<after.length;i++){
    skinError=Math.max(skinError,Math.abs(after[i]-before[i]))
    if(i%4===0&&after[i]>after[i+2])skinPixels++
 }
 frameBuffer.dispose()
 const skinCheck={skinError,skinPixels,error:gl.getError()}
 const transfer=gl.getContextAttributes()
 film.dispose()
 mirror.dispose()
 r.dispose()
 return {skinCheck,mirrorCheck,frames,maxDiff,programs,scales,transfer,faults}
}`,
  },
  bundle: true,
  minify: true,
  write: false,
})
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
})
try {
  const page = await browser.newPage({ offline: true })
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') issues.push(e.text().slice(0, 600))
  })
  await page.addScriptTag({ content: shader.outputFiles[0].text })
  const result = await page.evaluate(() => window.verify())
  const { frames, maxDiff, programs, scales, transfer, faults } = result
  console.log(JSON.stringify(result))
  assert.deepEqual(faults, [])
  assert.deepEqual(issues, [])
  // Surface, extraction, shared horizontal/vertical blur, native finish,
  // reduced optics and reconstruction. The two blur passes share a program.
  assert.ok(programs >= 6)
  assert.ok(scales[0] >= 1)
  assert.equal(transfer.antialias, false)
  assert.ok(maxDiff <= 1)
  assert.ok(result.skinCheck.skinPixels > 700)
  assert.ok(result.skinCheck.skinError <= 1)
  assert.equal(result.skinCheck.error, 0)
  const { covered, mirrorError, roadPixels, error } = result.mirrorCheck
  assert.ok(covered < 0.93 && covered > 0.5 && roadPixels > 25000)
  assert.ok(mirrorError <= 1)
  assert.equal(error, 0)
  const first = frames[0]
  for (const shot of frames) {
    const { percent, pixels, out, c, mean, green, frame, reflection, samples, glError } = shot
    assert.equal(glError, 0)
    assert.deepEqual(out, [227, 141])
    assert.deepEqual(pixels, [Math.round((227 * percent) / 100), Math.round((141 * percent) / 100)])
    assert.ok(c[0] > c[2] + 65 && c[1] > 87)
    assert.ok(Math.abs(mean - first.mean) < 3.5)
    assert.ok(Math.abs(samples / first.samples - 1) < 0.064)
    assert.ok(green < 19, 'stale edge leaked from preceding green frame')
    assert.ok(Math.abs(frame[0] - percent / 100) < 0.01)
    assert.ok(Math.abs(reflection[1] - percent / 100) < 0.02)
  }
  console.log('Offline resolve, viewport, mirror, border and full-resolution recovery OK')
} finally {
  await browser.close()
}
