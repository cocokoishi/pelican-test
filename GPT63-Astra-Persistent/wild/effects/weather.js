import { T, V, C, clamp, smooth, lerp, wrap, group, seed, sin, cos, geometry } from '../lib/space.js'
import { routes } from '../race/course.js'

// Weather fronts stay pinned to the course rather than the render clock.
// Their gusts move through the camera and the pack in world space.
const rainBand = { tent: 0.866, falls: 1, maple: 0.285, home: 0.217, beacon: 0.218 }
const snowBand = { pine: 1, ice: 0.467, aurora: 0.531 }
const flowers = { sakura: 1, pagoda: 0.413, citrus: 0.298 }
const leafFall = { maple: 1, tent: 0.197, falls: 0.183 }
export function weatherAt(d, look) {
  const { route, change } = look
  const next = routes[route.i + 1] || route
  const front = (bands) => lerp(bands[route.kind] || 0, bands[next.kind] || 0, change)
  const wave = sin(0.00473 * d) + 0.457 * cos(0.0237 * d) + 0.361 * sin(0.00184 * d - 0.311)
  const gale = sin(0.0098 * d - 0.391) + 0.397 * sin(0.02117 * d) + 0.337 * cos(0.03153 * d)
  const drizzle = (zone) => {
    const narrow = zone.i === 0 || zone.i === 12 || zone.i === 23
    const threshold = narrow
      ? smooth(0.811, 1.364, wave) * smooth(1306, 2333, d)
      : 0.217 + 0.783 * smooth(-1.043, 0.91, wave)
    const dry = zone.i === 23 ? 1 - smooth(zone.end - 3271, zone.end - 1987, d) : 1
    return (rainBand[zone.kind] || 0) * threshold * dry
  }
  const rain = lerp(drizzle(route), drizzle(next), change)
  const snow = front(snowBand) * (0.194 + 0.806 * smooth(-1.119, 0.882, gale))
  const maple = front(leafFall) * (0.11 + 0.89 * smooth(-1.169, 0.686, gale))
  const petals = front(flowers) * (0.214 + 0.786 * smooth(-1.326, 0.711, wave))
  return { rain, snow, maple, petals }
}
export function setWeather(d, look) {
  const weather = weatherAt(d, look)
  Object.assign(look, weather)
  look.wet = lerp(look.wet, 1, 0.426 * weather.rain)
  return look
}

function sheet(src, n, salt) {
  const g = new T.InstancedBufferGeometry()
  g.index = src.index
  for (const [key, a] of Object.entries(src.attributes)) g.setAttribute(key, a)
  const channel = new Float32Array(n * 4)
  const r = seed(salt)
  for (let i = 0; i < channel.length; i++) channel[i] = r()
  g.setAttribute('seedData', new T.InstancedBufferAttribute(channel, 4))
  g.instanceCount = n
  return g
}

