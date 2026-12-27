import { T, V, C, sin, cos, group, rad, lerp } from './space.js'
import { marineAtmosphere } from './aerial.js'
import { imageMap, decode, unpin } from './stock.js'
import {
  nightCode,
  nightUniforms,
  nightOver,
  useMoon,
  moonFiles,
  lunarElevation,
  lunarAzimuth,
} from './celestial.js'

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
  stars: [
    'qwantani_night',
    0.5579834,
    lunarElevation / rad,
    lunarAzimuth,
    0xb4d5ff,
    0.49,
    0x769bc8,
    0.32,
    0x39536b,
    0.0027,
    1.53,
  ],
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
uniform sampler2D incomingSky;
uniform vec3 solarDir;
uniform vec3 solarColor;
uniform float solarU;
uniform float otherU;
uniform float solarFlux;
uniform vec3 lightStyle;
uniform vec3 nextStyle;
uniform float skyChange;
uniform float nightTime;
uniform float skyGain;
uniform float cloudDrift;
uniform vec3 horizonAir;
${nightCode}
vec3 openSky(vec3 hdr,float height,vec3 style) {
  // Decode and colour each plate separately. A night exposure cannot
  // lend its extreme highlight lift to the daylight plate while fading.
  vec3 color=min(vec3(6.8),(exp2(hdr*13.)-1.)*.0625);
  vec3 base=mix(vec3(1.07,.98,.87),vec3(.715,.878,1.),smoothstep(.0,.37,height));
  base=mix(base,mix(vec3(1.12,.72,.56),vec3(.48,.55,.88),smoothstep(.0,.19,height)),style.y);
  color*=style.z*base;
  color*=mix(1.,.76,smoothstep(.15,.74,height));
  float l=dot(color,vec3(.24,.68,.08));
  color=mix(vec3(l),color,1.16);
  // Compress the baked Milky Way's highlights before accumulating
  // the new moon and the much fainter green emission. The plate is
  // calibrated to remove incident light, not to add a second sun.
  vec3 silver=max(vec3(.0),color)/(1.+.74*l);
  vec3 midnight=vec3(.016,.041,.072)*(.187+.734*exp(-height*4.01))+
    vec3(.019,.031,.071)*silver+vec3(.016,.024,.028)*silver*smoothstep(.376,1.58,l);
  return mix(max(vec3(.002),color),midnight,style.x);
}
vec3 skyRadiance(vec3 ray) {
  float height=clamp(ray.y,0.,1.);
  float azi=atan(ray.x,-ray.z);
  float v=1.-asin(height)*.636619772368;
  vec2 st=vec2(azi*.15915494309+cloudDrift*height,v);
  vec3 sky=openSky(texture2D(radiance,st+vec2(solarU,0.)).rgb,height,lightStyle);
  if(skyChange>.00001){
    vec3 arriving=openSky(texture2D(incomingSky,st+vec2(otherU,0.)).rgb,height,nextStyle);
    sky=mix(sky,arriving,skyChange);
  }
  // A single disc and a single shadow travel along the shortest arc.
  float cosSun=max(0.,dot(ray,solarDir));
  float halo=pow(cosSun,32.);
  float r=length(ray-solarDir);
  vec3 haloLight=solarColor*(.28*halo+1.1*exp(-23.*r)+1.4*exp(-94.*r));
  float edge=max(.00018,.65*fwidth(r));
  vec3 solar=solarColor*(1.-smoothstep(.00474-edge,.00474+edge,r))*74.;
  sky+=solarFlux*(haloLight+solar);
  float pixel=max(.00001,length(fwidth(ray))*.669);
  sky=heavens(ray,sky,azi,pixel);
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
  // The dome has clip depth 1. Draw it after opaque surfaces so early Z
  // rejects the sky behind the peloton, pavement, ground and water. It
  // still precedes all transparent spray, glass and feather filaments.
  m.renderOrder = 1000
  m.frustumCulled = false
  return m
}
export function skyUniforms() {
  return {
    ...nightUniforms(),
    radiance: { value: null },
    solarDir: { value: V() },
    solarColor: { value: C(0xffffff) },
    solarU: { value: 0 },
    solarFlux: { value: 1 },
    nightTime: { value: 0 },
    incomingSky: { value: null },
    otherU: { value: 0 },
    lightStyle: { value: V(0, 0, 1) },
    nextStyle: { value: V(0, 0, 1) },
    skyChange: { value: 0 },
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
function tint(a, b, t) {
  return C(a).lerp(C(b), t)
}
function style(id) {
  return V(id === 'stars' ? 1 : 0, id === 'dusk' ? 1 : 0, id === 'dusk' ? 0.54 : id === 'overcast' ? 0.71 : 1)
}
function flux(s) {
  return s.night || s.storm || s.id === 'dusk' ? 0 : s.strength * 0.245
}
function rim(s) {
  return s.night ? 0.173 : s.storm ? 0.31 : s.id === 'dusk' ? 0.19 : 0.408
}
function ambientLight(s) {
  return s.night ? 0.231 : s.id === 'dusk' ? 0.35 : 0.41
}
function uOffset(s) {
  return s.center - s.angle / (2 * Math.PI)
}
export function passage(a, b, t) {
  const angle = a.angle + Math.atan2(sin(b.angle - a.angle), cos(b.angle - a.angle)) * t
  const altitude = lerp(Math.asin(a.sun.y), Math.asin(b.sun.y), t)
  const sun = V(sin(angle) * cos(altitude), sin(altitude), -cos(angle) * cos(altitude))
  const other = t < 0.5 ? a : b
  return {
    id: a.id,
    angle,
    sun,
    night: other.night,
    storm: other.storm,
    strength: lerp(a.strength, b.strength, t),
    sky: lerp(a.sky, b.sky, t),
    tone: tint(a.tone, b.tone, t),
    zenith: tint(a.zenith, b.zenith, t),
    fog: tint(a.fog, b.fog, t),
    exposure: lerp(a.exposure, b.exposure, t),
    density: lerp(a.density, b.density, t),
  }
}
function illuminate(uniforms, a, b, t) {
  const m = a.spec,
    n = b.spec
  const active = a === b ? m : passage(m, n, t)
  uniforms.radiance.value = a.panorama
  uniforms.incomingSky.value = b.panorama
  uniforms.solarDir.value.copy(active.sun)
  uniforms.horizonAir.value.set(active.fog)
  uniforms.solarColor.value.set(active.tone)
  uniforms.solarU.value = uOffset(m)
  uniforms.otherU.value = uOffset(n)
  uniforms.solarFlux.value = lerp(flux(m), flux(n), t)
  uniforms.lightStyle.value.copy(a.style)
  uniforms.nextStyle.value.copy(b.style)
  uniforms.nightTime.value = lerp(a.style.x, b.style.x, t)
  uniforms.lunarLight.value = uniforms.nightTime.value
  uniforms.skyGain.value = lerp(a.style.z, b.style.z, t)
  uniforms.skyChange.value = t
  return active
}
// The PMREM atlas includes all roughness levels. Mixing the two sets
// in linear HDR also changes the reflections on spokes and wet feathers,
// without changing the compile-time material or adding a material sampler.
export function environmentMixer(renderer) {
  const screen = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sources = { fromMap: { value: null }, toMap: { value: null }, factor: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms: sources,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    blending: T.NoBlending,
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      varying vec2 st;
      uniform sampler2D fromMap,toMap;
      uniform float factor;
      void main(){
        gl_FragColor=mix(texture2D(fromMap,st),texture2D(toMap,st),factor);
      }`,
  })
  const panel = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  panel.frustumCulled = false
  screen.add(panel)
  let target = null
  function mix(from, to, t) {
    if (t <= 0 || from === to) return from.texture
    if (t >= 1) return to.texture
    if (!target) {
      target = new T.WebGLRenderTarget(from.width, from.height, {
        depthBuffer: false,
        stencilBuffer: false,
        type: T.HalfFloatType,
        format: T.RGBAFormat,
        generateMipmaps: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        colorSpace: T.LinearSRGBColorSpace,
      })
      target.texture.mapping = T.CubeUVReflectionMapping
      target.texture.name = 'PMREM.rollingSky'
    }
    if (
      sources.fromMap.value === from.texture &&
      sources.toMap.value === to.texture &&
      sources.factor.value === t
    )
      return target.texture
    const saved = renderer.getRenderTarget()
    const face = renderer.getActiveCubeFace(),
      level = renderer.getActiveMipmapLevel()
    try {
      sources.fromMap.value = from.texture
      sources.toMap.value = to.texture
      sources.factor.value = t
      renderer.setRenderTarget(target)
      renderer.render(screen, camera)
    } finally {
      renderer.setRenderTarget(saved, face, level)
    }
    return target.texture
  }
  function release() {
    // No retained references to discarded plates after the last blend.
    sources.fromMap.value = sources.toMap.value = null
  }
  return { mix, release }
}

export function daylight(renderer, scene) {
  shadowBorder()
  marineAtmosphere()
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
  const sampling = skyUniforms()
  probeScene.add(dome(sampling, true))
  const prefilter = new T.PMREMGenerator(renderer)
  const mixing = environmentMixer(renderer)
  let current = null,
    source = null,
    arrival = null
  let ticket = 0,
    preparation = 0,
    prior = -1
  function center(x = 0, y = 0.86, z = 0) {
    sun.target.position.set(x, y, z)
    sun.position.copy(sun.target.position).addScaledVector(sky.solarDir.value, 26)
  }
  function make(spec) {
    const panorama = imageMap(spec.file, [1, 1], { clampV: true, anisotropy: 4 })
    const plate = { spec, panorama, style: style(spec.id), env: null }
    illuminate(sampling, plate, plate, 0)
    plate.env = prefilter.fromScene(probeScene, 0, 0.1, 90, { size: 256 })
    return plate
  }
  function discard(plate) {
    if (!plate) return
    plate.env.dispose()
    unpin(plate.spec.file)
    if (sampling.radiance.value === plate.panorama) {
      sampling.radiance.value = sampling.incomingSky.value = null
    }
  }
  function apply(t) {
    if (!source) return
    const right = t > 0 && arrival ? arrival : source
    if (right === source) t = 0
    if (prior === t) return
    prior = t
    current = illuminate(sky, source, right, t)
    sun.color.set(current.tone)
    sun.intensity = current.strength
    bounce.color.set(current.zenith)
    bounce.intensity = lerp(ambientLight(source.spec), ambientLight(right.spec), t)
    horizon.intensity = lerp(rim(source.spec), rim(right.spec), t)
    // The moon is ahead of the riders. At night the opposite half of the
    // sky supplies a broad cool fill to their backs and the number plates.
    const night = sky.nightTime.value
    horizon.position.set(3.7 - 7.14 * night, 1.2 + 1.63 * night, 3.2)
    horizon.color.set(0xfff1e1).lerp(C(0xa1c7ec), night)
    if (!scene.fog) scene.fog = new T.FogExp2(current.fog, current.density)
    else {
      scene.fog.color.set(current.fog)
      scene.fog.density = current.density
    }
    scene.environment = mixing.mix(source.env, right.env, t)
    scene.environmentIntensity = current.sky
  }
  async function set(id = 'surf') {
    const stamp = ++ticket
    preparation++
    if (!sky.lunarAtlas.value) {
      await Promise.all(moonFiles.map(decode))
      if (stamp !== ticket) return current
      useMoon(sky)
      useMoon(sampling)
    }
    if (source?.spec.id === id) {
      apply(0)
      return current
    }
    const spec = daylightSpec(id)
    let choice = arrival?.spec.id === id ? arrival : null
    if (!choice) {
      await decode(spec.file)
      if (stamp !== ticket) return current
      choice = make(spec)
    }
    const old = source
    const obsolete = arrival !== choice ? arrival : null
    source = choice
    arrival = null
    prior = -1
    apply(0)
    center()
    mixing.release()
    discard(old)
    discard(obsolete)
    return current
  }
  async function prepare(id) {
    if (!source || id === source.spec.id || id === arrival?.spec.id) return
    const stamp = ++preparation
    const spec = daylightSpec(id)
    await decode(spec.file)
    if (stamp !== preparation) return
    if (arrival) {
      apply(0)
      mixing.release()
      discard(arrival)
    }
    arrival = make(spec)
  }
  function blend(id, target, k) {
    if (!source || source.spec.id !== id) return
    if (!arrival || arrival.spec.id !== target) apply(0)
    else apply(k)
  }
  function advance(t, look) {
    nightOver(sky, t, look)
    sky.cloudDrift.value = sin(0.007 * t) * 0.019
  }
  return {
    sky,
    sun,
    set,
    prepare,
    blend,
    center,
    advance,
    get current() {
      return current
    },
    get pending() {
      return arrival?.spec.id
    },
  }
}
