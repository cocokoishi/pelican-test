import {
  T,
  V,
  C,
  PI,
  TAU,
  cos,
  sin,
  abs,
  bell,
  lerp,
  smooth,
  group,
  grid,
  part,
  wire,
  torus,
} from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { axle, radius } from './fit.js'
import { lockNut } from './wheels.js'
import { aligned, box, collar, ferrule, machineScrew, rivet, spindleCap, tube } from './machine.js'
import { oxidized } from './finish.js'

const guardRadius = 0.3656,
  width = 0.0301
function strip(root, m, rear) {
  const start = rear ? -0.072 : 0.889
  const finish = rear ? 3.431 : 3.634
  const panel = (u, v) => {
    const a = lerp(start, finish, u)
    const q = v * 2 - 1
    const bead = 0.00109 * bell(abs(q), 0.539, 0.081) + 0.00057 * bell(q, 0, 0.078)
    const z = width * q
    const roll = 0.0119 * (1 - Math.sqrt(1 - q * q * 0.954))
    const lip = 0.00144 * bell(abs(q), 0.982, 0.051)
    const r = guardRadius - roll + bead + lip
    return V(r * cos(a), r * sin(a), z)
  }
  const g = grid(panel, 163, 38, {
    shade: (u, v) => {
      const q = 2 * v - 1
      return C(0xd7d5ca)
        .lerp(C(0xa0998b), smooth(0.53, 0.996, abs(q)))
        .multiplyScalar(0.96 + 0.052 * sin(u * 31))
    },
  })
  const material = oxidized(
    new T.MeshStandardMaterial({
      name: 'Brushed aluminium',
      vertexColors: true,
      metalness: 0.929,
      roughness: 0.251,
      side: T.DoubleSide,
    }),
    0.137,
  )
  part(root, 'Rolled fender', g, material)
  for (const v of [0, 1]) {
    const lip = Array.from({ length: 39 }, (_, i) => panel(i / 38, v))
    wire(root, 'Rolled hem', m.nickel, lip, 0.00168, 8, 137)
    const pair = Array.from({ length: 45 }, (_, i) => panel(i / 44, 0.19 + 0.62 * v))
    wire(root, 'Enamel stripe', m.enamel, pair, 0.00078, 7, 144)
  }
  for (const edge of [0, 1]) {
    wire(
      root,
      'End pressing',
      m.nickel,
      Array.from({ length: 24 }, (_, j) => panel(edge, j / 23)),
      0.00119,
      8,
      32,
    )
  }
  const anchor = panel(1, 0.5)
  function skirt(u, v) {
    const t = finish + 0.248 * u
    const z = (2 * v - 1) * (0.0291 + u * 0.00824)
    const r = guardRadius - 0.00321 - 0.00526 * (2 * v - 1) ** 2 + 0.0257 * u * u
    return V(r * cos(t), r * sin(t), z)
  }
  const g0 = grid(skirt, 17, 13)
  part(root, 'Leather splash flap', g0, m.harness)
  wire(
    root,
    'Splash flap edge',
    m.cork,
    Array.from({ length: 22 }, (_, i) => skirt(1, i / 21)),
    0.00128,
    8,
    36,
  )
  for (const v of [0.23, 0.77]) rivet(root, m.brass, skirt(0.053, v), anchor, 0.00372)
  for (const s of [1, -1]) {
    const end = lockNut(rear) + 0.00671
    for (const theta of rear ? [2.538, 3.273] : [2.734, 3.374]) {
      const p0 = V(rear ? 0.0241 : 0.019, 0.0017, s * end)
      const tip = V(0.3581 * cos(theta), 0.3581 * sin(theta), s * (width + 0.0014))
      const mid = p0.clone().lerp(tip, 0.713)
      mid.z += s * 0.0068
      wire(root, 'Fender stay', m.aged, [p0, mid, tip], 0.00215, 9, 14)
      machineScrew(root, m, tip, [0, 0, s], 0.00392, 'slot', m.nickel)
    }
    machineScrew(root, m, [rear ? 0.0241 : 0.019, 0.0017, s * end], [0, 0, s], 0.00443, 'allen')
  }
}

