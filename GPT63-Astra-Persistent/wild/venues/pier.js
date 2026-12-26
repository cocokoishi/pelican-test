import { T, V, PI, TAU, sin, cos, seed, grid, spline, C } from '../lib/space.js'
import { pbr } from '../lib/pbr.js'
import { kit, projected, surface } from './kit.js'
export const bay = 9.184,
  run = 8.64
const lamp = 0x536268,
  base = 0xa8a599,
  wood = 0x624737,
  coal = 0x21282a,
  ochre = 0xcf8c28,
  salt = 0xe1d7b8
function foundation() {
  const block = kit('Quay wall')
  block.box(0xffffff, 0, -9.309, 0, bay + 0.023, 18.61, run + 0.037)
  return projected(block.build(), 3.41)
}
function deck() {
  const boards = kit('Timber apron above the water')
  for (let i = 0; i < 13; i++) boards.box(0xffffff, 0, -0.084, -1.694 + 0.282 * i, bay - 0.012, 0.164, 0.273)
  for (const x of [-3.472, -1.16, 1.16, 3.472]) {
    boards.box(0xcbbfab, x, -0.303, 0, 0.229, 0.312, 3.894)
  }
  for (const z of [1.117, -1.117]) boards.box(0xc2b7a3, 0, -0.569, z, bay, 0.279, 0.24)
  return projected(boards.build(), 2.673, 2.439)
}
function joists() {
  const bolts = kit('Pilings and steel tie rods')
  const tyre = new T.TorusGeometry(0.324, 0.108, 7, 19)
  for (const x of [-3.47, 0, 3.47]) {
    for (const side of [-1, 1]) {
      const z = 1.167 * side
      bolts.post(wood, [x, -8.413, z], [x, 0.74, z], 0.193, 0.171, 10)
      bolts.post(0x7e7461, [x, 0.667, z], [x, 0.758, z], 0.181)
      bolts.post(0xe6d8ae, [x, 0.536, z], [x, 0.648, z], 0.178)
      bolts.post(0x322a23, [x, -1.3, z], [x, -0.197, z], 0.209, 0.187)
      if (x < 3) bolts.post(wood, [x, -0.597, z], [x + 3.47, -2.773, z], 0.071)
    }
    bolts.shape(tyre, 0x212021, [x, -0.762, 1.886])
    for (const i of [-1, 1]) {
      bolts.post(0xc5ac81, [x + i * 0.156, 0.307, 1.245], [x + i * 0.171, -0.511, 1.886], 0.031)
      bolts.post(0x6d7877, [x + i * 0.107, 0.013, 0.423], [x + i * 0.107, 0.271, 0.4], 0.073, 0.064)
    }
    bolts.post(0x3c4242, [x - 0.246, 0.231, 0.436], [x + 0.246, 0.231, 0.436], 0.054)
  }
  return bolts.build()
}
function ladder() {
  const bars = kit('Boarding ladder')
  for (const side of [-1, 1]) {
    const x = side * 0.257
    bars.wire(
      0x818673,
      [
        [x, -3.054, 0.21],
        [x, 0.103, 0.189],
        [x, 0.668, 0.062],
        [x, 0.613, -0.326],
        [x, 0.001, -0.529],
      ],
      0.038,
      23,
      7,
    )
  }
  for (let j = 0; j < 11; j++)
    bars.post(0x8c8474, [-0.268, -0.291 * j + 0.087, 0.196], [0.268, -0.291 * j + 0.087, 0.196], 0.027)
  return bars.build()
}
function winch() {
  const metal = kit('Derrick and chain hoist')
  const lattice = 0x9c6d3c
  metal.box(0x676358, 0, 0.22, 0, 1.541, 0.437, 1.54)
  metal.post(0x373b40, [0, 0.41, 0], [0, 0.609, 0], 0.637, 0.637, 16)
  metal.post(lattice, [0, 0.563, 0], [0, 6.311, 0], 0.24, 0.142, 14)
  metal.post(lattice, [0, 2.357, 0], [0, 5.151, 4.5], 0.116)
  for (const dx of [-0.174, 0.174]) {
    metal.post(0xd2a451, [dx, 1.19, 0.04], [dx, 5.174, 4.46], 0.075)
    metal.post(0x4a4940, [dx * 0.5, 6.307, 0], [dx, 5.173, 4.5], 0.026)
  }
  metal.post(lattice, [-0.24, 5.174, 4.46], [0.24, 5.174, 4.46], 0.128)
  metal.post(0x353733, [0, 5.184, 4.5], [0, 1.823, 4.5], 0.019)
  metal.post(0xa7712a, [0, 1.781, 4.5], [0, 1.994, 4.5], 0.112)
  metal.shape(new T.TorusGeometry(0.137, 0.031, 6, 14, 4.8), 0x51463a, [0, 1.672, 4.516])
  metal.box(0x444845, 0, 0.613, -0.629, 1.027, 0.527, 0.861)
  metal.post(0x743625, [-0.27, 1.127, -0.637], [0.27, 1.127, -0.637], 0.29)
  return metal.build()
}
function storage() {
  const cases = kit('Lobster pots and transport boxes')
  const r = seed(14771)
  for (const [x, h, z] of [
    [0, 0, 0],
    [0.857, 0, 0.201],
    [0.194, 0.449, 0.025],
    [-0.188, 0, 0.712],
  ]) {
    const body = r() > 0.481 ? 0xab6539 : 0x618285
    cases.box(body, x, h + 0.229, z, 0.779, 0.446, 0.539)
    cases.box(0x373c38, x, h + 0.42, z, 0.682, 0.075, 0.439)
    for (const sign of [-1, 1]) {
      cases.box(0x978865, x, h + 0.447, z + sign * 0.251, 0.81, 0.077, 0.063)
      for (const g of [0, 0.133]) cases.box(0x493634, x + sign * (0.344 - g), h + 0.241, z, 0.053, 0.4, 0.569)
    }
  }
  const ring = new T.TorusGeometry(0.319, 0.046, 6, 19)
  for (let j = 0; j < 6; j++)
    cases.shape(ring, 0xd7b075, [-0.911, j * 0.067 + 0.043, 0], [1, 0.93, 1], [PI * 0.5, 0.019 * cos(j), 0])
  return cases.build()
}
function lampFixture() {
  const pole = kit('Quayside gooseneck lantern')
  pole.post(0x606159, [0, 0.033, 0], [0, 0.766, 0], 0.149, 0.111)
  pole.post(lamp, [0, 0.67, 0], [0, 4.132, 0], 0.082, 0.054)
  pole.wire(
    0x434d51,
    [
      [0, 3.847, 0],
      [0, 4.387, 0.093],
      [0, 4.546, 0.468],
      [0, 4.394, 0.883],
      [0, 4.141, 0.918],
    ],
    0.052,
    21,
    9,
  )
  pole.post(0x364345, [0, 4.221, 0.917], [0, 4.394, 0.917], 0.31, 0.084, 16)
  pole.post(0x313f41, [0, 4.147, 0.917], [0, 4.234, 0.917], 0.318, 0.31, 16)
  pole.box(0x393e3d, 0, 0.057, 0, 0.467, 0.119, 0.461)
  return pole.build()
}

