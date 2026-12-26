import {
  T,
  V,
  TAU,
  abs,
  sin,
  cos,
  smooth,
  bell,
  spline,
  part,
  grid,
  group,
  wire,
  torus,
} from '../lib/space.js'
import { batch } from '../lib/batch.js'
import { illustrated, type, badge } from '../lib/lettering.js'
import { machineScrew, rivet, tube, box, spindleCap } from './machine.js'
import { envelope } from './envelope.js'

export const rackY = 0.738,
  centreX = -0.664
function rack(parent, m) {
  const root = group(parent, 'Parcel carrier')
  const deck = Array.from({ length: 12 }, (_, i) => {
    const x = [
      -0.405, -0.405, -0.411, -0.423, -0.855, -0.867, -0.871, -0.871, -0.867, -0.855, -0.422, -0.411,
    ][i]
    const z = [0.02, 0.057, 0.069, 0.072, 0.072, 0.069, 0.052, -0.052, -0.069, -0.072, -0.072, -0.069][i]
    return [x, rackY, z]
  })
  wire(root, 'Chrome carrier', m.nickel, deck, 0.00571, 12, 91, true)
  for (let i = 0; i < 5; i++) {
    const x = -0.441 - i * 0.096
    tube(root, 'Crosspiece', m.aged, [x, rackY, -0.071], [x, rackY, 0.071], 0.00373, 0.00373, 0, 13)
  }
  for (const s of [-1, 1]) {
    const p = V(-0.564, 0.343, s * 0.104)
    for (const [x, y] of [
      [-0.486, 0.738],
      [-0.836, 0.738],
    ]) {
      const stop = V(x, y, s * 0.071)
      const bend = p.clone().lerp(stop, 0.84)
      bend.z += s * 0.0058
      wire(root, 'Chromoly carrier stay', m.alloy, [p, bend, stop], 0.00433, 9, 16)
      machineScrew(root, m, stop, [0, 0, s], 0.00521, 'slot', m.aged)
    }
    const lug = V(-0.263, 0.584, 0.054 * s)
    wire(
      root,
      'Stay to seat lug',
      m.nickel,
      [lug, [-0.312, 0.638, s * 0.056], [-0.362, 0.701, s * 0.063], [-0.427, 0.74, s * 0.072]],
      0.00397,
      9,
      22,
    )
    const end = V(-0.866, 0.639, s * 0.056)
    wire(
      root,
      'Reflector bracket',
      m.aged,
      [[-0.864, 0.735, 0.067 * s], end, [-0.867, 0.515, s * 0.024]],
      0.00384,
      8,
      16,
    )
    for (const x of [-0.716, -0.53]) {
      wire(
        root,
        'Lashing rail',
        m.black,
        [
          [x - 0.021, 0.736, s * 0.052],
          [x - 0.016, 0.755, s * 0.053],
          [x + 0.022, 0.755, s * 0.053],
          [x + 0.028, 0.737, s * 0.052],
        ],
        0.00244,
        7,
        19,
      )
    }
  }
  batch(root)
  return root
}
const walls = spline([
  [-0.144, 0.004, 0.116, 0.036, -0.003, 0.67],
  [-0.138, 0.004, 0.14, 0.051, -0.003, 0.437],
  [-0.114, 0.004, 0.153, 0.062, 0.001, 0.278],
  [-0.068, 0.006, 0.155, 0.066, 0, 0.266],
  [0.011, 0.003, 0.161, 0.065, 0.002, 0.284],
  [0.065, 0, 0.166, 0.063, 0.003, 0.331],
  [0.119, -0.002, 0.168, 0.063, 0.004, 0.395],
  [0.138, 0, 0.156, 0.056, 0.002, 0.489],
  [0.151, 0, 0.123, 0.035, -0.006, 0.57],
  [0.154, 0, 0.046, 0.012, -0.009, 0.63],
])
const pow = (v, n) => Math.sign(v) * Math.pow(abs(v), n)
const depression = (x, y) =>
  0.00413 * (bell(x, 0.115, 0.021) + bell(x, -0.115, 0.021)) * (0.58 + 0.42 * smooth(-0.109, 0.064, y))
