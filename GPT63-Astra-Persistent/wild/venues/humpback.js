import {
  T,
  V,
  C,
  TAU,
  abs,
  cos,
  sin,
  clamp,
  lerp,
  smooth,
  bell,
  seed,
  group,
  part,
  wire,
  grid,
  spline,
  lengthwise,
  solid,
} from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { mottled } from '../lib/grain.js'
import { track } from '../coast/track.js'
import { breakers } from '../effects/breakers.js'
import { splitAt, routeAt, splitLength } from '../race/course.js'
import { sprint } from '../race/lines.js'

// Adult humpback. The head is broad and slightly depressed. The jaw line,
// rostral tubercles and pleats are attached to this same parametric skin.
const sections = [
  [-6.77, -0.18, 0.057, 0.211],
  [-6.34, -0.06, 0.168, 0.277],
  [-5.81, 0.027, 0.307, 0.259],
  [-5.12, 0.19, 0.442, 0.321],
  [-4.33, 0.26, 0.583, 0.476],
  [-3.73, 0.337, 0.79, 0.61],
  [-3.22, 0.342, 1.01, 0.771],
  [-2.62, 0.28, 1.164, 0.949],
  [-1.737, 0.143, 1.349, 1.211],
  [-0.821, -0.034, 1.529, 1.493],
  [0.21, -0.147, 1.661, 1.652],
  [1.413, -0.129, 1.751, 1.762],
  [2.73, -0.093, 1.69, 1.744],
  [3.49, -0.112, 1.493, 1.663],
  [4.27, -0.193, 1.245, 1.488],
  [4.95, -0.171, 0.954, 1.284],
  [5.681, -0.152, 0.69, 1.021],
  [6.146, -0.143, 0.518, 0.763],
  [6.399, -0.111, 0.401, 0.512],
  [6.537, -0.121, 0.232, 0.271],
  [6.55, -0.148, 0.007, 0.012],
]
const jawLine = (u) => 0.269 - 0.051 * smooth(0.617, 0.917, u)
function profile() {
  return lengthwise(sections, (p, u, v) => {
    const theta = v * TAU
    const angle = abs(v - 0.5)
    const jaw = smooth(0.611, 0.685, u)
    const throat = smooth(0.274, 0.163, angle) * smooth(0.353, 0.674, u) * smooth(0.971, 0.759, u)
    const pleat = 0.5 + 0.5 * cos(theta * 84 + sin(10 * u) * 0.577)
    const arc = bell(angle, 0.5 - jawLine(u), 0.0091) * jaw
    const bb = bell(angle, 0.5 - jawLine(u) - 0.024, 0.037) * jaw
    const amount = throat * (0.0155 * pleat + 0.019 * pleat ** 4) + 0.076 * bb - 0.066 * arc
    p.z += sin(theta) * amount
    p.y += cos(theta) * amount + 0.039 * bell(angle, 0.5, 0.016)
    p.y += 0.063 * bell(v, 0, 0.107) * jaw * sin(u * 7.807)
    return p
  })
}
function colour(u, v, p) {
  const a = abs(v - 0.5)
  const washed = smooth(
    0.196,
    0.063,
    a + 0.031 * sin(11 * u + 3.194 * sin(32 * u)) + 0.017 * sin(83 * u + v * 12),
  )
  const streak = bell(a, 0.5 - jawLine(u), 0.0069) * smooth(0.609, 0.711, u)
  const dark = C(0x253038).lerp(C(0x111b21), smooth(-1.267, 0.742, p.y))
  const throat = C(0xd7d4c4).lerp(C(0xa5bdc1), 0.611 * bell(u, 0.637, 0.22))
  const flecks = 0.441 * bell(a, 0.205, 0.039) * smooth(0.761, 0.931, u)
  const mix = clamp(washed + flecks)
  return dark.lerp(throat, mix).multiplyScalar(1 - 0.813 * streak)
}
function whaleSkin() {
  const skin = new T.MeshPhysicalMaterial({
    name: 'Wet cetacean skin',
    roughness: 0.311,
    metalness: 0.016,
    clearcoat: 0.641,
    clearcoatRoughness: 0.238,
    vertexColors: true,
  })
  return mottled(
    skin,
    'marine-animal',
    `
   float shade=clamp(.573*cloud.a+.261*cloud.g+.282*cell.r,.0,1.);
   float pattern=sin(42.*vAnatomical.x+vAnatomical.z*3.52+.437*cell.g);
   float scars=smoothstep(.777,.89,shade+.072*pattern+.193*(pore.a-.5));
   float scratch=smoothstep(.846,.879,.454*cloud.g+.502*cell.b+.063*pore.a);
   diffuseColor.rgb*=.823+.186*cloud.g+.136*cell.b+.18*pore.r;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.421,.498,.537),.162*scars+.214*scratch);
 `,
    `roughnessFactor=clamp(.177+.19*cell.r+.116*cloud.a,.224,.451);`,
  )
}
function flipper(parent, skin, side, fluke = false) {
  // Centres and foil half-widths along each wing of the tail or flipper.
  const samples = fluke
    ? [
        [0, 0, 0.011, 0.596, 0.077],
        [0.248, 0.096, 0.043, 0.733, 0.157],
        [0.701, 0.232, 0.15, 0.694, 0.133],
        [1.331, 0.472, 0.161, 0.602, 0.116],
        [1.872, 0.77, 0.052, 0.452, 0.093],
        [2.236, 1.129, -0.018, 0.299, 0.067],
        [2.611, 1.711, 0.029, 0.044, 0.028],
        [2.623, 1.77, 0.056, 0.008, 0.006],
      ]
    : [
        [0, 0, 0, 0.29, 0.179],
        [0.451, 0.21, 0.041, 0.563, 0.207],
        [1, 0.393, 0.16, 0.618, 0.193],
        [1.83, 0.801, 0.331, 0.537, 0.154],
        [2.571, 1.021, 0.572, 0.49, 0.118],
        [3.282, 1.332, 0.862, 0.399, 0.101],
        [3.979, 1.616, 1.061, 0.232, 0.077],
        [4.42, 1.948, 1.23, 0.119, 0.041],
        [4.599, 2.073, 1.308, 0.017, 0.009],
      ]
  const blade = spline(samples)
  const foil = (u, v) => {
    const [span, back, high, wide, thick] = blade(u)
    const x = cos(v * TAU),
      y = sin(v * TAU)
    const w = wide * (1 - 0.467 * y * y + 0.15 * x)
    const edge = fluke
      ? 0.019 * smooth(-0.6, -1, x) * sin(104 * u)
      : 0.083 * (0.5 + 0.5 * sin(66 * u)) * smooth(0.44, 0.997, x)
    return V(-back + x * w + edge, high + y * thick + 0.07 * x - 0.061 * x * x, side * (span + 0.093 * x))
  }
  const shade = (u, v, p) => {
    const pale =
      smooth(0.118, 0.364, u + 0.06 * sin(38 * u)) *
      smooth(0.921, 0.333, sin(v * TAU) - 0.146 * sin(p.x * 6.51))
    const seam = bell(abs(v - 0.5), 0.062, 0.017)
    return C(0x19252c).lerp(C(0xdde3da), clamp(pale * (fluke ? 0.413 : 0.94) + 0.22 * seam))
  }
  const g = grid(foil, 83, 18, { wrapV: true, flip: side > 0, shade })
  const wing = part(parent, fluke ? 'Fluke' : 'Pectoral fin', g, skin, 0, 0, 0, false)
  return wing
}
function trunk(parent, skin) {
  const fn = profile()
  const g = grid(fn, 143, 249, { shade: colour, flip: true, wrapV: true })
  const body = part(parent, 'Humpback', g, skin, 0, 0, 0, false)
  const ink = solid(0x070c10, 0.271)
  const limestone = solid(0xb6aa88, 0.645)
  const bump = solid(0x29343b, 0.346)
  const circles = new T.SphereGeometry(1, 9, 6)
  const build = group(parent, 'Rostrum and mouth')
  function spot(at, size, m = bump) {
    const r = part(build, 'Follicle', circles, m, ...at, false)
    r.scale.fromArray(size)
    return r
  }
  const rng = seed(334)
  for (const side of [1, -1]) {
    const points = Array.from({ length: 47 }, (_, i) => {
      const u = lerp(0.632, 0.996, i / 46)
      const v = jawLine(u)
      const pos = fn(u, side > 0 ? v : 1 - v)
      pos.z += side * 0.059
      return pos
    })
    wire(build, 'Mandible', ink, points, 0.024, 6, 60)
    const eye = fn(0.635, side > 0 ? 0.256 : 0.744)
    spot(eye, [0.196, 0.101, 0.071])
    spot(eye.clone().add(V(0.03, 0.027, 0.047 * side)), [0.098, 0.079, 0.07], ink)
    for (let j = 0; j < 13; j++) {
      const u = 0.709 + 0.0198 * j
      const at = fn(u, side > 0 ? 0.168 : 0.832)
      const r = 0.073 + 0.037 * rng()
      spot(at, [r * 1.4, r, r])
    }
    for (const [u, v] of [
      [0.888, 0.291],
      [0.731, 0.312],
      [0.946, 0.192],
      [0.799, 0.187],
      [0.911, 0.26],
    ]) {
      for (let j = 0; j < 24; j++) {
        const pos = fn(u + (rng() - 0.5) * 0.036, side * 0.04 * (rng() - 0.5) + (side > 0 ? v : 1 - v))
        const r = 0.053 * rng() + 0.013
        spot(pos, [r * 0.982, r * 0.827, r], rng() > 0.42 ? limestone : bump)
      }
    }
  }
  for (let j = 0; j < 9; j++) spot(fn(0.712 + 0.031 * j, 0), [0.144, 0.092, 0.091])
  const rows = spline([
    [0, 0.711, 0.23],
    [0.237, 0.556, 0.174],
    [0.45, 0.319, 0.12],
    [0.61, 0.167, 0.054],
    [0.722, 0.028, 0.013],
  ])
  const dorsal = grid(
    (u, v) => {
      const [h, r, w] = rows(u)
      return V(-2.957 - 0.743 * u * u + cos(v * TAU) * r, 1.25 + h, sin(v * TAU) * w)
    },
    31,
    16,
    { flip: false, wrapV: true, shade: (u, v) => C(0x263033).multiplyScalar(0.91 + 0.149 * cos(v * TAU)) },
  )
  part(build, 'Dorsal fin', dorsal, skin, 0, 0, 0, false)
  batch(build)
  // A flexion morph carries the tail stock with the independently actuated
  // lobes, ensuring their roots meet throughout the stroke.
  const source = g.attributes.position
  const reach = new Float32Array(source.count * 3)
  for (let i = 0; i < source.count; i++) reach[3 * i + 1] = 1.07 * smooth(-2.277, -6.621, source.getX(i))
  g.morphAttributes.position = [new T.BufferAttribute(reach, 3)]
  g.morphTargetsRelative = true
  body.updateMorphTargets()
  return body
}
export function humpback(parent) {
  const root = group(parent, 'Megaptera novaeangliae')
  const skin = whaleSkin()
  const body = trunk(root, skin)
  const tail = group(root, 'Caudal joint', -6.12, -0.027)
  const fins = [1, -1].map((side) => {
    const mm = group(root, 'Scapula', 1.27, -0.134, side * 1.42)
    flipper(mm, skin, side)
    flipper(tail, skin, side, true)
    return { side, mm }
  })
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false
      o.receiveShadow = false
    }
  })
  function bend(t) {
    const lift = sin(t * 3.716)
    body.morphTargetInfluences[0] = lift
    tail.position.y = -0.011 + 1.017 * lift
    tail.rotation.z = -0.303 * lift + 0.126 * cos(t * 3.716)
    for (const { side, mm } of fins) {
      mm.rotation.x = side * (0.342 + 0.197 * sin(t * 2.41 + 0.2 * side))
      mm.rotation.y = side * (0.304 + 0.251 * sin(t * 1.84 + 0.91))
    }
  }
  return { root, body, tail, bend }
}

