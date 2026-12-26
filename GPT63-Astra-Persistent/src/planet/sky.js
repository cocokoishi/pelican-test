import { T, mesh, group, ring } from '../shape.js'
import { rand, round } from '../scenery.js'
import { seaLevel, tau } from './orbit.js'

// Brush-like bands of ionised gas. The camera carries this distant sky
// while the moons have parallax of their own. UVs survive tiled print views.
const vertex = `
 varying vec2 tex;
 void main(){
  tex=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragment = `
 uniform float t,aspect;
 varying vec2 tex;
 float rand2(vec2 p) {
   vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p) {
   vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(rand2(a),rand2(a+vec2(1.,0.)),f.x),
              mix(rand2(a+vec2(0.,1.)),rand2(a+vec2(1.)),f.x),f.y);
 }
 float cloud(vec2 p) {
  mat2 m=mat2(1.64,-1.23,1.23,1.64);
  float f=.54*noise(p); p=m*p;
  f+=.25*noise(p); p=m*p;
  f+=.12*noise(p); p=m*p;
  return f+.06*noise(p);
 }
 float star(vec2 v, float cells, float chance, float size, float phase){
    vec2 cell=floor(v*cells);
    float r=rand2(cell);
    if(r<chance)return 0.;
    vec2 d=fract(v*cells)-.22-.56*vec2(rand2(95.+cell),rand2(62.-cell));
    float k=length(d)*size;
    float s=.68+.32*sin(phase+r*1012.);
    return (exp(-k*k)+.06*exp(-.08*k*k))*s;
 }
 void main(){
  vec2 uv=(tex-.5)*vec2(aspect,1.);
  vec2 p=uv+vec2(.025*sin(.031*t),0.);
  float warp=cloud(p*3.2+vec2(3.83,2.17));
  vec2 v=vec2(p.x+.2*warp,p.y-.33*p.x+.18*warp);
  float gas=cloud(v*vec2(4.,10.)+15.);
  float stripe=exp(-abs(v.y+.068-.152*gas)*4.85);
  float band=(.143+gas*.852)*stripe;
  float tint=.5+.5*sin(p.x*3.+1.3*gas);
  vec3 c=mix(vec3(.004,.006,.044),vec3(.015,.03,.139),warp);
  c+=mix(vec3(.15,.052,.328),vec3(.031,.271,.51),tint)*band;
  c+=vec3(.135,.18,.344)*band*band;
  c+=vec3(.09,.054,.12)*smoothstep(.44,.82,gas)*stripe;
  c+=vec3(.046,.048,.122)*exp(-3.*length(p-vec2(-.19,.019)));
  float sparkle=.62*star(p,120.,.904,10.,1.05*t)+.50*star(p,52.,.91,13.,t*.882);
  c+=vec3(.77,.90,1.)*sparkle;
  c+=.0027*(rand2(floor(tex*4096.))-.5);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`

function glints(parent) {
  const geom = new T.BufferGeometry()
  const points = [],
    colors = [],
    phases = []
  for (let i = 0; i < 245; i++) {
    const cx = (rand() - 0.5) * 3,
      cy = rand() - 0.5
    const pink = rand() < 0.36
    const c = new T.Color(pink ? 0xffd897 : i % 2 ? 0x89fbff : 0xfffaff)
    const size = 0.0014 + 0.0101 * rand() ** 3
    const phase = tau * rand()
    const point = (j) => {
      const a = j * Math.PI * 0.25
      const h = j % 2 ? 0.2 : 1
      points.push(cx + 0.72 * h * size * Math.cos(a), cy + h * size * Math.sin(a), 0)
      colors.push(c.r, c.g, c.b)
      phases.push(phase)
    }
    for (let j = 0; j < 8; j++) {
      point(j)
      point(j + 1)
      points.push(cx, cy, 0)
      colors.push(c.r, c.g, c.b)
      phases.push(phase)
    }
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geom.setAttribute('tint', new T.Float32BufferAttribute(colors, 3))
  geom.setAttribute('phase', new T.Float32BufferAttribute(phases, 1))
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 } },
    vertexShader: `uniform float t;attribute vec3 tint;attribute float phase;varying vec4 hue;
    void main(){hue=vec4(tint,.68+.31*cos(t*2.+phase));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec4 hue;void main(){ gl_FragColor=hue;
    #include <colorspace_fragment>
  }`,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  })
  const group = mesh(parent, geom, material)
  group.castShadow = group.receiveShadow = false
  return (t) => {
    material.uniforms.t.value = t
  }
}
function saturn(root) {
  const p = group(root)
  const weather = new T.MeshStandardMaterial({ color: 0xffad68, roughness: 0.81 })
  weather.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 local;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocal=position;')
    shader.fragmentShader =
      'varying vec3 local;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
    float h=local.y*47.;
    float tint=sin(h)+.26*sin(h*3.5);
    diffuseColor.rgb*=mix(vec3(.91,.41,.37),vec3(1.,1.15,1.43),smoothstep(-.7,1.,tint));
    diffuseColor.rgb+=vec3(.016,.03,.076);
  `,
      )
  }
  const orb = mesh(p, new T.SphereGeometry(1, 48, 32), weather)
  orb.castShadow = orb.receiveShadow = false
  for (const [a, b, color] of [
    [1.32, 1.39, 0xffbb71],
    [1.42, 1.66, 0xffefcb],
    [1.71, 1.77, 0xce9ade],
    [1.79, 1.811, 0xffce85],
  ]) {
    const halo = mesh(
      p,
      new T.RingGeometry(a, b, 96),
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    )
    halo.rotation.x = Math.PI / 2
    halo.castShadow = halo.receiveShadow = false
  }
  const moon = round(p, 0xffe1b5, 2.14, -0.09, 0.013, 0.183, 0.183, 0.183)
  moon.castShadow = moon.receiveShadow = false
  return p
}