function dart(x, y) {
  const radial = bell(abs(x), 0.124, 0.061)
  const wrinkle =
    0.00166 * sin(y * 116 - 37 * x + 0.9 * sin(43 * x)) +
    0.00068 * cos(243 * y + 35 * x) +
    0.00102 * cos(y * 96 + x * 27)
  return radial * wrinkle + 0.00117 * sin(x * 32 + y * 33) + 0.00065 * sin(x * 127 + y * 17)
}
function sack(u, v) {
  const [y, cx, w, h, cz, n] = walls(u)
  const a = TAU * v
  const x = cx + w * pow(cos(a), n)
  const soft = sin(a)
  const z = cz + (h + dart(x, y) - depression(x, y)) * pow(soft, n)
  const b = y + 0.00314 * cos(x * 38 + u) * smooth(0.04, 0.249, u)
  return V(x, b, z)
}
function cloth(root, m) {
  const g = grid(sack, 52, 92, { wrapV: true })
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    uv.setXY(i, u * 1.31, v * 3.41)
  }
  part(root, 'Waxed canvas', g, m.canvas)
  // The reinforced base has its own rounded seam and wear layer.
  const boot = grid(
    (t, v) => {
      const p = sack(0.307 * t, v)
      p.z *= 1.059
      p.x *= 1.022
      p.y -= 0.0029
      p.y += 0.0081 * smooth(0.11, 0.16, abs(p.x)) * t
      return p
    },
    25,
    89,
    { wrapV: true },
  )
  part(root, 'Leather base', boot, m.harness)
  const hem = Array.from({ length: 83 }, (_, i) => {
    const p = sack(0.307, i / 83)
    p.z *= 1.059
    p.x *= 1.022
    p.y += 0.0081 * smooth(0.11, 0.16, abs(p.x)) - 0.0027
    return p
  })
  wire(root, 'Base cord', m.hide, hem, 0.00162, 7, 127, true)
  box(root, 'Bottom panel', m.harness, 0.003, -0.144, 0, 0.277, 0.00894, 0.0894, 0.004, 1)
}

