import {
  T,
  V,
  C,
  TAU,
  PI,
  sin,
  cos,
  max,
  sqrt,
  lerp,
  smooth,
  bell,
  group,
  part,
  setAxes,
  axisZ,
  grid,
  shell,
  upright,
  lengthwise,
  metal,
  wire,
  torus,
} from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { badge, illustrated, type } from '../lib/lettering.js'
import { spindle, pedalPitch } from '../cycle/fit.js'
import { nap } from './plumage.js'

// One system of dimensions drives both the visible leg and its IK. The
// heel sits behind the spindle, the bird's four digits drape over its front.
export const tarsus = 0.268,
  tibia = 0.306,
  femur = 0.192
export const deck = 0.0116
export const heel = V(-0.063, 0.042, 0)
export function legFrame(angle, s, torso) {
  const cycle = s * sin(angle)
  const pedal = spindle(angle, s)
  const pitch = pedalPitch(angle, s)
  const foot = heel.clone().applyAxisAngle(axisZ, pitch).add(pedal)
  const hip = V(-0.236, 0.935, s * 0.139)
  const twist = -0.824 + 0.145 * cycle - 0.022 * s * cos(angle)
  const knee = V(cos(twist), sin(twist), s * 0.087)
    .setLength(femur)
    .add(hip)
  if (torso) {
    knee.applyQuaternion(torso.quaternion).add(torso.position)
    hip.applyQuaternion(torso.quaternion).add(torso.position)
  }
  const d = V().subVectors(foot, knee)
  const length = d.length()
  const rear = V(d.y, -d.x, 0).normalize()
  // Choose the posterior intersection of the two spheres in the sagittal
  // plane. The true leg lengths remain unchanged throughout the pedal turn.
  const a = (length * length + tibia * tibia - tarsus * tarsus) / (2 * length)
  const h = sqrt(max(0, tibia * tibia - a * a))
  const hock = knee
    .clone()
    .addScaledVector(d, a / length)
    .addScaledVector(rear, h)
  return { pedal, pitch, foot, hock, knee, hip }
}
function place(bone, a, b) {
  const y = V().subVectors(b, a).normalize()
  const x = V().crossVectors(y, axisZ).normalize()
  const z = V().crossVectors(x, y)
  setAxes(bone, x, y, z)
  bone.position.copy(a)
}