export function universe(camera) {
  const background = mesh(
    camera,
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, aspect: { value: 1 } },
      vertexShader: vertex,
      fragmentShader: fragment,
      depthWrite: false,
    }),
    0,
    0,
    -150,
  )
  background.renderOrder = -100
  background.castShadow = background.receiveShadow = false
  const screen = group(camera, 0, 0, -129)
  const spark = glints(screen)
  const distant = saturn(screen)
  // A smaller ice planet with its own lunar companion.
  const mars = group(screen)
  const turquoise = mesh(mars, new T.SphereGeometry(1, 36, 24), 0x47c6da)
  turquoise.castShadow = turquoise.receiveShadow = false
  const orbit = ring(mars, new T.MeshBasicMaterial({ color: 0xfff2cd }), 0, 0, 0, 1.46, 0.012)
  orbit.castShadow = orbit.receiveShadow = false
  const moon = round(mars, 0xe0ddff, -1.46, 0, 0, 0.151, 0.151, 0.151)
  moon.castShadow = moon.receiveShadow = false
  return (t, overview) => {
    const { aspect } = camera
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360)
    background.scale.set(h * 150 * aspect * 1.01, h * 150 * 1.01, 1)
    background.material.uniforms.t.value = t
    background.material.uniforms.aspect.value = aspect
    screen.scale.setScalar(h * 129)
    spark(t)
    distant.scale.setScalar(0.073 * Math.min(1, aspect))
    distant.position.set(
      -Math.min(aspect * 0.332, 0.87),
      0.206 + 0.046 * Math.sin(0.16 * t) - 0.026 * overview,
      0,
    )
    distant.rotation.set(0.34, 0.09, -0.45 + 0.054 * Math.cos(t * 0.29), 'ZXY')
    mars.position.set(Math.min(aspect * 0.356, 0.95), 0.288 + 0.032 * Math.cos(0.26 * t), -0.09)
    mars.rotation.set(0.995, 0.14, 0.71, 'ZXY')
    mars.scale.setScalar(0.038 * Math.min(1, aspect))
  }
}

export function ocean(root) {
  const sea = new T.MeshPhysicalMaterial({ color: 0x009fba, roughness: 0.284, clearcoat: 0.081 })
  const timer = { value: 0 }
  sea.onBeforeCompile = (shader) => {
    shader.uniforms.timer = timer
    shader.vertexShader =
      'varying vec3 oceanVertex;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\noceanVertex=position;',
      )
    shader.fragmentShader =
      'uniform float timer;varying vec3 oceanVertex;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   vec3 uv=normalize(oceanVertex);
   float w=uv.z*93.+sin(uv.x*13.+timer*.85)+sin(uv.y*23.);
   float wave=.5+.5*sin(w);
   float glitter=max(0.,sin(uv.x*56.+uv.y*85.+uv.z*8.+timer*.3));
   float shoal=smoothstep(.08,.22,abs(uv.z))*(1.-smoothstep(.76,.93,abs(uv.z)));
   diffuseColor.rgb=mix(vec3(.009,.177,.421),vec3(.022,.511,.538),.14+.61*shoal+.17*wave);
   diffuseColor.rgb+=vec3(.29,.26,.29)*pow(glitter,9.)*pow(wave,36.);
  `,
      )
  }
  const water = mesh(root, new T.SphereGeometry(seaLevel, 144, 72), sea)
  water.castShadow = false
  return (t) => {
    timer.value = t
  }
}
