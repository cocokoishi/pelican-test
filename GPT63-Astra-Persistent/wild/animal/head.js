import {
  V,
  C,
  TAU,
  sin,
  cos,
  max,
  abs,
  bell,
  smooth,
  spline,
  group,
  seed,
  signed,
  lengthwise,
  shell,
  tangentFrame,
} from '../lib/space.js'
import { eye } from './eye.js'
import { nap, Vanes } from './plumage.js'

function skinField(p) {
  const { x, y, z } = p
  const crest =
    0.021 +
    0.0082 * bell(x, 0.029, 0.056) -
    0.0191 * smooth(0.021, 0.104, x) -
    0.0112 * smooth(-0.003, -0.034, x) +
    0.0013 * cos(175 * x)
  const rear =
    -0.029 + 0.13 * y + 0.024 * smooth(-0.01, -0.049, y) + 0.005 * sin(y * 79.5) + 0.0009 * cos(y * 313)
  const lower = -0.043 - 0.012 * bell(x, 0.032, 0.048) + 0.013 * smooth(0.013, -0.022, x)
  const side = abs(z) + 2.9 * max(0, x - 0.034)
  return (
    smooth(rear - 0.004, rear + 0.012, x) *
    smooth(crest + 0.004, crest - 0.006, y) *
    smooth(lower - 0.003, lower + 0.005, y) *
    smooth(0.026, 0.044, side)
  )
}
function capColor(p) {
  const blush = bell(p.y, -0.026, 0.066) * bell(p.x, -0.065, 0.068)
  const comb = bell(p.y, 0.034, 0.016) * smooth(-0.085, 0.036, p.x)
  const c = C(0xfff9ec).lerp(C(0xf2b59a), 0.631 * blush + 0.32 * comb)
  c.multiplyScalar(0.94 + 0.085 * smooth(-0.066, 0.033, p.y) - 0.094 * bell(p.y, -0.086, 0.033))
  return c
}
function tissues(p) {
  const { x, y } = p
  const skin = skinField(p)
  const c = capColor(p)
  if (skin < 0.003) return c
  const socket = bell(x, 0.004, 0.022) * bell(y, 0.002, 0.02)
  const color = C(0xf1dfb8).lerp(C(0xeeecbb), smooth(0.025, 0.107, x))
  color.lerp(C(0xe58b98), 0.337 * bell(x, -0.005, 0.047))
  color.lerp(C(0xa3bfd9), 0.945 * socket)
  const fold = bell(y, 0.019 - 0.228 * x + 0.0083 * sin(x * 48), 0.0027)
  color.multiplyScalar(0.973 - 0.258 * fold - 0.247 * socket - 0.137 * smooth(-0.013, -0.059, y))
  return c.lerp(color, skin)
}
export const crestRows = [
  [-0.165, -0.034, 0.002, 0.004],
  [-0.152, -0.022, 0.055, 0.052],
  [-0.123, -0.009, 0.079, 0.081],
  [-0.083, -0.005, 0.088, 0.091],
  [-0.041, 0.001, 0.084, 0.088],
  [0, 0.002, 0.076, 0.0796],
  [0.045, 0.008, 0.057, 0.067],
  [0.077, 0.005, 0.037, 0.054],
  [0.097, -0.004, 0.024, 0.042],
  [0.105, -0.017, 0.017, 0.034],
  [0.109, -0.027, 0.003, 0.013],
]
function skull(parent, m) {
  const surface = lengthwise(crestRows, (p) => {
    const side = Math.sign(p.z)
    const eye = bell(p.x, 0.005, 0.0163) * bell(p.y, 0.0035, 0.0142)
    p.z -= side * (0.0087 * eye + 0.00254 * skinField(p))
    p.z += side * 0.0065 * bell(p.x, -0.064, 0.05) * bell(p.y, -0.021, 0.039)
    if (p.y > 0) p.y += 0.0027 * sin(p.x * 65 + p.z * 27) * smooth(0.01, 0.068, p.y)
    return p
  })
  shell(parent, 'Skull and periorbital skin', surface, m.crown, (_, v, p) => tissues(p), 126, 108)
  nap(parent, surface, m, {
    name: 'Facial down',
    count: 15415,
    seed: 412,
    length: (p) => 0.00792 + 0.0141 * smooth(0.045, -0.131, p.x),
    width: 0.001724,
    lift: 0.00213,
    depth: 0.00062,
    guard: 4,
    color: capColor,
    interval: [0.036, 0.976],
    accept: (p) =>
      smooth(-0.094, -0.076, p.y) * (1 - smooth(0, 0.52, skinField(p))) * smooth(0.122, 0.077, p.x),
    direction: (p, n, t, v, du) => {
      const skim = -0.502 + 0.48 * smooth(-0.02, 0.06, p.y)
      const d = V(-1, skim, 0.12 * sin(v * TAU))
      if (p.x > 0.051 && p.y > 0.015) d.y = 0.64
      d.y -= 0.842 * smooth(-0.009, -0.035, p.y)
      return d.lerp(du.negate(), 0.36)
    },
  })
  // Long contour down drapes across the turning neck beneath the cheek.
  for (const side of [-1, 1]) {
    const mid = side * 0.25
    nap(parent, surface, m, {
      name: 'Cheek cover',
      count: 1745,
      guard: 3,
      seed: 271 + side,
      range: side === 1 ? [mid - 0.033, mid + 0.103] : [mid - 0.103, mid + 0.033],
      interval: [0.092, 0.456],
      width: 0.00153,
      lift: 0.0041,
      depth: 0.00051,
      length: (p, t) => 0.022 + 0.019 * bell(t, 0.34, 0.185),
      color: capColor,
      accept: (p) => smooth(-0.001, -0.034, p.y) * (1 - smooth(0, 0.14, skinField(p))),
      direction: (p, n, t, v) => V(-0.567 - 0.19 * sin(t * 28.1 + v), -1, 0.12 * side),
    })
  }
  const crest = group(parent, 'Occipital plumes')
  const g1 = new Vanes(),
    g2 = new Vanes()
  const rng = seed(87)
  // Tapered feather locks combed back in the slipstream. The outermost
  // filaments separate from the main vanes at their distal ends.
  for (let i = 0; i < 383; i++) {
    const u = 0.23 + 0.249 * rng(),
      v = signed(rng) * 0.206
    const { p, n } = tangentFrame(surface, u, v)
    const tip = p.clone().add(V(-0.096 - 0.079 * rng(), -0.061 - 0.106 * rng(), 0.009 * signed(rng)))
    const w = 0.0021 + 0.0041 * rng(),
      length = p.distanceTo(tip)
    const arch = (0.0112 + 0.0164 * rng()) * (1 + abs(v))
    const axis = V().subVectors(tip, p).normalize()
    const side = V().crossVectors(n, axis).normalize()
    const N = V().crossVectors(axis, side).normalize()
    const curv = signed(rng) * 0.016
    const tint = C(0xfffbee).lerp(C(0xf3cea4), 0.145 * rng())
    tint.multiplyScalar(0.957 + 0.183 * rng())
    const start = p.clone().addScaledVector(n, -0.005)
    const point = (t) =>
      start
        .clone()
        .lerp(tip, t)
        .addScaledVector(N, 4 * arch * t * (1 - t))
        .addScaledVector(side, curv * sin(3.5 * t))
    const normal = (t) =>
      N.clone()
        .addScaledVector(axis, ((8 * t - 4) * arch) / length)
        .normalize()
    if (i < 208) {
      g1.patch(14, 2, (t, z) => ({
        p: point(t).addScaledVector(side, w * z * 0.58 * (1 - t * t * 0.966)),
        normal: normal(t),
        color: tint.clone().multiplyScalar(0.85 + 0.202 * t),
      }))
    }
    const spread = signed(rng) * 0.009
    const width = 0.000083 + rng() * 0.000252
    g2.patch(10, 1, (t, z) => ({
      p: point(t).addScaledVector(side, spread * t * t + width * z * (1 - t * 0.96)),
      normal: normal(t),
      color: tint.clone().multiplyScalar(0.937 + 0.115 * t),
    }))
  }
  g1.finish(crest, 'Nape feathers', m.tufts, false)
  g2.finish(crest, 'Fine crest strands', m.quills, false)
  const eyes = [eye(parent, 1, m), eye(parent, -1, m)]
  return (t, squint = 0) => {
    for (const blink of eyes) blink(t, squint)
    crest.rotation.z = 0.021 * sin(8.12 * t) + 0.017 * cos(4.19 * t)
    crest.rotation.x = 0.014 * sin(5.29 * t)
  }
}