function band(parent, s) {
  // Rolled edges, a small break at the back and a permanent metal ID.
  const ring = group(parent, 'Field band', -0.0021, 0.121, 0)
  const map = illustrated('Field ring', 2048, 256, (ctx, w, h) => {
    ctx.fillStyle = '#aba599'
    ctx.fillRect(0, 0, w, h)
    for (const x of [w * 0.25, w * 0.75]) {
      type(ctx, 'PB  072', x, h * 0.49, 162, '#262924', 'monospace', 700, 11, w * 0.38)
      badge(ctx, x - w * 0.233, h * 0.5, 93, '#3e3f39')
    }
    for (const y of [14, h - 14]) {
      ctx.fillStyle = '#6b6861'
      ctx.fillRect(0, y, w, 3)
    }
  })
  const stock = metal(0xffffff, 0.348, 0.877, { map, side: T.DoubleSide })
  const lip = metal(0xd8c6a0, 0.295)
  const radius = 0.0227
  const shell = new T.CylinderGeometry(radius, radius, 0.0176, 72, 1, true, 0.27, TAU - 0.073)
  part(ring, 'Inscribed metal', shell, stock)
  for (const k of [-1, 1]) {
    torus(ring, 'Folded hem', lip, 0, k * 0.0087, 0, radius, 0.00053, 72, 8).rotation.x = PI / 2
  }
  ring.rotation.z = 0.014
  ring.rotation.y = s * 0.094
  batch(ring)
}
function scutes(p, v) {
  const az = v * TAU
  const run = p.y * 153 + 2.9 * p.z + 0.142 * cos(2 * az) + 0.083 * sin(p.y * 193 + az)
  const cuts = bell(run - Math.floor(run), 0.494, 0.098)
  const patches = bell(cos(az), 1, 0.654) * smooth(0.023, 0.054, p.y) * smooth(0.246, 0.209, p.y)
  const band =
    bell(p.y, 0.235, 0.029) * (0.22 + 0.78 * smooth(-0.4, 0.69, cos(az))) + 0.21 * bell(p.y, 0.015, 0.014)
  const tuck = cos(p.y * 536 + 2.16 * cos(az) + 0.41 * sin(p.y * 63 + az * 4))
  return [patches * cuts, band * tuck]
}
function footBone(parent, m, side) {
  const bone = group(parent, 'Tarsometatarsus')
  const profile = upright(
    [
      [-0.018, 0.006, 0.003, 0.009],
      [-0.012, 0.003, 0.018, 0.017],
      [0.002, 0, 0.023, 0.022],
      [0.018, -0.003, 0.021, 0.019],
      [0.041, -0.0035, 0.018, 0.017],
      [0.099, -0.0028, 0.0174, 0.017],
      [0.153, -0.0014, 0.017, 0.0174],
      [0.198, 0.001, 0.018, 0.0188],
      [0.228, 0.002, 0.021, 0.0223],
      [0.242, 0.002, 0.024, 0.024],
      [0.259, 0.001, 0.0272, 0.0268],
      [0.27, 0, 0.028, 0.027],
      [0.285, -0.002, 0.022, 0.02],
      [0.293, -0.003, 0.003, 0.008],
    ],
    (p, u, v) => {
      const [groove, fold] = scutes(p, v)
      const az = TAU * v
      const tendon = (0.0013 * cos(3 * az) + 0.0011 * sin(5 * az + 0.9)) * smooth(0.013, 0.079, p.y)
      const skin = -0.00054 * groove + 0.00117 * fold + tendon
      p.x += skin * cos(az)
      p.z += skin * sin(az)
      return p
    },
  )
  shell(
    bone,
    'Ankle tendons and scutes',
    profile,
    m.legs,
    (u, v, p) => {
      const [groove, fold] = scutes(p, v)
      const front = cos(v * TAU)
      const warmth = smooth(0.013, 0.095, p.y) * smooth(0.232, 0.198, p.y)
      const c = C(0xd4916f).lerp(C(0xc78462), warmth)
      c.lerp(C(0x885c4d), 0.38 * smooth(-0.47, -1, front))
      c.lerp(C(0xe79a5e), 0.486 * smooth(0.082, 0.006, p.y))
      c.lerp(C(0xaf725c), 0.37 * bell(p.y, 0.242, 0.032))
      return c.multiplyScalar(0.966 + 0.067 * front - 0.18 * groove + 0.158 * fold)
    },
    206,
    44,
    false,
  )
  if (side > 0) band(bone, side)
  return bone
}

function feathers(bone, m, profile, count, name, s) {
  const white = (p) =>
    C(0xfef4e6)
      .lerp(C(0xc5a791), 0.693 * smooth(0.189, 0.079, p.y))
      .multiplyScalar(0.932 - 0.18 * smooth(0.032, -0.042, p.x))
  shell(bone, name, profile, m.breast, (u, v, p) => white(p), 51, 39, false)
  nap(bone, profile, m, {
    name: name + ' · down',
    count,
    reverse: true,
    interval: [0.045, 0.91],
    seed: 313 + count + s,
    length: 0.032,
    width: 0.00492,
    lift: 0.00437,
    guard: 2,
    depth: 0.0019,
    color: white,
    direction: (p, n, t, v, du) => du.negate().add(V(-0.35, -0.131, 0.205 * sin(TAU * v + t))),
  })
}
function calf(parent, m, s) {
  const bone = group(parent, 'Tibiotarsus')
  const skin = upright(
    [
      [-0.0205, -0.006, 0.001, 0.004],
      [-0.014, -0.006, 0.021, 0.021],
      [0.001, 0.001, 0.031, 0.029],
      [0.013, 0.004, 0.027, 0.026],
      [0.032, 0.006, 0.025, 0.024],
      [0.064, 0.008, 0.027, 0.024],
      [0.094, 0.01, 0.032, 0.033],
      [0.165, 0.014, 0.038, 0.036],
    ],
    (p, u, v) => {
      const fold =
        bell(p.y, 0.028, 0.027) *
        (0.214 + 0.782 * smooth(-0.47, 0.735, cos(v * TAU))) *
        (0.00109 * cos(426 * p.y + 1.36 * cos(TAU * v) - 0.52 * sin(3 * TAU * v)) +
          0.00049 * sin(p.y * 769 - TAU * 2 * v))
      p.x += fold * cos(v * TAU)
      p.z += fold * sin(v * TAU)
      return p
    },
  )
  shell(
    bone,
    'Hock folds',
    skin,
    m.legs,
    (u, v, p) => {
      const fold =
        bell(p.y, 0.028, 0.027) *
        (0.031 + 0.109 * smooth(-0.45, 0.683, cos(v * TAU))) *
        cos(426 * p.y + 1.36 * cos(TAU * v) - 0.52 * sin(3 * TAU * v))
      return C(0xd89473)
        .lerp(C(0x795042), 0.61 * smooth(0.011, 0.104, p.y))
        .multiplyScalar(0.88 + fold)
    },
    93,
    35,
    false,
  )
  const profile = upright([
    [0.054, 0.009, 0.012, 0.018],
    [0.076, 0.009, 0.034, 0.035],
    [0.101, 0.009, 0.044, 0.042],
    [0.137, 0.013, 0.052, 0.052],
    [0.178, 0.017, 0.061, 0.054],
    [0.219, 0.016, 0.071, 0.059],
    [0.262, 0.012, 0.08, 0.061],
    [0.297, 0.003, 0.078, 0.059],
    [0.329, -0.002, 0.063, 0.049],
    [0.356, -0.014, 0.032, 0.031],
    [0.366, -0.019, 0.006, 0.014],
  ])
  feathers(bone, m, profile, 1660, 'Tibial cover', s)
  return bone
}
function thigh(parent, m, s) {
  const bone = group(parent, 'Femur')
  const skin = upright([
    [-0.055, -0.002, 0.008, 0.01],
    [-0.028, -0.002, 0.053, 0.04],
    [0.004, 0, 0.074, 0.058],
    [0.055, 0.002, 0.082, 0.069],
    [0.131, 0.005, 0.099, 0.071],
    [0.184, 0.003, 0.083, 0.066],
    [0.207, 0, 0.025, 0.02],
  ])
  feathers(bone, m, skin, 790, 'Feathered thigh', s)
  return bone
}

