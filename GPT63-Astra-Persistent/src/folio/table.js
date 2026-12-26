import { T, group, mesh, box, rod, tube, egg } from '../shape.js'
import { width as W, height as H, segments, focalX, strip } from './turn.js'

const ink = 0x08263b
const brass = 0xe8ad4c
const vectorShader = `varying vec2 u;varying vec3 n;
 void main(){u=uv;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const pageShader = `uniform sampler2D frontMap,backMap;
 uniform float side,shading;
 varying vec2 u;varying vec3 n;
 void main(){
  vec2 pos=gl_FrontFacing?u:vec2(1.-u.x,u.y);
  vec3 paper=gl_FrontFacing?texture2D(frontMap,pos).rgb:texture2D(backMap,pos).rgb;
  vec3 dir=normalize(n)*(gl_FrontFacing?1.:-1.);
  float bend=pow(1.-clamp(dir.z,0.,1.),.62);
  float sunlight=1.0-.33*bend+.22*dir.x+.064*dir.y;
  float spine=side<-.5?1.-u.x:u.x;
  float gutter=1.-.45*exp(-spine*30.)-.11*exp(-spine*6.);
  float reflected=1.+.024*exp(-pow(abs((spine-.09)*19.),2.));
  float occlusion=1.-shading*exp(-spine*4.);
  gl_FragColor=vec4(paper*sunlight*reflected*gutter*occlusion,1.);
  #include <colorspace_fragment>
 }`
function leaf(parent, geometry, side) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      frontMap: { value: null },
      backMap: { value: null },
      side: { value: side },
      shading: { value: 0 },
    },
    vertexShader: vectorShader,
    fragmentShader: pageShader,
  })
  const page = new T.Mesh(geometry, mat)
  page.frustumCulled = false
  parent.add(page)
  return page
}
function curlingLeaf(p) {
  const geo = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(6 * (segments + 1)), 3)
  const normal = new T.BufferAttribute(new Float32Array(6 * (segments + 1)), 3)
  const uv = new T.BufferAttribute(new Float32Array(4 * (segments + 1)), 2)
  geo.setAttribute('position', position)
  geo.setAttribute('normal', normal)
  geo.setAttribute('uv', uv)
  const indices = []
  for (let j = 0; j <= segments; j++) {
    const i = j * 2
    uv.setXY(i, j / segments, 0)
    uv.setXY(i + 1, j / segments, 1)
    if (j < segments) indices.push(i, i + 2, i + 1, i + 2, i + 3, i + 1)
  }
  geo.setIndex(indices)
  const sheet = leaf(p, geo, 0)
  sheet.position.z = 0.014
  function deform(f, board) {
    const values = strip(f, board)
    for (let j = 0; j <= segments; j++) {
      const { x, z, nx, nz } = values[j]
      for (let i = 0; i <= 1; i++) {
        position.setXYZ(2 * j + i, x, H * (i - 0.5), z)
        normal.setXYZ(2 * j + i, nx, 0, nz)
      }
    }
    position.needsUpdate = normal.needsUpdate = true
  }
  return { sheet, deform }
}
function softShadow(p, x, y, z, w, h, f = 0.64) {
  const plane = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { opacity: { value: f } },
      vertexShader: vectorShader,
      fragmentShader: `varying vec2 u;uniform float opacity;
   void main(){vec2 d=abs(u*2.-1.);float a=1.-smoothstep(.73,1.,max(d.x,d.y));gl_FragColor=vec4(.025,.066,.121,opacity*a);}`,
    }),
  )
  plane.position.set(x, y, z)
  p.add(plane)
  return plane
}
function desk(scene) {
  // A dark survey table with compass rings and fine parallels inscribed in it.
  const surface = new T.Mesh(
    new T.PlaneGeometry(120, 100),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
   float line(float n,float w){return 1.-smoothstep(0.,max(fwidth(n),.0005),abs(n)-w);}
   void main(){
    vec2 q=p+vec2(6.2,-1.65);
    float r=length(q),angle=atan(q.y,q.x);
    float grid=line(fract(p.x*.712)-.5,.001)+line(fract(p.y*.712)-.5,.001);
    float brass=line(r-2.3,.006)+line(r-2.43,.003)+line(r-1.18,.006);
    brass+=line(sin(angle*4.)*r,.004)*(1.-smoothstep(1.92,2.94,r));
    brass+=step(2.18,r)*step(r,2.32)*line(sin(angle*60.),.061);
    float wave=.16*sin(p.x*1.368)+.19*sin(p.x*3.61+p.y)+.11*cos(p.x*5.1);
    float chart=line(p.y+3.6+wave-.74*cos(p.x*.546),.012);
    vec3 c=mix(vec3(.035,.172,.209),vec3(.059,.272,.295),.61+.4*sin(.397*p.x-.308*p.y));
    c+=vec3(.071,.077,.057)*(grid*.38+chart+brass*.998);
    c+=.011*(fract(sin(dot(floor(p*193.),vec2(1.13,329.418)))*741.45)-.5);
    gl_FragColor=vec4(c*(1.05-.344*smoothstep(3.,11.,length(p))),1.);
   }`,
    }),
  )
  surface.position.z = -0.417
  scene.add(surface)
  const pencil = group(scene, 5.558, -0.724, -0.336)
  pencil.rotation.z = -0.214
  softShadow(pencil, 0.051, -0.048, -0.079, 0.293, 4.18, 0.79)
  mesh(pencil, new T.CylinderGeometry(0.092, 0.092, 3.334, 6), 0xe8a528)
  mesh(pencil, new T.CylinderGeometry(0.012, 0.092, 0.338, 12), 0xe3b071, 0, 1.832, 0)
  mesh(pencil, new T.CylinderGeometry(0.006, 0.031, 0.118, 8), 0x112d3e, 0, 1.988, 0)
  mesh(pencil, new T.CylinderGeometry(0.099, 0.099, 0.239, 16), brass, 0, -1.63, 0)
  mesh(pencil, new T.CylinderGeometry(0.091, 0.091, 0.214, 16), 0xe86558, 0, -1.842, 0)
  for (const y of [-1.695, -1.564])
    mesh(pencil, new T.CylinderGeometry(0.1, 0.1, 0.031, 16), 0x9f591f, 0, y, 0)
  for (let n = 0; n < 2; n++) {
    const clip = group(scene, -5.321 - n * 0.527, -1.847 - 0.371 * n, -0.366)
    clip.rotation.z = -0.521 + n * 0.952
    tube(
      clip,
      n ? brass : 0xe85839,
      [
        [0.09, 0.204, 0],
        [0.09, -0.322, 0],
        [0, -0.411, 0],
        [-0.094, -0.303, 0],
        [-0.094, 0.321, 0],
        [0.047, 0.47, 0],
        [0.191, 0.328, 0],
        [0.19, -0.226, 0],
      ],
      0.024,
    )
  }
}
function stack(p, side) {
  const g = group(p, (side * W) / 2, 0, 0)
  softShadow(g, 0.085, -0.116, -0.401, W * 1.247, H * 1.201, 0.84)
  mesh(g, new T.BoxGeometry(W + 0.201, H + 0.226, 0.119), ink, 0, 0, -0.277)
  for (let j = 0; j < 6; j++) {
    box(g, j % 2 ? 0xc9a483 : 0xf0e4c6, 0.013 * side, 0, -0.031 - j * 0.032, W + 0.021, H + 0.011, 0.032)
  }
  for (const y of [-1, 1])
    box(g, brass, (W * 0.5 + 0.028) * side, (H * 0.5 + 0.027) * y, -0.219, 0.146, 0.141, 0.056)
  const page = leaf(g, new T.PlaneGeometry(W, H), side)
  return { g, page }
}
function texture(m, front, back = front) {
  m.visible = !!front
  m.material.uniforms.frontMap.value = front
  m.material.uniforms.backMap.value = back
}
export function table() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x183d4d)
  const camera = new T.PerspectiveCamera(16.8, 1, 0.05, 100)
  const sun = new T.DirectionalLight(0xffefda, 2.317)
  sun.position.set(-3.34, 4.44, 8)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xe0f2ff, 1.783))
  desk(scene)
  const binding = group(scene),
    a = stack(binding, -1),
    b = stack(binding, 1)
  const { sheet, deform } = curlingLeaf(binding)
  box(binding, ink, 0, 0, -0.238, 0.184, H + 0.157, 0.396)
  for (const side of [-1, 1])
    rod(binding, brass, [0.009, side * 2.751, 0.016], [0.009, side * 2.951, 0.016], 0.021)
  const cord = group(binding, 0, -2.854, -0.205)
  box(cord, 0xd53528, 0, -0.262, 0, 0.183, 1.074, 0.048)
  box(cord, brass, 0, -0.612, 0.038, 0.189, 0.096, 0.047)
  egg(cord, 0xf4be57, 0, -0.871, 0, 0.107, 0.128, 0.084)
  function lay(input) {
    texture(a.page, input.left)
    texture(b.page, input.right)
    texture(sheet, input.front, input.back)
  }
  function draw(renderer, { from, to, k, portrait, aspect }) {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    const available = Math.max(0.56, 1 - 138 / Math.max(300, innerHeight))
    const span = Math.max((H + 0.619) / available, (portrait ? W * 1.135 : W * 2.23) / aspect)
    const distance = span / (2 * Math.tan((camera.fov * Math.PI) / 360))
    camera.position.set(0, -distance * 0.042, distance)
    camera.lookAt(0, 0, 0)
    const shift0 = focalX(from, portrait),
      shift1 = focalX(to, portrait)
    const angle = Math.sin(Math.PI * k)
    binding.position.x = -(shift0 + (shift1 - shift0) * k)
    binding.position.y = -0.03
    cord.position.x = 0.367 * (1 - 2 * (from === 49 ? 1 - k : to === 49 ? k : 0))
    cord.rotation.z = 0.08 * angle - 0.065
    const f = to < from ? 1 - k : k
    const turning = sheet.visible
    a.g.visible = !!a.page.visible
    b.g.visible = !!b.page.visible
    a.page.material.uniforms.shading.value = turning ? angle * 0.437 : 0
    b.page.material.uniforms.shading.value = turning ? angle * 0.118 : 0
    if (turning) deform(f, from === 0 || to === 0 || from === 49 || to === 49)
    renderer.render(scene, camera)
  }
  function clear() {
    lay({ left: null, right: null, front: null, back: null })
  }
  return { draw, lay, clear }
}
