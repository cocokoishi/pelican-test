import { T, V, PI, TAU, sin, cos, spline, smooth, group, grid, part, wire, torus } from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { box, tube, collar, spindleCap, machineScrew, rivet } from './machine.js'
import { seatLug, seatAxis } from './frame.js'

const stations = spline([
  [-0.3813, 0.744, 0.006, 0.008],
  [-0.378, 0.754, 0.042, 0.019],
  [-0.365, 0.765, 0.078, 0.031],
  [-0.339, 0.766, 0.093, 0.039],
  [-0.305, 0.761, 0.094, 0.041],
  [-0.27, 0.756, 0.084, 0.045],
  [-0.228, 0.753, 0.065, 0.046],
  [-0.192, 0.751, 0.046, 0.041],
  [-0.157, 0.751, 0.033, 0.032],
  [-0.104, 0.753, 0.029, 0.033],
  [-0.089, 0.75, 0.024, 0.028],
  [-0.081, 0.744, 0.017, 0.023],
  [-0.077, 0.732, 0.002, 0.004],
])
function back(u, v) {
  const [x, y, w, h] = stations(u)
  const a = PI * (v - 0.5)
  const z = w * sin(a)
  const dip = 0.0071 * smooth(0.15, 0.42, u) * smooth(0.861, 0.602, u)
  const crown = y - h * (1 - cos(a)) ** 1.15 - dip * cos(a * 2.59)
  return V(x, crown, z)
}
function leather(root, m) {
  const cover = grid(back, 87, 42, { flip: true })
  part(root, 'Shaped leather top', cover, m.hide)
  const inside = grid(
    (u, v) => {
      const p = back(u, v)
      return V(p.x, p.y - 0.0049, p.z * 0.985)
    },
    54,
    28,
  )
  part(root, 'Leather back', inside, m.harness)
  for (const s of [-1, 1]) {
    const v = s > 0 ? 1 : 0
    const knots = Array.from({ length: 40 }, (_, n) => back(n / 39, v).add(V(0, -0.002, s * 0.0006)))
    wire(root, 'Rolled leather piping', m.harness, knots, 0.00273, 10, 88)
    // Saddle stitching follows the folded edge, including the nose.
    for (let j = 0; j < 49; j++) {
      const t = 0.053 + j * 0.0181
      const at = (q) => back(q, 0.5 + s * 0.409).add(V(0, 0.00063, s * 0.00052))
      wire(root, 'Saddle thread', m.thread, [at(t), at(t + 0.0059), at(t + 0.0115)], 0.000426, 4, 3)
    }
    for (const [u, v0] of [
      [0.169, 0.316],
      [0.246, 0.348],
      [0.337, 0.343],
      [0.812, 0.326],
      [0.864, 0.312],
    ]) {
      const p = back(u, 0.5 + s * v0)
      rivet(root, m.copper, p, [0, 0.61, 0.79 * s], 0.00527)
    }
  }
  for (const v of [0.309, 0.411, 0.5, 0.589, 0.691]) {
    const p = back(0.128, v)
    rivet(root, m.copper, p, [-0.38, 0.93, v - 0.5], 0.00557)
  }
  // Vent holes sit in a copper-reinforced depression.
  for (const u of [0.356, 0.441, 0.526]) {
    const p = back(u, 0.5)
    torus(root, 'Eyelet', m.copper, p.x, p.y + 0.00055, 0, 0.0054, 0.00094, 27, 8).rotation.x = PI * 0.5
    spindleCap(root, 'Vent', m.seal, p.x, p.y + 0.00043, 0, 0.0049, 0.00067, 24).rotation.x = PI * 0.5
  }
  wire(
    root,
    'Cantle plate',
    m.nickel,
    [
      [-0.351, 0.731, -0.078],
      [-0.366, 0.735, -0.042],
      [-0.372, 0.742, 0],
      [-0.366, 0.735, 0.042],
      [-0.351, 0.731, 0.078],
    ],
    0.0047,
    12,
  )
}
function spring(root, m, x, z) {
  const n = 134,
    pts = []
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      phi = TAU * (5.52 * u - 0.088)
    const R = 0.0128 + 0.0039 * sin(u * PI)
    const h = 0.671 + 0.055 * (0.882 * u + 0.118 * smooth(0.032, 0.96, u))
    pts.push([x + R * cos(phi), h, z + R * sin(phi)])
  }
  wire(root, 'Coil under the cantle', m.nickel, pts, 0.00316, 10, n)
  tube(root, 'Damper', m.black, [x, 0.67, z], [x, 0.73, z], 0.00397)
  for (const h of [0.668, 0.726]) {
    tube(root, 'Spring cup', m.aged, [x, h, z], [x, h + 0.00347, z], 0.0157)
    tube(root, 'Thrust washer', m.brass, [x, h + 0.00346, z], [x, h + 0.00468, z], 0.00781)
  }
}
export function saddle(parent, m) {
  const root = group(parent, 'Sprung saddle')
  const mount = seatLug.clone().addScaledVector(seatAxis, 0.068)
  tube(root, 'Seat post', m.nickel, seatLug, mount, 0.01356, 0.01355, 0, 37)
  collar(root, 'Binder', m.aged, seatLug.clone().addScaledVector(seatAxis, 0.045), mount, 0.01584, 0.018)
  box(root, 'Rail clamp', m.aged, mount.x, 0.703, 0, 0.041, 0.0227, 0.055, 0.004, 2)
  spindleCap(root, 'Clamp through-bolt', m.black, mount.x, 0.704, 0, 0.0067, 0.073, 21)
  for (const s of [-1, 1]) {
    spring(root, m, -0.333, s * 0.054)
    wire(
      root,
      'Rear saddle rail',
      m.nickel,
      [
        [-0.335, 0.67, s * 0.055],
        [-0.292, 0.666, s * 0.045],
        [-0.254, 0.689, s * 0.026],
        [-0.217, 0.701, s * 0.021],
        [-0.161, 0.701, s * 0.018],
        [-0.126, 0.711, s * 0.015],
        [-0.097, 0.731, s * 0.009],
      ],
      0.00454,
      10,
    )
    wire(
      root,
      'Cross rail',
      m.aged,
      [
        [-0.352, 0.735, s * 0.064],
        [-0.325, 0.727, s * 0.053],
        [-0.287, 0.728, s * 0.035],
      ],
      0.00419,
      8,
    )
    machineScrew(root, m, [mount.x, 0.704, s * 0.028], [0, 0, s], 0.00849, 'nut')
  }
  const tension = new T.CylinderGeometry(0.0038, 0.0038, 0.0461, 23)
  const rod = part(root, 'Nose tensioner', tension, m.aged, -0.107, 0.725)
  rod.rotation.z = 1.27
  leather(root, m)
  batch(root)
  return root
}
