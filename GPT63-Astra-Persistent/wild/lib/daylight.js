import { T, V, C, sin, cos, group, rad } from './space.js'
import { imageMap, decode, unpin } from './stock.js'

// Sky coordinates are measured on the original HDR panoramas. Source
// exposures are calibrated to the median radiance of the visible sky.
const setups = {
  surf: ['kloppenheim_06', 0.6119995, 4.64, -0.596, 0xffddad, 3.48, 0xbed6ee, 0.94, 0xc8d4d5, 0.0042, 1.07],
  amber: [
    'qwantani_sunset',
    0.5999146,
    6.042,
    -0.59,
    0xffca8e,
    4.38,
    0xccd6eb,
    0.85,
    0xe5c7aa,
    0.00356,
    1.05,
  ],
  shore: ['table_mountain_2', 0.6383057, 7.25, 0.2, 0xffedc7, 4.04, 0xc9dbef, 0.85, 0xc5d7df, 0.00351, 1.09],
  overcast: ['aristea_wreck', 0.6263428, 47.15, -1.36, 0xfff7e6, 1.28, 0xd7dfea, 1.09, 0xbacdce, 0.007, 1.04],
  morning: [
    'kloofendal_38d_partly_cloudy',
    0.5994873,
    37.84,
    1.72,
    0xfff0d8,
    3.43,
    0xb9d2ed,
    1.02,
    0xc6d3d6,
    0.003,
    1,
  ],
  dusk: ['qwantani_dawn', 0.5968018, 8.217, -0.155, 0xffcca3, 1.04, 0xa4c2e5, 0.78, 0xaeb9ca, 0.0051, 1.12],
  stars: ['qwantani_night', 0.5579834, 50.317, 1.1, 0xb4d5ff, 0.49, 0x769bc8, 0.32, 0x39536b, 0.0027, 1.53],
}
export function daylightSpec(id) {
  const [file, center, degrees, angle, tone, strength, zenith, sky, fog, density, exposure] = setups[id]
  const el = degrees * rad
  const sun = V(sin(angle) * cos(el), sin(el), -cos(angle) * cos(el)).normalize()
  return {
    id,
    file: 'sky/' + file + '_puresky.jpg',
    center,
    angle,
    sun,
    tone,
    strength,
    zenith,
    sky,
    fog,
    density,
    exposure,
    night: id === 'stars',
    storm: id === 'overcast',
  }
}
export const dayKeys = Object.keys(setups)
export const skyGLSL = `
uniform sampler2D radiance;
uniform vec3 solarDir;
uniform vec3 solarColor;
uniform float solarU;
uniform float solarFlux;
uniform float blueHour;
uniform float nightTime;
uniform float skyGain;
uniform float cloudDrift;
uniform vec3 horizonAir;
vec3 skyRadiance(vec3 ray) {
  float height=clamp(ray.y,0.,1.);
  float azi=atan(ray.x,-ray.z);
  float v=1.-asin(height)*.636619772368;
  vec2 st=vec2(azi*.15915494309+solarU+cloudDrift*height,v);
  vec3 color=(exp2(texture2D(radiance,st).rgb*13.)-1.)*.0625;
  // Limit the embedded solar disc before adding the analytic light. This
  // prevents a second moving disc on the water during the afternoon.
  color=min(color,vec3(6.8));
  float cosSun=max(0.,dot(ray,solarDir));
  float halo=pow(cosSun,32.);
  float r=length(ray-solarDir);
  vec3 base=mix(vec3(1.07,.98,.87),vec3(.715,.878,1.),smoothstep(.0,.37,height));
  base=mix(base,mix(vec3(1.12,.72,.56),vec3(.48,.55,.88),smoothstep(.0,.19,height)),blueHour);
  color*=skyGain*base;
  color*=mix(1.,.76,smoothstep(.15,.74,height));
  float l=dot(color,vec3(.24,.68,.08));
  color=mix(vec3(l),color,1.16);
  vec3 haloLight=solarColor*(.28*halo+1.1*exp(-23.*r)+1.4*exp(-94.*r));
  float edge=max(.00018,.65*fwidth(r));
  vec3 solar=solarColor*(1.-smoothstep(.00474-edge,.00474+edge,r))*74.;
  vec3 day=max(vec3(.002),color+solarFlux*(haloLight+solar));
  vec3 midnight=vec3(.019,.044,.087)*(.25+.77*exp(-height*3.74))+
    vec3(.026,.046,.082)*color + color*max(0.,l-.39)*2.06;
  vec3 sky=mix(day,midnight,nightTime);
  float farMist=1.-smoothstep(.003,.086,height);
  float clearLight=smoothstep(.038,.179,r);
  return mix(sky,horizonAir,.692*farMist*clearLight);
}`
function dome(uniforms, env) {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: true,
    uniforms,
    vertexShader: `
     varying vec3 ray;
     void main(){
       ray=position;
       vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
       gl_Position=p.xyww;
     }`,
    fragmentShader: `
      varying vec3 ray;
      ${skyGLSL}
      void main(){
        vec3 dir=normalize(ray);
        vec3 rgb=skyRadiance(dir);
        ${
          env
            ? `float road=smoothstep(.002,.24,-dir.y);
          vec3 land=mix(vec3(.20,.23,.21),vec3(.094,.077,.055),-dir.y);
          rgb=mix(min(rgb,vec3(3.2)),land*skyGain*(1.-.927*nightTime),road);`
            : `
          rgb=mix(rgb,vec3(.36,.45,.54)*skyGain*(1.-.91*nightTime),smoothstep(.0,.08,-dir.y));`
        }
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`,
  })
  const m = new T.Mesh(new T.SphereGeometry(26, 60, 30), material)
  m.renderOrder = -999
  m.frustumCulled = false
  return m
}
export function skyUniforms() {
  return {
    radiance: { value: null },
    solarDir: { value: V() },
    solarColor: { value: C(0xffffff) },
    solarU: { value: 0 },
    solarFlux: { value: 1 },
    nightTime: { value: 0 },
    blueHour: { value: 0 },
    skyGain: { value: 1 },
    cloudDrift: { value: 0 },
    horizonAir: { value: C(0xc8d4d5) },
  }
}
// A tight shadow frustum gives millimetre detail at the tyres and beak.
// Attenuating the outermost band keeps its edges from drawing straight
// bars on the road as it passes through tall grass and outcrops.
function shadowBorder() {
  const source = T.ShaderChunk.shadowmap_pars_fragment
  if (source.includes('shadowCoverage')) return
  T.ShaderChunk.shadowmap_pars_fragment = source.replace(
    'return mix( 1.0, shadow, shadowIntensity );',
    `vec2 toEdge=.5-abs(shadowCoord.xy-.5);
    float shadowCoverage=smoothstep(.0,.149,min(toEdge.x,toEdge.y));
    return mix(1.,shadow,shadowIntensity*shadowCoverage);`,
  )
}
export function daylight(renderer, scene) {
  shadowBorder()
  const sky = skyUniforms()
  const active = dome(sky, false)
  active.layers.enable(1)
  scene.add(active)
  const ambient = group(scene, 'Environmental illumination')
  const sun = new T.DirectionalLight(0xffffff)
  sun.name = 'Sun'
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -3.05, right: 3.05, bottom: -2.7, top: 2.7, near: 0.1, far: 61 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(4096, 4096)
  sun.shadow.normalBias = 0.00155
  sun.shadow.bias = -0.000012
  sun.shadow.radius = 2.4
  sun.shadow.intensity = 0.94
  const bounce = new T.HemisphereLight(0xd6e4ff, 0xd1bd94, 0.39)
  const horizon = new T.DirectionalLight(0xfff8ee, 0.49)
  horizon.position.set(3.7, 1.2, 3.2)
  ambient.add(sun, sun.target, bounce, horizon, horizon.target)
  ambient.traverse((o) => o.layers.enable(1))
  const probeScene = new T.Scene()
  const probeDome = dome(sky, true)
  probeScene.add(probeDome)
  const prefilter = new T.PMREMGenerator(renderer)
  let env = null,
    current = null,
    serial = 0
  function center(x = 0, y = 0.86, z = 0) {
    sun.target.position.set(x, y, z)
    sun.position.copy(sun.target.position).addScaledVector(sky.solarDir.value, 26)
  }
  async function set(id = 'surf') {
    const spec = daylightSpec(id)
    const request = ++serial
    if (current?.id === id) return current
    await decode(spec.file)
    if (serial !== request) return current
    const prev = current
    current = spec
    const { night, storm } = spec
    const dusk = id === 'dusk'
    sky.radiance.value = imageMap(spec.file, [1, 1], { clampV: true, anisotropy: 4 })
    sky.solarDir.value.copy(spec.sun)
    sky.horizonAir.value.set(spec.fog)
    sky.solarColor.value.set(spec.tone)
    sky.solarU.value = spec.center - spec.angle / (2 * Math.PI)
    sky.solarFlux.value = night || dusk || storm ? 0 : spec.strength * 0.245
    sky.nightTime.value = night ? 1 : 0
    sky.blueHour.value = dusk ? 1 : 0
    sky.skyGain.value = dusk ? 0.54 : storm ? 0.71 : 1
    sky.cloudDrift.value = 0
    sun.color.set(spec.tone)
    sun.intensity = spec.strength
    bounce.color.set(spec.zenith)
    bounce.intensity = night ? 0.14 : dusk ? 0.35 : 0.41
    horizon.intensity = night ? 0.045 : storm ? 0.31 : dusk ? 0.19 : 0.408
    horizon.color.set(night ? 0x7db6ed : 0xfff1e1)
    center()
    scene.fog = new T.FogExp2(spec.fog, spec.density)
    const old = env
    env = prefilter.fromScene(probeScene, 0, 0.1, 90, { size: 256 })
    scene.environment = env.texture
    scene.environmentIntensity = spec.sky
    if (old) old.dispose()
    if (prev) unpin(prev.file)
    return spec
  }
  function advance(t) {
    sky.cloudDrift.value = sin(0.007 * t) * 0.019
  }
  return {
    sky,
    sun,
    set,
    center,
    advance,
    get current() {
      return current
    },
  }
}