function beacon() {
  const cast = kit('Opal disc')
  cast.ball(0xffffff, 0, 4.137, 0.917, 0.246, 0.143, 0.244)
  return cast.build()
}
function arch() {
  const cut = kit('Ferry terminal landing')
  cut.box(base, 0, -0.074, 0, bay + 0.03, 0.176, run + 0.01)
  for (const z of [run * 0.5, -run * 0.5]) cut.box(0x867963, 0, -0.23, z, bay + 0.043, 0.331, 0.296)
  return cut.build()
}
function fisher() {
  const lines = spline([
    [-3.67, 0.87, 0.723, -0.287],
    [-2.86, 1.159, 0.713, -0.418],
    [-1.67, 1.232, 0.697, -0.522],
    [-0.32, 1.252, 0.738, -0.493],
    [1.11, 1.174, 0.87, -0.52],
    [2.34, 0.86, 1.082, -0.371],
    [3.36, 0.399, 1.372, -0.226],
    [3.87, 0.012, 1.553, 0.032],
  ])
  const b = kit('Inshore fishing smack')
  for (const s of [-1, 1]) {
    const hull = (u, v) => {
      const [x, w, y, z] = lines(u)
      return V(x - 0.46 * (1 - v) * u, v * y + (1 - v) * z, s * w * sin(PI * v * 0.5) ** 0.732)
    }
    b.shape(
      grid(hull, 27, 11, {
        flip: s < 0,
        shade: (u, v, p) => C(p.y < 0.097 ? 0x77332b : 0x204962).multiplyScalar(0.741 + 0.319 * v),
      }),
    )
    for (const [height, paint] of [
      [0.965, wood],
      [0.87, salt],
      [0.51, 0xd94028],
    ]) {
      b.shape(
        grid((u, v) => hull(u, height + (v - 0.5) * 0.053).add(V(0, 0, s * 0.013)), 27, 1, { flip: s < 0 }),
        paint,
      )
    }
    for (let j = 1; j < 6; j++) {
      const q = hull(j / 6, 1)
      b.post(lamp, q, q.clone().add(V(0, 0.381, 0)), 0.019)
      if (j < 4) b.shape(new T.TorusGeometry(0.232, 0.074, 5, 18), coal, [q.x, q.y - 0.379, q.z + s * 0.078])
    }
    b.box(0x19364a, 0.11, 1.904, s * 0.863, 1.717, 0.706, 0.041)
    for (const x of [-0.76, -0.22, 0.44, 0.96]) b.box(salt, x, 1.937, s * 0.91, 0.063, 0.774, 0.084)
    b.box(ochre, 0.111, 2.321, s * 0.932, 2.287, 0.142, 0.173)
    b.post(0x88806f, [-3.03, 0.858, s * 0.852], [-1.18, 4.773, 0], 0.014)
    b.post(0x88806f, [3.17, 1.52, 0], [-1.18, 4.773, 0], 0.018)
  }
  b.shape(
    grid(
      (u, v) => {
        const [x, w, h] = lines(u)
        return V(x, h, w * (1 - 2 * v))
      },
      23,
      3,
    ),
    0xa59472,
  )
  b.box(0x26516a, -3.689, 0.22, 0, 0.037, 0.859, 1.692)
  b.box(0xe4dcc8, 0.117, 1.501, 0, 2.023, 1.342, 1.722)
  b.box(0x223139, 1.151, 1.91, 0, 0.098, 0.614, 1.573)
  b.box(0xefead2, 0.117, 2.319, 0, 2.314, 0.145, 2.064)
  b.post(0x714530, [-1.18, 0.7, 0], [-1.18, 5.082, 0], 0.074, 0.046)
  b.post(0x424745, [-1.22, 4.13, -0.919], [-1.22, 4.13, 0.919], 0.039)
  b.post(0x303738, [-0.32, 2.297, 0.47], [-0.32, 2.889, 0.47], 0.183)
  b.post(0xc57537, [-0.32, 2.834, 0.47], [-0.32, 3.031, 0.47], 0.186)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    b.ball(
      i % 2 ? ochre : 0xb2411f,
      -2.586 + 0.278 * cos(a),
      0.95 + 0.183 * cos(3 * a),
      0.569 * sin(a),
      0.18,
      0.184,
      0.194,
    )
  }
  return b.build()
}
export function wharfFamily() {
  const timber = pbr('masonry/weathered_brown_planks', { scale: 0.91 })
  const concrete = pbr('land/rock_01', { color: 0x898279, scale: 0.764, roughness: 0.96, gloss: 0.876 })
  const trim = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.14,
    side: T.DoubleSide,
  })
  const lamp = new T.MeshStandardMaterial({ color: 0xffedd2, emissive: 0xffa740, emissiveIntensity: 0.136 })
  const feature = (g, m = trim, far = 247, shadows = true) => surface(g, m, { far, penumbra: shadows })
  const family = {
    block: feature(foundation(), concrete, 488),
    platform: feature(arch(), trim, 445),
    walk: feature(deck(), timber, 412),
    bolts: feature(joists(), trim, 278),
    ladder: feature(ladder(), trim, 136, false),
    cargo: feature(storage(), trim, 143, false),
    derrick: feature(winch(), trim, 317),
    lantern: feature(lampFixture()),
    bulb: feature(beacon(), lamp, 347, false),
    trawler: feature(fisher(), trim, 373),
  }
  return {
    family,
    illuminate(dark) {
      lamp.emissiveIntensity = 0.17 + 4.58 * dark
    },
  }
}