function autumn(maple) {
  const p = [],
    cols = [],
    idx = []
  const mid = maple ? 0.057 : 0.018
  let contour = maple
    ? [
        [0, 1.21],
        [0.12, 0.94],
        [0.27, 1.06],
        [0.203, 0.46],
        [0.363, 0.588],
        [0.427, 0.961],
        [0.592, 0.88],
        [0.816, 0.964],
        [0.777, 0.671],
        [1.127, 0.722],
        [0.927, 0.488],
        [1.11, 0.421],
        [0.52, 0.147],
        [0.822, 0.137],
        [0.93, -0.021],
        [1.176, -0.047],
        [0.867, -0.284],
        [1.027, -0.381],
        [0.273, -0.414],
        [0.406, -0.636],
        [0.09, -0.56],
        [0.049, -0.423],
        [0.03, -0.966],
        [0, -0.971],
      ]
    : [
        [0, 1.073],
        [0.179, 1.226],
        [0.381, 1.129],
        [0.604, 0.896],
        [0.697, 0.596],
        [0.632, 0.159],
        [0.46, -0.323],
        [0.219, -0.677],
        [0.076, -0.959],
        [0, -0.974],
      ]
  contour = contour.concat(
    contour
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  )
  const root = maple ? -0.348 : -0.413
  p.push(0, root * mid, 0)
  const bright = maple ? C(0xffac31) : C(0xf2b0b8)
  const edge = maple ? C(0xb53014) : C(0xffeee9)
  cols.push(bright.r, bright.g, bright.b)
  for (let i = 0; i < contour.length; i++) {
    const [x, y] = contour[i]
    const fold = (maple ? 0.19 : 0.253) * x * x + 0.074 * cos(3.948 * y) + 0.214 * y * y + 0.154 * x * y
    p.push(x * mid, y * mid, fold * mid)
    const cr = edge.clone().lerp(bright, clamp(0.683 - y * 0.341 - 0.373 * Math.abs(x) + sin(i * 4) * 0.169))
    cols.push(cr.r, cr.g, cr.b)
    idx.push(0, ((i + 1) % contour.length) + 1, i + 1)
  }
  return geometry(p, idx, null, cols)
}
export const weatherVertex = `
  attribute vec4 seedData;
  uniform vec3 span;
  uniform vec3 origin;
  uniform vec3 phase[4];
  uniform vec3 speed[4];
  uniform vec3 motion;
  uniform vec3 roadUp;
  uniform vec3 sunDir;
  uniform float exposure;
  uniform float clockAt;
  uniform float shotPixel;
  uniform float intensity;
  uniform float shelter;
  varying float weight;
  varying vec3 hue;
  varying vec2 card;
  varying float noiseKey;
  mat3 turnX(float s){
    float a=cos(s), b=sin(s);
    return mat3(1.,0.,0.,0.,a,b,0.,-b,a);
  }
  mat3 turnZ(float s){
    float a=cos(s), b=sin(s);
    return mat3(a,b,0.,-b,a,0.,0.,0.,1.);
  }
  void main(){
    int i=min(3,int(fract(seedData.w*38.719)*4.));
    vec3 parcel=(fract(seedData.xyz+phase[i])-.5)*span;
    float phaseKey=seedData.y*58.38+seedData.x*23.76;
    float cycl=phaseKey+clockAt*(.891+seedData.z*.812);
    float random=fract(seedData.x*5.143+seedData.w*7.713);
    noiseKey=random;
    vec3 center=parcel+origin;
    vec3 flux=speed[i];
    vec3 ripple=vec3(sin(cycl),.567*cos(1.43*cycl+.911),sin(cycl*.841+2.184));
    #if defined(LITTER)
       center+=ripple*(.719+.531*random);
       center.x+=2.74*sin(phaseKey+clockAt*.65);
       float wake=smoothstep(-1.,.734,-dot(center,motion/max(1.,length(motion))));
       wake*=1.-smoothstep(.743,3.271,length(center));
       center+=wake*vec3(.0,.347+.264*ripple.y,.446*ripple.z);
    #elif defined(FLAKE)
       center+=ripple*(.246+.544*random);
    #else
       center+=ripple*.039;
    #endif
    vec3 ratio=abs(parcel/span);
    float boundary=1.-smoothstep(.388,.497,max(ratio.x,max(ratio.y,ratio.z)));
    vec4 point=viewMatrix*vec4(center,1.);
    float distanceToEye=length(point.xyz);
    float near=smoothstep(.4,1.61,distanceToEye);
    float clearance=dot(center,roadUp);
    float sweep=1.-shelter*(1.-smoothstep(3.63,15.127,length(center.xz)));
    float count=smoothstep(.0,.037,intensity+(.021-seedData.w));
    weight=count*near*boundary*sweep*smoothstep(-.081,.11,clearance);
    if(weight<.0002){
      gl_Position=vec4(3.,3.,3.,1.);
      hue=vec3(0.);
      card=vec2(0.);
      return;
    }
    #if defined(LITTER)
       mat3 tumble=turnZ(cycl*.473+1.13*ripple.y)*turnX(1.741*cycl+phaseKey)*turnZ(phaseKey+.641*cycl);
       float size=.586+.817*random;
       vec3 n=tumble*normal;
       float cosine=dot(n,sunDir);
       float sparkle=pow(max(.0,dot(normalize(center-cameraPosition),sunDir)),6.);
       hue=color*(.69+abs(cosine)*.31+.339*random+.487*sparkle);
       point.xyz+=mat3(viewMatrix)*tumble*position*size;
       card=vec2(0.);
    #else
       card=position.xy*2.;
       float pixel=shotPixel*abs(point.z)/projectionMatrix[1][1];
       float flick=pow(max(0.,dot(normalize(center-cameraPosition),sunDir)),9.);
       #if defined(FLAKE)
         float width=.0043+.018*random*random;
         float radius=max(pixel*1.27,width);
         vec2 xy=card*radius;
         xy.x*=.636+.336*abs(cos(2.14*cycl));
         float a=sin(cycl),b=cos(cycl);
         point.xy+=mat2(b,a,-a,b)*xy;
         weight*=min(1.,width*1.413/radius)*(.534+.377*sin(phaseKey*4.1+clockAt));
         hue=vec3(.917,.952,1.)*(1.347+flick*2.73);
       #else
         vec3 streak=mat3(viewMatrix)*(flux-motion)*exposure;
         vec2 path=streak.xy-streak.z*point.xy/min(-.076,point.z);
         vec2 across=vec2(-path.y,path.x)/max(.001,length(path));
         float bearer=.001+.0027*random*random;
         float radius=max(pixel*.921,bearer);
         point.xyz+=streak*(card.y*.5);
         point.xy+=across*radius*card.x;
         weight*=min(1.,bearer/radius)*(.469+.31*random);
         hue=vec3(.736,.826,.937)*(.988+flick*3.41);
       #endif
    #endif
    gl_Position=projectionMatrix*point;
  }
`