// Dorsal bill: a bony blade with the pale horn ridge, dark gape, slate
// sides and a small vascular nail that folds around the lower mandible.
const ridgeRows = [
  [0, -0.046, 0.0008, 0.054, 0, 1],
  [0.014, -0.0427, 0.007, 0.066, 0, 0.93],
  [0.046, -0.036, 0.0167, 0.069, 0, 0.92],
  [0.084, -0.031, 0.0235, 0.062, 0, 0.93],
  [0.112, -0.028, 0.027, 0.056, 0, 0.95],
  [0.167, -0.033, 0.024, 0.055, 0, 0.916],
  [0.24, -0.042, 0.022, 0.051, 0, 0.914],
  [0.338, -0.053, 0.021, 0.047, 0, 0.881],
  [0.426, -0.062, 0.019, 0.0387, 0, 0.873],
  [0.5, -0.071, 0.017, 0.03, 0, 0.872],
  [0.563, -0.08, 0.015, 0.0227, 0, 0.82],
  [0.592, -0.086, 0.0148, 0.0187, 0, 0.81],
  [0.611, -0.094, 0.0122, 0.0133, 0, 0.825],
  [0.618, -0.099, 0.0051, 0.0056, 0, 0.912],
  [0.619, -0.101, 0.0006, 0.001, 0, 1],
]
function upper(parent, m) {
  const ridge = lengthwise(ridgeRows, (p, u, v) => {
    const a = TAU * v
    const t = cos(a)
    // The centre of the blade is keeled. Lateral faces slope into
    // longitudinal grooves, with wear and mineral stains along the margins.
    p.y += 0.0025 * smooth(0.86, 1, t) * smooth(0.029, 0.116, p.x) * smooth(0.591, 0.33, p.x)
    p.y -= 0.0015 * bell(t, 0.68, 0.132) * smooth(0.042, 0.138, p.x)
    p.z *= 1 - 0.27 * smooth(0.04, 0.99, t)
    return p
  })
  shell(
    parent,
    'Upper mandible',
    ridge,
    m.beak,
    (u, v, p) => {
      const side = cos(TAU * v),
        x = p.x
      const haze = 0.026 * sin(x * 122 + v * 7) + 0.032 * cos(185 * x + 31 * v)
      const q = side + haze
      const half = C(0x59788e).lerp(C(0x88aab8), 0.29 + 0.235 * sin(24 * x))
      half.lerp(C(0xbcb7a6), smooth(0.28, 0.611, x))
      half.lerp(C(0x9a5c48), smooth(0.35, 0.64, q) * smooth(0.907, 0.79, q))
      half.lerp(C(0xeebc84), smooth(0.625, 0.88, q))
      half.lerp(C(0xbf462f), smooth(0.887, 0.979, q))
      half.lerp(C(0xf8cb8a), smooth(-0.32, -0.62, q))
      half.lerp(C(0x885443), smooth(-0.688, -0.9, q))
      return half.multiplyScalar(0.959 + 0.07 * sin(x * 26 + side * 13) + 0.05 * sin(x * 220 + q * 11))
    },
    152,
    96,
  )
  // The nail must continue below the gape instead of forming a point in
  // the same plane as the upper jaw.
  const nail = lengthwise([
    [0.554, -0.071, 0.003, 0.002],
    [0.57, -0.071, 0.006, 0.0065],
    [0.594, -0.076, 0.009, 0.009],
    [0.609, -0.083, 0.0108, 0.0114],
    [0.62, -0.095, 0.0105, 0.0112],
    [0.624, -0.104, 0.0137, 0.0091],
    [0.624, -0.114, 0.0097, 0.0073],
    [0.619, -0.124, 0.0056, 0.0047],
    [0.613, -0.13, 0.00042, 0.00043],
  ])
  shell(
    parent,
    'Curved bill nail',
    nail,
    m.beak,
    (t) =>
      C(0xd04325)
        .lerp(C(0x8d2b1b), 0.83 * smooth(0.39, 1, t))
        .lerp(C(0xf59d55), smooth(0.22, 0, t)),
    58,
    42,
  )
}
const pouchRows = [
  [-0.112, -0.082, 0.011, 0.025],
  [-0.089, -0.098, 0.039, 0.052],
  [-0.042, -0.111, 0.059, 0.067],
  [0.008, -0.111, 0.067, 0.077],
  [0.065, -0.114, 0.067, 0.074],
  [0.123, -0.118, 0.061, 0.069],
  [0.202, -0.118, 0.052, 0.064],
  [0.302, -0.116, 0.042, 0.055],
  [0.411, -0.117, 0.033, 0.044],
  [0.502, -0.114, 0.022, 0.033],
  [0.565, -0.11, 0.0136, 0.024],
  [0.599, -0.105, 0.007, 0.012],
  [0.615, -0.104, 0.001, 0.005],
]
function lower(parent, m) {
  const joint = group(parent, 'Mandibular hinge', 0, -0.047)
  const jaw = group(joint, 'Lower bill', 0, 0.047)
  const pouch = group(jaw, 'Gular sac')
  // Furrows running along the thin throat membrane tighten near the tip.
  const wet = lengthwise(pouchRows, (p, t, v) => {
    const z = TAU * v
    const u = z + 0.085 * sin(t * 11 + z) + 0.034 * sin(t * 15 - 3 * z)
    const q =
      (0.00113 * sin(19 * u + 0.52 * cos(z * 6)) +
        0.00046 * cos(45 * u + 11 * t + 1.5 * cos(z * 10 + t * 5)) +
        0.00025 * cos(98 * u)) *
      (0.34 + 0.45 * smooth(0.06, 0.51, t)) *
      smooth(0.959, 0.757, t) *
      smooth(0.77, -0.12, cos(z))
    const wrinkle =
      smooth(0.001, 0.102, t) *
      smooth(0.429, 0.202, t) *
      smooth(0.6, -0.014, cos(z)) *
      (0.00082 * sin(126 * t + 6 * cos(3 * u) + 1.03 * sin(11 * u)) + 0.00043 * sin(252 * t + 42 * u))
    p.y += wrinkle * cos(z)
    p.z += wrinkle * sin(z)
    p.y += q * cos(z) + 0.00365 * bell(cos(z), -0.99, 0.015)
    p.z += q * sin(z)
    return p
  })
  shell(
    pouch,
    'Pleated throat membrane',
    wet,
    m.throat,
    (t, v, p) => {
      const k = cos(TAU * v),
        x = p.x
      const c = C(0xe4b543).lerp(C(0xfad665), smooth(0.035, 0.22, x))
      c.lerp(C(0xcd7433), 0.484 * smooth(0.438, 0.616, x))
      c.lerp(C(0xa74a21), 0.42 * smooth(0.002, -0.097, x))
      c.multiplyScalar((0.939 + 0.014 * sin(v * 122 + x * 6)) * (1 - 0.235 * smooth(0.12, 0.861, k)))
      return c
    },
    130,
    166,
  )
  const lining = lengthwise(
    ridgeRows.map(([x, y, r, w]) => [x, y - r - 0.0011, 0.0047 * smooth(0.625, 0.53, x) + 0.001, w * 0.898]),
  )
  shell(
    jaw,
    'Gape lining',
    lining,
    m.beak,
    (u, v) => C(0x89563a).multiplyScalar(0.62 + 0.13 * cos(v * TAU)),
    96,
    24,
  )
  const rails = spline([
    [-0.003, -0.052, 0.064, 0.001, 0.008],
    [0.014, -0.055, 0.067, 0.0091, 0.014],
    [0.053, -0.062, 0.07, 0.0113, 0.014],
    [0.113, -0.067, 0.065, 0.011, 0.014],
    [0.207, -0.076, 0.058, 0.011, 0.014],
    [0.311, -0.085, 0.051, 0.009, 0.012],
    [0.42, -0.092, 0.041, 0.008, 0.01],
    [0.515, -0.099, 0.0301, 0.006, 0.008],
    [0.568, -0.102, 0.0207, 0.0053, 0.006],
    [0.607, -0.105, 0.007, 0.003, 0.007],
    [0.612, -0.104, 0, 0.0009, 0.003],
  ])
  for (const s of [-1, 1]) {
    const rail = (u, v) => {
      const [x, y, z, h, w] = rails(u)
      return V(x, y + 0.0031 + h * cos(v * TAU), z * s + w * sin(v * TAU))
    }
    shell(
      jaw,
      'Horn margin',
      rail,
      m.beak,
      (t, v, p) => {
        const q = cos(TAU * v)
        const c = C(0x8495a7).lerp(C(0xdbba83), smooth(0.16, 0.57, p.x))
        c.lerp(C(0xf8d596), smooth(0.09, -0.32, q))
        c.lerp(C(0xab6d4c), smooth(0.31, 0.78, q))
        return c
      },
      101,
      26,
    )
  }
  return (t, nod, wind) => {
    const flutter = wind * (0.732 * sin(11.97 * t) + 0.268 * sin(19.71 * t + 1.912))
    joint.rotation.z = -0.0004 - 0.0021 * (1 + cos(2.04 * t)) - 0.056 * nod - 0.00369 * flutter
    pouch.scale.y = 1 + 0.012 * sin(2.2 * t) + 0.033 * nod + 0.0142 * flutter - 0.041 * wind
  }
}

export const skullJoint = [-0.092, -0.078, 0]
export function makeHead(parent, materials) {
  const hinge = group(parent, 'Atlas joint')
  const head = group(hinge, 'Head', -skullJoint[0], -skullJoint[1])
  const blink = skull(head, materials)
  upper(head, materials)
  const jaw = lower(head, materials)
  function pose(t, nod = 0, look = 0, slope = -0.176, squint = 0, wind = 0) {
    hinge.rotation.order = 'YXZ'
    hinge.rotation.set(0.015 * sin(2.852 * t), look, slope + 0.018 * cos(t * 1.46) + nod * 0.083, 'YXZ')
    blink(t, squint)
    jaw(t, nod, wind)
  }
  return { hinge, head, pose }
}