// Offsets in the plane of the pedal. The small medial hallux is webbed
// to the other toes. It never crosses the inner edge into the crank.
const digits = [
  [-0.008, -0.0442, 0.003, 0.0083, 0.59],
  [0.087, -0.039, 0.018, 0.009, 0.83],
  [0.124, 0.0101, 0.009, 0.0098, 1.0],
  [0.103, 0.068, 0.015, 0.0093, 0.89],
]
function digit(t, i, s) {
  const [x, z, bend, r, factor] = digits[i]
  const spread = sin(t * PI)
  const root = V(-0.058 + 0.004 * i, 0.029, s * (i - 1.5) * 0.0066)
  const tip = V(x, 0.0206, s * z)
  const p = root.clone().lerp(tip, t)
  p.x += bend * spread * 0.14
  p.z += s * spread * (i === 0 ? -0.007 : i === 1 ? -0.004 : i === 2 ? 0.002 : 0.006)
  p.y += 0.0026 * cos(t * PI * 2.8 + 0.46 + 0.116 * i) * spread + 0.0031 * bell(t, 0.8, 0.123)
  if (i > 0) p.y -= 0.0043 * smooth(0.048, 0.095, p.x)
  const width = r * (1.17 - 0.524 * t + 0.106 * cos(t * 17.41 + 0.73 + i * 0.41))
  const height = width * (1.25 - 0.24 * smooth(0.16, 0.51, t))
  return { p, width, height, factor }
}
function makeDigit(root, m, i, s) {
  const section = (u, v) => {
    const { p, width, height } = digit(u, i, s)
    const a = TAU * v
    const wrinkle =
      (0.00031 + 0.000128 * cos(23 * u)) *
      sin(u * (119 + i * 11) + 0.87 * sin(3 * a) + 0.65 * cos(11 * u + 5 * a)) *
      smooth(-0.04, 0.61, cos(a))
    const tip = smooth(0.944, 1, u)
    const end = 1 - 0.979 * tip
    const z = (width + wrinkle) * sin(a) * end
    p.y += cos(a) * (height + wrinkle) * end - 0.00071 * tip
    p.x += 0.00142 * tip
    p.z += z
    if (i === 0) p.x += s * z * 0.552
    if (p.y < deck && p.x < 0.059) p.y = deck
    return p
  }
  shell(
    root,
    'Digit ' + (i + 1),
    section,
    m.legs,
    (u, v) => {
      const c = C(0xdf9965).lerp(C(0xb17054), 0.753 * smooth(0.57, 1, u))
      c.lerp(C(0xe0b178), smooth(-0.229, -0.89, cos(TAU * v)))
      return c.multiplyScalar(
        0.88 +
          0.111 * cos(v * TAU) +
          0.053 * sin(u * (119 + i * 11) + 0.87 * sin(3 * TAU * v) + 0.65 * cos(11 * u + 5 * TAU * v)),
      )
    },
    96,
    24,
  )
  const { p, width, factor } = digit(1, i, s)
  const claw = (u, v) => {
    const a = TAU * v
    const girth = (0.011 + 0.89 * (1 - u) ** 0.827) * width
    const tip = p.clone()
    const l = 0.0184 * factor * u - 0.0074
    tip.x += l
    tip.z += (i === 0 ? -0.77 : (i - 2) * 0.231) * s * l + girth * sin(a)
    tip.y += 0.00041 + 0.0134 * u - 0.0226 * u * u + 0.734 * girth * cos(a)
    if (i === 0) tip.y = max(deck, tip.y)
    return tip
  }
  shell(
    root,
    'Nail ' + (i + 1),
    claw,
    m.beak,
    (u, v) => {
      return C(0x8c6758)
        .lerp(C(0x463b37), 0.76 * smooth(0.055, 0.59, u))
        .lerp(C(0xd7c299), 0.529 * smooth(0.734, 1, u))
        .multiplyScalar(0.833 + 0.214 * cos(v * TAU))
    },
    20,
    14,
  )
}
function membrane(root, m, i, s) {
  const between = (t, v) => {
    const d = sin(v * PI)
    const reach = 0.957 - d * (i === 0 ? 0.291 : 0.113)
    const u = 0.06 + (reach - 0.06) * t
    const l = digit(u, i, s),
      r = digit(u, i + 1, s)
    const p = l.p.clone().lerp(r.p, v)
    p.y += d * (0.00168 * sin(12 * v + u * 5) + 0.00047 * cos(37 * v + t) + 0.00089 * sin(t * 12) - 0.0039)
    p.y += lerp(l.height, r.height, v) * 0.213
    p.y = max(deck + 0.00029, p.y)
    return p
  }
  const shade = (t, v) => {
    const rim = smooth(0.874, 0.994, t),
      fold = sin(v * PI)
    return C(0xdc9356)
      .lerp(C(0xefab68), 0.811 * fold)
      .lerp(C(0xa25846), rim * 0.411)
      .multiplyScalar(0.784 + 0.165 * fold + 0.047 * sin(v * 17 + t * 6))
  }
  const g = grid(between, 46, 19, { shade, flip: s > 0 })
  part(root, 'Interdigital web ' + (i + 1), g, m.webs)
  const edge = Array.from({ length: 13 }, (_, j) => between(0.994, j / 12))
  wire(root, 'Membrane edge', m.fringe, edge, 0.00168, 8, 44)
}
export function makeFoot(parent, m, s) {
  const foot = group(parent, 'Webbed foot')
  const pad = lengthwise(
    [
      [-0.097, 0.027, 0.0024, 0.004],
      [-0.087, 0.03, 0.015, 0.017],
      [-0.071, 0.033, 0.022, 0.022],
      [-0.051, 0.031, 0.021, 0.028],
      [-0.023, 0.025, 0.014, 0.032],
      [0.004, 0.021, 0.011, 0.026],
      [0.016, 0.022, 0.006, 0.014],
      [0.023, 0.02, 0.001, 0.004],
    ],
    (p) => {
      p.y = max(deck, p.y)
      return p
    },
  )
  shell(
    foot,
    'Plantar pad',
    pad,
    m.legs,
    (u, v) => C(0xe39869).lerp(C(0xb6774f), smooth(-0.139, -0.842, cos(v * TAU))),
    48,
    36,
  )
  for (let i = 0; i < 4; i++) makeDigit(foot, m, i, s)
  for (let i = 0; i < 3; i++) membrane(foot, m, i, s)
  batch(foot)
  return foot
}
export function legs(parent, m) {
  const skin = { ...m, fringe: new T.MeshStandardMaterial({ color: 0xc8895d, roughness: 0.57 }) }
  const groupL = group(parent, 'Pedalling')
  const pair = [-1, 1].map((s) => {
    const hip = thigh(groupL, m, s)
    const thighbone = calf(groupL, m, s)
    const bone = footBone(groupL, m, s)
    const foot = makeFoot(groupL, skin, s)
    return { s, hip, thighbone, bone, foot }
  })
  function step(phase, torso) {
    for (const b of pair) {
      const frame = legFrame(phase, b.s, torso)
      place(b.hip, frame.knee, frame.hip)
      place(b.thighbone, frame.hock, frame.knee)
      place(b.bone, frame.foot, frame.hock)
      b.foot.position.copy(frame.pedal)
      b.foot.rotation.z = frame.pitch
    }
  }
  return { pair, step }
}