export function guards(parent, m, rear) {
  const root = group(parent, rear ? 'Rear mudguard' : 'Front mudguard', rear ? -axle : axle, radius)
  strip(root, m, rear)
  batch(root)
  return root
}

// Centre-pull brake geometry is expressed in coordinates tangent to the
// braking surface. Both pads follow the squeeze of the corresponding lever.
export function brake(parent, m, rear) {
  const yaw = (rear ? 0.679 : 2.011) - PI / 2
  const origin = V(rear ? -axle : axle, radius)
  const basis = group(parent, rear ? 'Rear cantilever' : 'Front cantilever', ...origin)
  basis.rotation.z = yaw
  const anchorX = rear ? -0.027 : 0.028
  const fixtures = group(basis, 'Anchor blocks')
  const arms = []
  const width = rear ? 0.053 : 0.041
  for (const side of [-1, 1]) {
    const from = V(0, 0.2909, width * side)
    const to = V(anchorX, 0.2909, width * side)
    tube(fixtures, 'Pivot boss', m.aged, from, to, 0.00751)
    const arm = group(basis, 'Cantilever arm', ...to)
    const s = side
    machineScrew(fixtures, m, [anchorX * 1.331, 0.2909, s * width], [rear ? -1 : 1, 0, 0], 0.00692, 'allen')
    const points = [
      [0, -0.004, 0],
      [0, 0.009, s * (0.031 - width)],
      [0, 0.021, s * (0.035 - width)],
      [-0.003, 0.031, s * (0.053 - width)],
      [-0.009, 0.038, s * (0.072 - width)],
    ]
    wire(arm, 'Forged arm', m.nickel, points, 0.00583, 12, 26)
    tube(
      arm,
      'Brake shoe post',
      m.alloy,
      [0, 0.0113, s * (0.019 - width)],
      [0, 0.0113, s * (0.046 - width)],
      0.00344,
    )
    const shoeZ = (0.0171 - width) * s
    box(arm, 'Pad backing', m.aged, 0, 0.0114, shoeZ + s * 0.0036, 0.049, 0.00942, 0.00284, 0.00109, 1)
    for (const dir of [-1, 0, 1]) {
      box(
        arm,
        'Replaceable block',
        m.rubber,
        dir * 0.0157,
        0.0111,
        shoeZ,
        0.0148,
        0.00951,
        0.00562,
        0.00142,
        1,
      )
    }
    machineScrew(arm, m, [0, 0.0112, s * (0.038 - width)], [0, 0, s], 0.00557, 'nut')
    const end = V(...points[4])
    rivet(arm, m.brass, end, [0, 1, 0], 0.00514)
    const arc = Array.from({ length: 28 }, (_, i) => {
      const t = (i / 27) * TAU * 2.44
      return [anchorX * 0.467 + (0.0041 * i) / 27, from.y + 0.01273 * cos(t), s * width + 0.01273 * sin(t)]
    })
    wire(fixtures, 'Return spring', m.aged, arc, 0.000913, 6, 51)
    wire(
      fixtures,
      'Straddle cable',
      m.spokes,
      [to.clone().add(end), [anchorX - 0.006, 0.39, s * 0.014], [anchorX, 0.398, 0]],
      0.000981,
      7,
      12,
    )
    batch(arm)
    arms.push({ arm, side })
  }
  const yoke = aligned(fixtures, 'Straddle yoke', [anchorX, 0.398, 0], [1, 0, 0])
  ferrule(yoke, 'Cable saddle', m.aged, -0.0071, 0.0142, 0.00876, 0.00824, 0.00074, 26)
  spindleCap(yoke, 'Pin', m.nickel, 0, 0, 0.0071, 0.00392, 0.00236, 6)
  torus(yoke, 'Cable guide', m.brass, 0, 0, 0, 0.00832, 0.00093, 31, 6)
  const adjust = V(anchorX, 0.414, 0)
  collar(fixtures, 'Cable adjuster', m.nickel, [anchorX, 0.402, 0], adjust, 0.00372)
  batch(fixtures)
  const cable = adjust.applyAxisAngle(V(0, 0, 1), yaw).add(origin)
  function squeeze(v) {
    for (const { arm, side } of arms) arm.rotation.x = -0.051 * side * v
  }
  return { cable, squeeze }
}
