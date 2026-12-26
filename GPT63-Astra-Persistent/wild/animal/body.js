import {
  V,
  C,
  TAU,
  sin,
  cos,
  abs,
  smooth,
  bell,
  lerp,
  spline,
  group,
  shell,
  signed,
  seed,
} from '../lib/space.js'
import { blendNape, cervicalRig, headBase, restingTilt } from './cervical.js'
import { makeHead } from './head.js'
import { biological, nap, Vanes } from './plumage.js'

// Paired dorsal and ventral profiles along the feathered spine. The same
// continuous surface forms the rump, breast and the recurved neck.
const sections = spline([
  [-0.767, 0.907, -0.762, 0.895, 0.007],
  [-0.716, 0.963, -0.719, 0.866, 0.077],
  [-0.628, 1.061, -0.638, 0.815, 0.146],
  [-0.512, 1.148, -0.536, 0.783, 0.19],
  [-0.382, 1.201, -0.387, 0.754, 0.218],
  [-0.271, 1.233, -0.223, 0.748, 0.225],
  [-0.176, 1.247, -0.084, 0.776, 0.221],
  [-0.105, 1.252, 0.043, 0.816, 0.203],
  [-0.058, 1.257, 0.141, 0.89, 0.181],
  [-0.019, 1.275, 0.203, 1.004, 0.157],
  [0.0, 1.309, 0.224, 1.126, 0.127],
  [0.006, 1.344, 0.194, 1.226, 0.102],
  [-0.011, 1.394, 0.153, 1.334, 0.085],
  [-0.041, 1.453, 0.105, 1.423, 0.078],
  [-0.061, 1.514, 0.084, 1.514, 0.075],
  [-0.064, 1.575, 0.088, 1.59, 0.074],
  [-0.06, 1.634, 0.106, 1.636, 0.072],
  [-0.046, 1.681, 0.11, 1.681, 0.066],
  [0.013, 1.694, 0.079, 1.696, 0.043],
  [0.042, 1.707, 0.058, 1.706, 0.007],
])
export function featherSurface(u, v) {
  const [a, b, c, d, r] = sections(u)
  const t = v * TAU
  const q = 0.5 + 0.5 * cos(t)
  const chest = smooth(0.3, 0.52, u) * (1 - smooth(0.597, 0.72, u))
  const ruffle = 0.00034 * sin(38 * t + u * 16) + 0.00017 * sin(23 * t - u * 28)
  const ripple = (r + ruffle * (1.22 + chest * 0.46)) * sin(t)
  const x = lerp(c, a, q) + ruffle * chest * 0.37
  const y = lerp(d, b, q)
  return blendNape(V(x, y, ripple), (a + c) * 0.5)
}
function ivory(p, t, v) {
  const throat = bell(p.y, 1.524, 0.187)
  const henna = bell(p.y, 1.204, 0.109) * bell(p.x, 0.158, 0.105)
  const keel = bell(p.x, 0.026, 0.44) * bell(p.y, 0.832, 0.144)
  const c = C(0xfffcf3).lerp(C(0xf6bda7), 0.626 * throat)
  c.lerp(C(0xf0c688), 0.608 * henna)
  c.lerp(C(0xefd6c3), 0.53 * keel)
  c.lerp(C(0xf2bf9c), 0.37 * smooth(1.609, 1.682, p.y))
  const under = 0.773 + 0.226 * smooth(0.76, 1.034, p.y) - 0.091 * smooth(1.511, 1.671, p.y)
  const joint = bell(p.x, -0.198, 0.366) * bell(p.y, 1.023, 0.092) * smooth(0.117, 0.196, abs(p.z))
  const mottling = 0.019 * cos(v * TAU * 12.0 + t * 7) + 0.007 * sin(t * 88 + v * 23)
  return c.multiplyScalar(under * (1 - 0.283 * joint) + mottling)
}
function dorsalFeathers(parent, m) {
  const bed = new Vanes(),
    rng = seed(81)
  const sample = featherSurface
  for (const side of [-1, 1])
    for (let row = 0; row < 5; row++) {
      const n = 11 + row
      for (let j = 0; j < n; j++) {
        const where = 0.184 + (0.259 * (j + 0.37 * rng())) / n
        const az = (row - 0.27) * 0.032 + 0.009 * rng()
        const rise = 0.003 + rng() * 0.009
        const reach = 0.047 + 0.021 * rng()
        const width = 0.023 + 0.012 * rng()
        const c = C(0xfff9e9).multiplyScalar(0.91 + 0.13 * rng())
        bed.patch(6, 4, (u, w) => {
          const t = where - reach * u + w * 0.0027
          const v = (az + 0.028 * u + side * w * width) * side
          const p = sample(t, v)
          const n = V(-0.268, cos(v * TAU), sin(v * TAU)).normalize()
          p.addScaledVector(n, lerp(-0.004, rise, u) - w * w * 0.0045)
          return {
            p,
            normal: n.addScaledVector(V(0, 0, 1), w * 0.097).normalize(),
            color: c.clone().multiplyScalar(0.72 + 0.29 * u),
          }
        })
      }
    }
  bed.finish(parent, 'Mantle overlap', m.vane)
}
function makeTail(parent, m) {
  const blades = new Vanes()
  const rng = seed(712)
  for (let i = -11; i <= 11; i++) {
    const f = i / 11,
      a = abs(f)
    const tip = V(
      -0.933 + a * 0.086 + 0.019 * signed(rng),
      0.902 + 0.018 * sin(i * 2.6) + 0.025 * a,
      0.139 * f,
    )
    const root = V(-0.564, 0.957, 0.073 * f)
    const tone = C(0xe7dcc9).lerp(C(0xfffdf3), rng())
    blades.feather({
      root,
      tip,
      normal: V(-0.083, 0.96, f * 0.38),
      width: 0.055 + 0.026 * rng(),
      color: tone,
      arch: 0.017 + 0.024 * rng(),
      camber: 0.145,
      base: 0.62,
      n: 14,
      m: 4,
    })
  }
  for (let i = -8; i <= 8; i++) {
    const f = i / 8
    const root = V(-0.469, 0.932, 0.12 * f)
    const tip = V(-0.857 + 0.068 * f * f, 0.886 + 0.03 * f * f, 0.12 * f)
    blades.feather({
      root,
      tip,
      normal: V(-0.12, -0.92, f * 0.43),
      width: 0.074,
      color: C(0xb7a693).lerp(C(0xf2ebd4), rng()),
      arch: 0.037 + 0.015 * rng(),
      camber: 0.12,
    })
  }
  return blades.finish(parent, 'Rectrices', m.vane)
}
function breast(parent, m) {
  const group1 = group(parent, 'Pectoral and cervical plumage')
  shell(group1, 'Continuous breast and neck', featherSurface, m.breast, (u, v, p) => ivory(p, u, v), 225, 112)
  // Distribute the root density independently over the breast and neck.
  // The flight feathers obscure the mid-flank. Its guard hairs still leave
  // a fine line below the wing without another opaque layer.
  nap(group1, featherSurface, m, {
    name: 'Contour down',
    count: 16266,
    seed: 331,
    interval: [0.038, 0.581],
    length: 0.0344,
    width: 0.0042,
    lift: 0.0044,
    depth: 0.0013,
    guard: 2,
    color: ivory,
    accept: (p, t, v) =>
      0.388 + 0.6 * smooth(-0.26, 0.18, p.x) + 0.48 * smooth(0.692, 0.85, abs(cos(TAU * v))),
    direction: (p, n, t, v, du) => du.negate().add(V(0.09, -0.072, 0.13 * sin(12 * t + 4 * v))),
  })
  nap(group1, featherSurface, m, {
    name: 'Nape and throat velvet',
    count: 15035,
    seed: 721,
    interval: [0.508, 0.914],
    length: (p) => 0.0119 + 0.0116 * smooth(1.496, 1.145, p.y),
    width: 0.00237,
    guard: 3,
    lift: (p) => 0.00227 + 0.00093 * smooth(1.565, 1.146, p.y),
    accept: (p) => smooth(1.669, 1.626, p.y),
    depth: 0.00076,
    color: ivory,
    direction: (p, n, t, v, du) => du.negate().add(V(-0.289, -0.113, 0.11 * sin(61 * t + TAU * v))),
  })
  for (const side of [-1, 1]) {
    const v = side * 0.372
    nap(group1, featherSurface, m, {
      count: 1593,
      guard: 2,
      name: 'Belly contour',
      seed: 724 + side,
      interval: [0.213, 0.394],
      range: [v - 0.069, v + 0.069],
      accept: (p) => bell(p.x, -0.16, 0.121) * bell(p.y, 0.861, 0.078),
      color: ivory,
      length: 0.0563,
      width: 0.00651,
      depth: 0.0025,
      lift: 0.0115,
      direction: (p, n, t, v) => V(-0.682, -1, 0.154 * side * cos(t * 26 + v)),
    })
  }
  dorsalFeathers(group1, m)
  return cervicalRig(group1)
}
export function trunk(parent, m = biological()) {
  const torso = group(parent, 'Pelecanus onocrotalus')
  const lean = breast(torso, m)
  const crown = makeHead(torso, m)
  const tail = makeTail(torso, m)
  return {
    torso,
    crown,
    m,
    pose(
      t,
      phase,
      { look = 0.04, nod = 0, flight = 0, effort = 1, attitude = 0, tuck = 0, squint = 0 } = {},
    ) {
      const bob = 0.0053 * sin(phase * 2 - 0.43) * effort + 0.00187 * cos(1.73 * t)
      const shift =
        0.29 * sin(2.02 * t) +
        0.21 * sin(0.79 * t) +
        0.213 * effort * cos(2 * phase - 1.3) +
        0.195 * nod +
        flight * 0.36
      torso.position.set(0.0029 * sin(phase) * effort, bob, 0.0071 * effort * cos(phase - 0.48))
      torso.rotation.x = 0.0085 * effort * sin(phase + 0.43)
      tail.position.y = 0.009 * sin(2.59 * t + 0.29) + 0.0038 * sin(phase * 2)
      crown.hinge.position.copy(headBase).addScaledVector(V(0.035, -0.016, 0.004), shift)
      // The neck reaches into a sprint and extends above the leading edge
      // in flight. This moves the atlas and all weighted cervical bones.
      crown.hinge.position.x += 0.061 * tuck + 0.037 * flight
      crown.hinge.position.y += -0.048 * tuck + 0.019 * flight
      crown.hinge.position.z -= 0.035 * look
      const angle =
        restingTilt +
        0.081 * flight -
        0.035 * tuck +
        0.022 * sin(t * 0.586) +
        0.012 * effort * sin(2 * phase) -
        attitude * 0.65
      crown.pose(t, nod, look, angle, squint, 0.61 * tuck + 0.37 * flight)
      lean(crown.hinge)
    },
  }
}