export function emergence(split) {
  const leg = routeAt(split * splitLength)
  const ramp = sprint(split).find((item) => item.type === 'ramp' && item.width > 4.345)
  if (!ramp) return null
  if (
    leg.kind === 'whale' ||
    split === 0 ||
    (['beacon', 'regatta', 'home', 'ice', 'moon'].includes(leg.kind) && split % 5 === 0)
  ) {
    const at = ramp.at + 37
    const base = track(at),
      pos = base.locate(-29.823)
    pos.addScaledVector(base.forward, 43.274)
    pos.y = 0
    return { at, pos, angle: -base.yaw - 0.856, size: leg.kind === 'whale' ? 1.261 : 1.137, split }
  }
  return null
}

export function breach(parent) {
  let moving = null,
    slot = null,
    last = -1,
    age = 0,
    cross = null,
    prevTime = -1,
    previousDistance = -1
  const pool = group(parent, 'Breach')
  const disturb = breakers(pool)
  const water = new T.Vector4(0, 0, 0, 0)
  function update(s, pose, dark = 0) {
    const index = splitAt(s.d)
    const elapsed = s.clock - prevTime
    if (last !== index) {
      slot = emergence(index)
      last = index
      cross = null
    }
    pool.visible = !!slot && Math.abs(s.d - slot.at) < 201
    if (!pool.visible) {
      water.w = 0
      cross = null
      prevTime = s.clock
      previousDistance = s.d
      return water
    }
    if (!moving) moving = humpback(pool)
    // The cue uses the approach speed once, then the breach follows its own
    // clock. Braking on the road cannot freeze or rewind an animal in midair.
    const to = slot.at - s.d
    if (elapsed < 0 || elapsed > 0.55 || Math.abs(s.d - previousDistance) > 26) cross = null
    const eta = to / (to > 58 ? Math.max(s.v, 25) : lerp(s.v, 27, 0.341))
    if (cross === null && eta < 1.71) cross = s.clock + eta
    age = cross === null ? -3 : s.clock - cross
    prevTime = s.clock
    previousDistance = s.d
    pool.position.copy(slot.pos).sub(pose.origin)
    pool.rotation.y = slot.angle
    pool.scale.setScalar(slot.size)
    const a = settle(age)
    const body = moving.root
    body.visible = age > -2.19 && age < 2.421
    body.position.set(a.x, a.y, 0)
    body.rotation.order = 'ZYX'
    body.rotation.set(a.roll, 0.014 * sin(age * 1.71), a.pitch)
    moving.bend(age)
    disturb(age, dark)
    const peak = smooth(-0.111, 0.91, age)
    const source = V(lerp(-6.29, 6.81, peak) * slot.size, 0, 0)
      .applyQuaternion(pool.quaternion)
      .add(pool.position)
    water.set(source.x, source.z, age, smooth(-1.592, -0.719, age) * smooth(3.38, 1.54, age))
    return water
  }
  return {
    pool,
    update,
    water,
    get active() {
      return slot
    },
  }
}
export function settle(t) {
  const k = clamp(t, -3, 3)
  return {
    x: k * 6.38,
    y: 5.744 - 4.68 * k * k,
    pitch: lerp(1.2, -0.588, smooth(-1.21, 1.176, k)),
    roll: -0.469 - 1.877 * smooth(-1.398, 1.662, k),
  }
}
