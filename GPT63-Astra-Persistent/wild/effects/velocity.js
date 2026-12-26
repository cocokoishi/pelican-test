import { T, V, clamp, smooth, seed, group } from '../lib/space.js'
import { track } from '../coast/track.js'

// Streak a drop over the shutter interval. Water is flung tangentially by
// the tyre, slows in air, then falls back into the plane of the road.
const vertex = `
attribute vec4 packet;
attribute vec4 impulse;
uniform float speed,time,amount,boost,slide,impact;
uniform float ageLift,ageLand;
uniform float grain;
varying vec2 uvPlane;
varying float alpha,shine;
void main(){
 uvPlane=uv*2.-1.;
 float airborne=ageLift;
 float dry=grain;
 float t=fract(packet.x+time*mix(1.94,3.39,impulse.y));
 float age=t*(.32+.19*impulse.y);
 float on=step(airborne,age)*step(age,ageLand);
 float rear=step(.364,impulse.w);
 float side=sign(impulse.z-.5);
 float intensity=clamp(speed*.027,.0,1.);
 float bounce=1.+impact*1.24+slide*.44;
 float vy=(.44+pow(packet.z,2.1)*2.79)*intensity*bounce;
 float y=vy*age-age*age*(4.905-3.45*dry);
 float longSpeed=speed*(.251+.62*packet.y);
 float x=mix(.53,-.564,rear)-longSpeed*age;
 float z=side*(.016+age*(.36+1.816*impulse.x)*bounce)+.39*slide*age;
 vec3 offset=vec3(x,y+.031,z);
 vec3 velocity=vec3(-longSpeed,vy-9.81*age,side*.48+impulse.x);
 vec4 center=modelViewMatrix*vec4(offset,1.);
 float radius=(.00137+.00394*packet.w*packet.w)*(1.+dry*(4.2+impulse.y*21.47));
 vec3 dir=mat3(modelViewMatrix)*velocity;
 vec2 axis=normalize(dir.xy*max(.03,-center.z)+dir.z*center.xy+.00001);
 float smear=min(.066,length(dir.xy)*.00211)*(.842+boost*.47)*(1.-.887*dry);
 center.xy+=axis*uvPlane.x*(radius+smear)+vec2(-axis.y,axis.x)*uvPlane.y*radius;
 gl_Position=projectionMatrix*center;
 float shimmer=pow(impulse.x,.364+3.*impulse.w);
 float body=smoothstep(0.,.051,y+.03)*(1.-smoothstep(.43,1.,t));
 alpha=on*body*amount*mix(.17+.55*packet.w,.069,dry)*mix(.86,1.32,shimmer);
 shine=shimmer;
}`
const fragment = `
uniform float grain;
uniform vec3 light;
uniform vec3 earth;
varying vec2 uvPlane;
varying float alpha,shine;
void main(){
 float aa=dot(uvPlane,uvPlane);
 if(aa>1.||alpha<=.002)discard;
 float density=mix(pow(1.-aa,.777),pow(1.-aa,2.4),grain);
 vec3 tint=mix(light*(.61+shine*1.441),earth,grain);
 gl_FragColor=vec4(tint,density*alpha);
 #include <colorspace_fragment>
}`
function sprayGeometry(count, engine) {
  const geo = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(1, 1)
  geo.setAttribute('position', quad.getAttribute('position'))
  geo.setAttribute('uv', quad.getAttribute('uv'))
  geo.setIndex(quad.getIndex())
  for (const label of ['packet', 'impulse']) {
    const data = Float32Array.from({ length: count * 4 }, engine)
    geo.setAttribute(label, new T.InstancedBufferAttribute(data, 4))
  }
  geo.instanceCount = count
  return geo
}
function flungWater(object, main, engine) {
  const uniforms = {
    speed: { value: 0 },
    time: { value: 0 },
    amount: { value: 0 },
    boost: { value: 0 },
    slide: { value: 0 },
    impact: { value: 0 },
    ageLift: { value: 0 },
    ageLand: { value: 0 },
    grain: { value: 0 },
    light: { value: new T.Color() },
    earth: { value: new T.Color() },
  }
  const material = new T.ShaderMaterial({
    name: 'Fan of spray',
    uniforms,
    vertexShader: vertex,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const cloud = new T.Mesh(sprayGeometry(main ? 724 : 284, engine), material)
  object.add(cloud)
  cloud.frustumCulled = false
  cloud.renderOrder = 4
  return (p, origin, cfg) => {
    const enabled = p.airTime < 0.56 && Math.abs(p.d - origin.d) < 27
    cloud.visible = enabled
    if (!enabled) return
    const basis = track(p.d)
    cloud.position.copy(basis.locate(p.lane)).sub(origin.center)
    cloud.quaternion.copy(basis.angle)
    cloud.rotateY(-p.heading * 0.36)
    const dry = clamp(1 - smooth(0.127, 0.741, cfg.wet))
    uniforms.ageLift.value = p.air ? p.airTime : 0
    uniforms.ageLand.value = p.air ? 2 : p.landed
    uniforms.grain.value = dry
    uniforms.time.value = p.clock % 512
    uniforms.speed.value = p.v
    const land = p.landing * smooth(0.39, 0, p.landed)
    uniforms.impact.value = land
    uniforms.boost.value = p.boost
    uniforms.slide.value = p.slide
    uniforms.amount.value = (0.387 + 0.515 * p.boost + 0.349 * land) * smooth(5, 29, p.v)
    uniforms.light.value.set(cfg.ice > 0.4 ? 0xc4dfef : 0xd5f4ff).multiplyScalar(1.283 - 0.723 * cfg.dark)
    uniforms.earth.value.set(cfg.desert > 0.4 ? 0xd4a373 : 0xada683).multiplyScalar(0.797 - 0.418 * cfg.dark)
  }
}

// A short screen-facing filament sampled from the actual morph target
// at the outermost primary. It remains behind when the wing folds.
function primaryTrail(parent, feather) {
  const path = []
  const n = 54
  const p = new Float32Array(n * 2 * 3),
    ink = new Float32Array(n * 2)
  const mesh = new T.BufferGeometry(),
    idx = []
  for (let j = 0; j < n - 1; j++) {
    const a = j * 2
    idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
  }
  mesh.setIndex(idx)
  mesh.setAttribute('position', new T.BufferAttribute(p, 3).setUsage(T.DynamicDrawUsage))
  mesh.setAttribute('density', new T.BufferAttribute(ink, 1).setUsage(T.DynamicDrawUsage))
  const material = new T.ShaderMaterial({
    name: 'Wingtip vortex',
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `attribute float density;varying float amount;
      void main(){amount=density;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying float amount;
      void main(){gl_FragColor=vec4(.949,1.03,1.136,amount);
      #include <colorspace_fragment>
      }`,
  })
  const ribbon = new T.Mesh(mesh, material)
  parent.add(ribbon)
  ribbon.frustumCulled = false
  ribbon.renderOrder = 3
  const g = feather.geometry
  const start = g.attributes.position,
    spread = g.morphAttributes.position[0]
  let tip = -1,
    min = 1e6
  for (let i = 0; i < start.count; i++) {
    const x = start.getX(i) + spread.getX(i)
    if (x < min) {
      min = x
      tip = i
    }
  }
  const at = V(),
    a = V(),
    b = V(),
    dir = V(),
    normal = V(),
    line = V()
  let lastTime = -1
  return (s, camera, origin) => {
    const t = s.clock
    if (t < lastTime || t - lastTime > 0.45) path.length = 0
    if (t - lastTime > 1 / 133 && s.flight > 0.138) {
      feather.getVertexPosition(tip, at)
      feather.localToWorld(at)
      path.push({
        p: at.clone().add(origin),
        age: t,
        force: smooth(0.17, 0.9, s.flight) * (0.212 + 0.136 * s.boost),
      })
      lastTime = t
    }
    while (path.length && t - path[0].age > 0.329) path.shift()
    if (path.length > n) path.splice(0, path.length - n)
    ribbon.visible = path.length >= 3
    if (!ribbon.visible) return
    for (let i = 0; i < path.length; i++) {
      const pt = path[i],
        u = clamp((t - pt.age) / 0.329)
      const w = 0.0047 + 0.0231 * u
      at.copy(pt.p).sub(origin)
      at.y += u * 0.052
      a.copy(path[Math.max(0, i - 1)].p)
      b.copy(path[Math.min(path.length - 1, i + 1)].p)
      dir.subVectors(camera.position, at)
      normal.crossVectors(line.subVectors(b, a), dir).normalize().multiplyScalar(w)
      const f = pt.force * smooth(1, 0.02, u) * smooth(-1, 2, i)
      for (const sign of [-1, 1]) {
        const j = 2 * i + (sign > 0 ? 1 : 0)
        line
          .copy(at)
          .addScaledVector(normal, sign)
          .toArray(p, j * 3)
        ink[j] = f
      }
    }
    mesh.attributes.position.needsUpdate = true
    mesh.attributes.density.needsUpdate = true
    mesh.setDrawRange(0, (path.length - 1) * 6)
  }
}
export function velocityEffects(parent, team) {
  const root = group(parent, 'Airstream and contact')
  const engine = seed(138197)
  const rain = [team.hero, ...team.rest].map((_, i) => flungWater(root, i === 0, engine))
  const tips = []
  team.hero.root.traverse((node) => {
    if (node.isMesh && node.name.startsWith('Primaries')) tips.push(primaryTrail(root, node))
  })
  function update(s, road, camera, cfg) {
    for (let i = 0; i < rain.length; i++) rain[i](s.all[i], { d: s.d, center: road.origin }, cfg)
    for (const trail of tips) trail(s, camera, road.origin)
  }
  return { root, update }
}
