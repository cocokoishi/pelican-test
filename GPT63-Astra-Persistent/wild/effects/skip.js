import { T, seed, signed, TAU, cos, sin } from '../lib/space.js'

// Several pods can be entering and leaving the water on the same frame.
// All droplets share a single draw and an instance keeps its own source.
export function sprayBanks(root, n) {
  const quad = new T.PlaneGeometry(1, 1)
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', quad.attributes.position)
  g.setAttribute('uv', quad.attributes.uv)
  g.setIndex(quad.index)
  const grains = 264
  const r = seed(463718)
  const total = grains * n
  const rise = [],
    drift = []
  for (let i = 0; i < total; i++) {
    const angle = r() * TAU
    const radial = 0.52 + 3.44 * r()
    rise.push(cos(angle) * radial, 1.62 + 5.31 * r(), sin(angle) * radial, r() * 0.364)
    drift.push(Math.floor(i / grains), 0.023 + 0.091 * r() ** 2, 0.691 + r() * 0.34, signed(r))
  }
  g.setAttribute('launch', new T.InstancedBufferAttribute(new Float32Array(rise), 4))
  g.setAttribute('grain', new T.InstancedBufferAttribute(new Float32Array(drift), 4))
  g.instanceCount = total
  const origin = Array.from({ length: n }, () => new T.Vector4())
  const mass = new Float32Array(n)
  const shadow = { value: 0 }
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { center: { value: origin }, size: { value: mass }, twilight: shadow },
    vertexShader: `
      attribute vec4 launch,grain;
      varying vec2 surface;
      varying float foam;
      uniform vec4 center[${n}];
      uniform float size[${n}];
      void main(){
         int j=int(grain.x);
         float scale=size[j];
         vec4 point=center[j];
         float t=point.w-launch.w;
         float y=.18+launch.y*t-4.905*t*t;
         vec3 p=point.xyz+scale*vec3(launch.x*t,y,launch.z*t);
         surface=uv*2.-1.;
         foam=smoothstep(-.016,.125,t)*(1.-smoothstep(.341,1.416,t))*smoothstep(-.18,.211,y)*grain.z;
         float cloud=step(.69,grain.w);
         foam*=mix(1.,.191,cloud);
         vec4 view=modelViewMatrix*vec4(p,1.);
         vec2 direction=normalize((mat3(modelViewMatrix)*vec3(launch.x,launch.y-9.81*t,launch.z)).xy+.0001);
         float radius=scale*(grain.y+cloud*(.196+.241*t));
         view.xy+=surface.x*direction*(radius+.067)+surface.y*radius*vec2(-direction.y,direction.x);
         gl_Position=scale>.01&&t<1.62&&t>-.03?projectionMatrix*view:vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
       uniform float twilight;
       varying vec2 surface;
       varying float foam;
       void main(){
         float d=dot(surface,surface);
         if(d>1.||foam<.006)discard;
         gl_FragColor=vec4(vec3(1.047,1.169,1.235)*(1.-.778*twilight),foam*pow(1.-d,1.564));
         #include <colorspace_fragment>
       }`,
  })
  const mist = new T.Mesh(g, m)
  mist.frustumCulled = false
  mist.renderOrder = 5
  root.add(mist)
  function clear() {
    mass.fill(0)
    mist.visible = false
  }
  function contact(k, local, age, power, dark) {
    origin[k].set(local.x, local.y, local.z, age)
    mass[k] = power
    shadow.value = dark
    mist.visible = true
  }
  return { clear, contact, mist }
}