const lidSection = spline([
  [-0.065, 0.068, 0.154],
  [-0.07, 0.136, 0.166],
  [-0.058, 0.155, 0.173],
  [-0.026, 0.159, 0.172],
  [0.041, 0.158, 0.171],
  [0.067, 0.147, 0.169],
  [0.074, 0.124, 0.17],
  [0.075, 0.082, 0.168],
  [0.076, 0.042, 0.162],
  [0.076, 0.016, 0.155],
])
function lid(u, v) {
  const [z, y, w] = lidSection(v)
  const x = (u * 2 - 1) * w
  const sag = -0.0051 * bell(x, 0.018, 0.092) + 0.0011 * sin(x * 68)
  return V(
    x,
    y + sag + 0.008 * smooth(0.87, 1, v) * smooth(0.101, 0.157, abs(x)),
    z - depression(x, y) * 0.64 + 0.0017 * cos(42 * x + v * 8),
  )
}
function stitch(root, m, curve, n = 24) {
  for (let i = 0; i < n; i++) {
    const a = (i + 0.094) / n
    const p = curve(a),
      q = curve(a + 0.574 / n)
    wire(root, 'Waxed thread', m.thread, [p, q], 0.000496, 4, 1)
  }
}
function cover(root, m) {
  const skin = grid(lid, 52, 39, { flip: true })
  part(root, 'Overhanging lid', skin, m.hide)
  for (const side of [0, 1]) {
    const rail = Array.from({ length: 29 }, (_, i) => lid(side, i / 28))
    wire(root, 'Weather edge', m.harness, rail, 0.00281, 9, 47)
  }
  const edge = Array.from({ length: 33 }, (_, i) => lid(i / 32, 1))
  wire(root, 'Folded flap', m.harness, edge, 0.00269, 9, 43)
  stitch(root, m, (t) => lid(t, 0.987).add(V(0, 0.0001, 0.00057)), 46)
}
function loop(root, m, x, y, z) {
  const points = [
    [-0.0148, 0.022],
    [0.0148, 0.022],
    [0.017, 0.0189],
    [0.017, -0.018],
    [0.014, -0.022],
    [-0.014, -0.022],
    [-0.017, -0.018],
    [-0.017, 0.018],
  ]
  wire(
    root,
    'Brass buckle',
    m.brass,
    points.map(([a, b]) => [x + a, y + b, z]),
    0.00217,
    8,
    37,
    true,
  )
  tube(root, 'Cross pin', m.aged, [x - 0.016, y, z], [x + 0.016, y, z], 0.00193, 0.00193, 0, 11)
  wire(
    root,
    'Tongue',
    m.brass,
    [
      [x, y, z + 0.0014],
      [x - 0.002, y - 0.012, z + 0.0027],
      [x, y - 0.023, z + 0.00265],
    ],
    0.00159,
    7,
    13,
  )
}
function straps(root, m) {
  for (const s of [-1, 1]) {
    const x = 0.116 * s
    const loopCentre = [x, 0.004, 0.085]
    const points = spline([
      [-0.094, -0.009],
      [-0.094, 0.148],
      [-0.092, 0.165],
      [-0.082, 0.176],
      [-0.068, 0.171],
      [-0.061, 0.161],
      [0.042, 0.163],
      [0.069, 0.154],
      [0.078, 0.121],
      [0.079, 0.052],
      [0.08, 0.012],
      [0.085, -0.006],
      [0.084, -0.026],
      [0.076, -0.046],
      [0.073, -0.063],
      [0.074, -0.083],
      [0.073, -0.091],
    ])
    const strap = (u, v) => {
      const [z, y] = points(v)
      const q = 2 * u - 1
      const w = 0.01153 * (1 - 0.58 * smooth(0.927, 1, v))
      return V(x + w * q, y + 0.00084 * cos(6.21 * v), z - 0.00083 * q * q + 0.00078 * cos(12 * v))
    }
    part(root, 'Harness strap', grid(strap, 8, 74, { flip: true }), m.harness)
    for (const edge of [0, 1]) {
      wire(
        root,
        'Rolled strap edge',
        m.hide,
        Array.from({ length: 45 }, (_, i) => strap(edge, i / 44)),
        0.00128,
        7,
        69,
      )
    }
    loop(root, m, ...loopCentre)
    for (const q of [0, 1, 2]) {
      const at = [x, 0.049 + 0.0137 * q, 0.0792]
      spindleCap(root, 'Buckle hole', m.seal, ...at, 0.00171, 0.000284, 13)
      torus(root, 'Eyelet', m.copper, at[0], at[1], at[2], 0.00174, 0.000363, 15, 5)
    }
    box(root, 'Leather keeper', m.harness, x, -0.051, 0.076, 0.0322, 0.0112, 0.01, 0.0029, 1)
    for (const q of [-1, 1]) {
      rivet(root, m.copper, [x + 0.014 * q, -0.051, 0.081], [0, 0, 1], 0.00221)
    }
    box(root, 'Buckle tab', m.hide, x, -0.013, 0.072, 0.029, 0.091, 0.00741, 0.0029, 1)
    for (const q of [-1, 1]) rivet(root, m.brass, [x + 0.0094 * q, -0.043, 0.076], [0, 0, 1], 0.00257)
    tube(root, 'Carrier hook', m.aged, [x, 0.145, -0.082], [x, 0.102, -0.086], 0.00498)
  }
}
function print(root, s) {
  const image = illustrated('Post stencil', 1024, 296, (ctx, w, h) => {
    const ink = '#282318'
    badge(ctx, w * 0.149, h * 0.504, 124, ink)
    type(ctx, 'POST', w * 0.626, h * 0.451, 199, ink, 'sans-serif', 900, 41, w * 0.667)
    type(ctx, 'C O A S T A L     /     0 7 2', w * 0.623, h * 0.881, 37, ink, 'sans-serif', 600, 4, w * 0.654)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = 'rgba(0,0,0,.55)'
    for (let i = 1; i < 3300; i++) {
      ctx.fillRect((Math.sin(i * 17.76) + 1) * w * 0.5, (Math.sin(i * 0.654) + 1) * h * 0.5, 2, 2)
    }
  })
  const label = new T.MeshStandardMaterial({
    map: image,
    color: 0xd3be9c,
    roughness: 0.932,
    alphaTest: 0.37,
    alphaToCoverage: true,
  })
  // Front cloth coordinates are analytic so the stencil follows the nap.
  const g = grid(
    (u, v) => {
      const x = 0.166 * (u - 0.5),
        y = -0.037 + 0.048 * (v - 0.5)
      return V(x, y, 0.06872 + dart(x, y) - depression(x, y))
    },
    57,
    26,
  )
  const uv = g.attributes.uv
  if (s < 0) for (let j = 0; j < uv.count; j++) uv.setX(j, 1 - uv.getX(j))
  part(root, 'Postal mark', g, label, 0, 0, 0, false)
}
function documentSleeve(root, m) {
  const surface = (u, v) => {
    const q = u * 2 - 1
    return V(
      q * 0.101,
      0.0389 + 0.0558 * v + 0.011 * q * q,
      0.0791 + 0.01761 * (1 - q ** 4) + 0.00063 * cos(q * 9),
    )
  }
  part(root, 'Dispatch sleeve', grid(surface, 23, 6), m.harness)
  wire(
    root,
    'Document pocket piping',
    m.hide,
    Array.from({ length: 19 }, (_, j) => surface(j / 18, 1)),
    0.00219,
    8,
    26,
  )
  stitch(root, m, (t) => surface(t, 0.113).add(V(0, 0, 0.00073)), 29)
  for (const s of [-1, 1]) {
    rivet(root, m.copper, [s * 0.092, 0.084, 0.0857], [0, 0, 1], 0.00469)
  }
}
function pannier(parent, m, s) {
  const hanger = group(parent, 'Pannier clips', centreX, rackY, s * 0.077)
  const root = group(hanger, s === 1 ? 'Dispatch bag' : 'Return bag', 0, -0.164, s * 0.079)
  root.scale.z = s
  cloth(root, m)
  cover(root, m)
  straps(root, m)
  print(root, s)
  if (s > 0) documentSleeve(root, m)
  batch(root)
  const letter = s > 0 ? envelope(root) : null
  if (letter) {
    letter.position.set(-0.0022, 0.128, 0.0842)
    letter.rotation.set(-0.109, 0.01, 0.039)
  }
  function sway(t, strength, braking, open) {
    hanger.rotation.z = strength * 0.0113 * sin(4.51 * t + 0.41 * s) + 0.0481 * braking
    hanger.rotation.x = s * strength * (0.006 + 0.0161 * sin(3.184 * t + 0.16 * s) + 0.005 * sin(9.921 * t))
    if (letter) {
      letter.visible = !open
      letter.rotation.x = -0.103 + strength * 0.0211 * sin(22.97 * t)
      letter.rotation.z = 0.039 + 0.00554 * sin(t * 13.72)
    }
  }
  return { hanger, sway, letter }
}
export function mailBags(parent, m) {
  rack(parent, m)
  const left = pannier(parent, m, -1)
  const right = pannier(parent, m, 1)
  function update(t, speed, braking, open) {
    const strength = smooth(0, 6.49, speed)
    left.sway(t, strength, braking, open)
    right.sway(t, strength, braking, open)
  }
  return { update, letter: right.letter }
}