const weatherPixel = `
  uniform vec3 airTint;
  varying float weight;
  varying vec3 hue;
  varying vec2 card;
  varying float noiseKey;
  void main(){
    float a=weight;
    #if defined(FLAKE)
      float radial=length(card);
      float spokes=.5+.5*cos(6.*atan(card.y,card.x)+noiseKey*3.);
      a*=1.-smoothstep(.36,.816+.17*spokes,radial);
    #elif !defined(LITTER)
      a*=(1.-smoothstep(.16,1.,abs(card.x)))*(.317+.683*(1.-card.y*card.y));
    #endif
    if(a<.003)discard;
    gl_FragColor=vec4(airTint*hue,clamp(a,0.,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Infinite fields are evaluated relative to a moving origin, preserving
// sub-centimetre motion even at the far end of the 460.8 km course.
const defaults = {
  rain: [29132, V(45, 26, 45), -10.331, 0.956],
  snow: [14711, V(55, 26, 55), -1.631, 1.383],
  petals: [7438, V(43, 18, 43), -1.092, 0.953],
  maple: [1531, V(46, 21, 46), -1.943, 1.217],
}
export function wrappedPhase(origin, velocity, span, t, out = V()) {
  for (const k of ['x', 'y', 'z']) out[k] = wrap((velocity[k] * t - origin[k]) / span[k] + 0.5)
  return out
}
function shower(parent, type) {
  const [n, span, vertical, wind] = defaults[type]
  const foliage = type === 'maple' || type === 'petals'
  const snow = type === 'snow'
  const shape = foliage ? autumn(type === 'maple') : new T.PlaneGeometry(1, 1)
  const positions = sheet(shape, n, 897671 + n)
  const vector = (i) =>
    V((0.866 + 0.372 * i) * wind, vertical * (0.817 + 0.11 * i), (0.843 + 0.334 * i) * wind)
  const drift = Array.from({ length: 4 }, (_, j) => vector(j))
  const u = {
    span: { value: span },
    origin: { value: V() },
    phase: { value: [V(), V(), V(), V()] },
    speed: { value: drift },
    motion: { value: V() },
    roadUp: { value: V(0, 1, 0) },
    sunDir: { value: V(0, 1, 0) },
    clockAt: { value: 0 },
    shotPixel: { value: 0 },
    shelter: { value: 0 },
    exposure: { value: 0.0111 },
    intensity: { value: 0 },
    airTint: { value: C(0xffffff) },
  }
  const shader = new T.ShaderMaterial({
    name: 'Wind and ' + type,
    uniforms: u,
    depthTest: true,
    depthWrite: false,
    transparent: true,
    forceSinglePass: true,
    side: T.DoubleSide,
    defines: foliage ? { LITTER: 1 } : snow ? { FLAKE: 1 } : {},
    vertexColors: foliage,
    vertexShader: weatherVertex,
    fragmentShader: weatherPixel,
  })
  const mesh = new T.Mesh(positions, shader)
  mesh.frustumCulled = false
  mesh.renderOrder = foliage ? 14 : 16
  mesh.name = 'Passing ' + type
  parent.add(mesh)
  const off = V(),
    windOffset = V()
  function update(s, pose, camera, cfg, spec, h) {
    const density = cfg[type]
    mesh.visible = density > 0.014
    if (!mesh.visible) return
    const t = s.clock
    const cyclone = sin(t * 0.476) * 0.738 + 0.616 * cos(t * 1.17)
    u.intensity.value = density
    u.clockAt.value = t
    u.shelter.value = cfg.underpass || 0
    u.shotPixel.value = 2 / Math.max(1, h)
    u.sunDir.value.copy(spec.sun)
    u.roadUp.value.copy(pose.up)
    u.motion.value
      .copy(pose.forward)
      .multiplyScalar(s.v)
      .addScaledVector(pose.right, s.lateral || 0)
    u.motion.value.y += s.air ? s.vy : 0
    u.exposure.value = 0.0091 + 0.00329 * clamp(s.v / 42)
    const offset = u.origin.value
    camera.getWorldDirection(offset)
    offset.multiplyScalar(span.z * 0.222).add(camera.position)
    offset.y = lerp(4.08, camera.position.y + 1.26, 0.836)
    const gust = wind * 0.912
    windOffset.set(
      gust * (1.416 * sin(t * 0.653) + sin(t * 1.381)),
      0.267 * cyclone,
      gust * 1.784 * sin(t * 0.371),
    )
    off.copy(pose.origin).add(offset).sub(windOffset)
    for (let i = 0; i < 4; i++) wrappedPhase(off, drift[i], span, t, u.phase.value[i])
    const brightness = foliage ? 1.244 : 1.074
    u.airTint.value
      .set(spec.zenith)
      .lerp(C(spec.tone), 0.323)
      .multiplyScalar((1.317 - 0.843 * cfg.dark) * brightness)
  }
  return { mesh, update }
}
export function weather(parent) {
  const root = group(parent, 'Drifting rain, snow and leaves')
  const fields = {}
  function update(s, pose, camera, cfg, spec, h) {
    for (const type of Object.keys(defaults)) {
      if (!fields[type] && cfg[type] > 0.014) fields[type] = shower(root, type)
      fields[type]?.update(s, pose, camera, cfg, spec, h)
    }
  }
  return { root, fields, update }
}
