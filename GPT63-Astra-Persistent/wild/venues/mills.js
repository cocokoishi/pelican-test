import { T, V, C, TAU, PI, cos, sin, grid, seed, signed } from '../lib/space.js'
import { kit, projected, surface } from './kit.js'
import { pbr } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { track } from '../coast/track.js'
import { terrainContact } from '../coast/terrain.js'
import { landform } from '../coast/headlands.js'
import { routeAt } from '../race/course.js'
import { coveAt } from '../race/lines.js'
import { nearestCrossing } from './viaduct.js'
const umber = 0x4b3121,
  iron = 0x464744,
  sky = 0x23546c,
  cream = 0xe9dfc6,
  oak = 0x805632
const zinc = 0x999e9b,
  ochre = 0xb36b34,
  pane = 0x21313a,
  scarlet = 0xa04128
function rot(x, y, z, a) {
  return V(x * cos(a) - y * sin(a), y * cos(a) + x * sin(a), z)
}
export function grist() {
  const shell = kit('Limewashed windmill')
  const body = kit('Wood gallery and slate cap')
  const beams = kit('Sail stocks and battens')
  shell.post(0xfff8e4, [0, -4.11, 0], [0, 0.842, 0], 3.591, 3.528, 36)
  shell.post(0xf8eac8, [0, 0.835, 0], [0, 10.67, 0], 3.499, 2.228, 38)
  body.post(0x574636, [0, 10.541, 0], [0, 10.963, 0], 2.497, 2.532, 38)
  body.post(0x57443b, [0, 10.958, 0], [0, 11.93, 0], 2.88, 2.477, 36)
  body.post(0x3b3a37, [0, 11.88, 0], [0, 13.337, 0], 2.833, 1.638, 26)
  body.post(0x49423a, [0, 13.334, 0], [0, 14.043, 0], 1.638, 0.298, 28)
  body.post(iron, [0, 13.881, 0], [0, 14.845, 0], 0.117, 0.063)
  body.box(ochre, -0.314, 14.677, 0, 0.582, 0.219, 0.046)
  body.post(umber, [0, 11.661, 1.21], [0, 11.84, 3.761], 0.29, 0.216, 16)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    const next = a + TAU / 12
    const pt = (r, h, t = a) => [r * sin(t), h, r * cos(t)]
    body.post(oak, pt(3.059, 2.318), pt(4.316, 4.246), 0.127)
    body.post(umber, pt(4.301, 4.361), pt(4.301, 5.301), 0.067)
    for (const y of [4.818, 5.254]) body.post(umber, pt(4.309, y), pt(4.309, y, next), 0.057)
    if (i % 3 === 0)
      for (const y of [6.918, 9.222]) {
        const radius = 3.56 - 0.124 * y
        const q = pt(radius, y)
        body.box(sky, ...q, 1.016, 1.463, 0.194, [0, a, 0])
        body.box(pane, ...pt(radius + 0.129, y), 0.683, 1.187, 0.141, [0, a, 0])
        body.box(cream, ...pt(radius + 0.207, y), 0.061, 1.189, 0.068, [0, a, 0])
        body.box(cream, ...pt(radius + 0.208, y + 0.176), 0.698, 0.067, 0.061, [0, a, 0])
      }
    body.post(0x302b25, pt(2.791, 11.927), pt(0.25, 14.04), 0.042)
  }
  body.post(oak, [0, 4.1, 0], [0, 4.336, 0], 4.431, 4.42, 32)
  body.box(0xe8daca, 0, 1.537, 3.416, 2.411, 3.217, 0.296)
  body.box(sky, 0, 1.391, 3.609, 1.889, 2.92, 0.18)
  for (const y of [0.416, 2.331]) body.box(iron, 0, y, 3.74, 1.763, 0.074, 0.071)
  body.box(cream, 0, 1.339, 3.732, 0.046, 2.89, 0.044)
  for (const side of [-1, 1]) {
    body.post(oak, [side * 0.48, 11.682, -2.413], [0.171, 1.405, -7.183], 0.114, 0.097)
    body.post(umber, [side * 3.97, 4.224, -0.641], [0, 1.721, -6.835], 0.107)
  }
  for (let j = 0; j < 4; j++) {
    const a = j * 0.5 * PI
    const pt = (x, y, z) => rot(x, y, z, a)
    const move = (ink, x, y, z, w, h, d) => beams.box(ink, ...pt(x, y, z), w, h, d, [0, 0, a])
    move(umber, 0, 5.122, 0, 0.257, 10.319, 0.288)
    move(oak, -1.919, 6.619, 0.339, 0.059, 7.218, 0.09)
    for (let i = 0; i < 16; i++) {
      const y = 3.034 + i * 0.47
      beams.post(0x76512f, pt(0.42, y, -0.066), pt(-2.046, y, 0.39), 0.039)
    }
    beams.shape(
      grid(
        (u, v) => {
          const y = 3.053 + 6.947 * u
          const x = -0.068 - 1.821 * v
          const z = 0.239 + 0.157 * v + 0.196 * sin(PI * v) + 0.047 * sin(u * PI * 10)
          return pt(x, y, z)
        },
        22,
        6,
        { shade: (u, v) => C(cream).multiplyScalar(0.762 + 0.217 * sin(PI * v) + 0.11 * cos(94 * u)) },
      ),
    )
    beams.post(0xb69562, pt(0, 0.067, 0.241), pt(-1.918, 10, 0.367), 0.023)
    beams.post(0xd7ba88, pt(0, 0.1, 0.237), pt(-2.042, 3.143, 0.384), 0.029)
    move(scarlet, 0.027, 9.918, 0.121, 0.293, 0.741, 0.091)
  }
  beams.post(iron, [0, 0, -0.176], [0, 0, 0.398], 0.441, 0.466, 16)
  beams.ball(0x905538, 0, 0, 0.436, 0.282, 0.282, 0.18)
  return { wall: projected(shell.build(), 2.257), fixed: body.build(), fan: beams.build() }
}

export function windTurbine() {
  const tower = kit('Tapered steel mast')
  const fan = kit('Twisted rotor blades')
  const white = 0xe8e7e0
  tower.post(0xadb2a8, [0, -4.1, 0], [0, 1.031, 0], 2.49, 2.497, 27)
  tower.post(white, [0, 0.946, 0], [0, 45.411, 0], 1.588, 0.845, 27)
  tower.box(white, 0, 45.633, -1.87, 2.763, 2.834, 6.61)
  tower.ball(white, 0, 45.884, -4.557, 1.395, 1.271, 1.33)
  tower.box(0x505a5c, 0, 46.087, -5.411, 1.88, 0.724, 0.331)
  tower.post(iron, [0, 45.617, 1.299], [0, 45.617, 2.719], 0.784)
  tower.post(scarlet, [0, 46.969, -3.437], [0, 47.543, -3.437], 0.181)
  fan.ball(white, 0, 0, 0.117, 1.594, 1.591, 1.871)
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3
    fan.shape(
      grid(
        (u, v) => {
          const wave = v * TAU
          const w = 1.803 - 0.713 * u - 0.927 * u * u
          const blade = cos(wave) * w - 0.62 * w + 0.387 * u
          const twist = 0.548 * (1 - u) + 0.047
          const z = 0.143 * w * sin(wave) + 1.041 * u * u
          return rot(
            blade * cos(twist) - z * sin(twist),
            1.184 + 18.403 * u,
            z * cos(twist) + blade * sin(twist),
            a,
          )
        },
        31,
        11,
        { wrapV: true, shade: (u) => C(u > 0.948 ? 0xc64827 : white) },
      ),
    )
  }
  return { pole: tower.build(), blade: fan.build() }
}
function farmstead() {
  const board = kit('Painted timber barn')
  const base = kit('Fieldstone footings and silos')
  const w = 6.722,
    d = 4.216,
    h = 4.837
  board.box(0xbd5439, 0, h * 0.5, 0, w * 2, h, d * 2)
  base.box(0x928271, 0, -1.446, 0, w * 2 + 0.27, 3.224, d * 2 + 0.323)
  for (const side of [-1, 1]) {
    board.box(0x554d43, 0, 6.039, d * 0.552 * side, w * 2 + 0.864, 0.242, 5.41, [side * 0.571, 0, 0])
    board.box(0x91503a, 0, 5.258, side * 2.023, w * 2, 1.079, 1.84, [side * 0.564, 0, 0])
    board.box(cream, 0, 4.586, side * (d + 0.187), w * 2 + 0.427, 0.184, 0.231)
    for (let i = -6; i <= 6; i++)
      board.box(0x873323, i + 0.07, 2.547, side * (d + 0.058), 0.081, 4.096, 0.107)
    for (const x of [-5.181, 5.181]) {
      board.box(cream, x, 2.629, side * (d + 0.131), 2.079, 1.921, 0.14)
      board.box(pane, x, 2.629, side * (d + 0.222), 1.846, 1.698, 0.138)
      board.box(cream, x, 2.629, side * (d + 0.296), 0.078, 1.72, 0.043)
      board.box(cream, x, 2.629, side * (d + 0.297), 1.834, 0.084, 0.042)
    }
    board.box(0x8d3220, side * 1.642, 2.24, d + 0.229, 3.263, 4.258, 0.218)
    for (const t of [-1, 1]) {
      board.box(cream, side * 1.642, 2.24, d + 0.388, 5.135, 0.179, 0.11, [0, 0, t * 0.905])
      board.box(cream, side * 1.642, 2.24 + t * 1.95, d + 0.352, 3.393, 0.17, 0.133)
      board.box(cream, side * 1.642 + t * 1.584, 2.24, d + 0.368, 0.142, 4.017, 0.154)
    }
    for (let row = 0; row < 13; row++) {
      const breadth = 2 * d * (1 - row / 13)
      board.box(0x873825, side * w, h + 0.197 * row, 0, 0.163, 0.224, breadth)
    }
  }
  board.box(0x8c8775, 0, 7.477, 0, 2 * w + 0.86, 0.22, 0.274)
  for (const [x, z, y] of [
    [9.14, -1.394, 11.77],
    [12.887, -1.128, 8.147],
  ]) {
    base.post(zinc, [x, -2.947, z], [x, y, z], 1.775, 1.719, 22)
    base.post(0x674438, [x, y, z], [x, y + 1.16, z], 1.871, 0.217, 22)
    for (let k = 1; k < 6; k++)
      base.post(0x797874, [x, (y * k) / 6, z], [x, (y * k) / 6 + 0.116, z], 1.802, 1.808, 22)
    for (const side of [-1, 1])
      base.post(iron, [x + side * 0.24, 0.12, z + 1.753], [x + side * 0.24, y, z + 1.746], 0.033)
    for (let i = 0; i < 22; i++)
      base.post(iron, [x - 0.24, i * 0.446, z + 1.779], [x + 0.24, i * 0.446, z + 1.779], 0.027)
  }
  return { barn: board.build(), silo: base.build() }
}

function family() {
  const warm = new T.MeshStandardMaterial({ roughness: 0.682, vertexColors: true, side: T.DoubleSide })
  const painted = new T.MeshStandardMaterial({
    roughness: 0.538,
    metalness: 0.144,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const lime = pbr('masonry/white_plaster_rough_01', { roughness: 0.873, vertexColors: true, scale: 0.734 })
  const { wall, fixed, fan } = grist(),
    { pole, blade } = windTurbine(),
    { barn, silo } = farmstead()
  return {
    wall: surface(wall, lime, { far: 475 }),
    gear: surface(fixed, warm, { far: 371 }),
    vanes: surface(fan, warm, { far: 470, pad: 1 }),
    generator: surface(pole, painted, { far: 662 }),
    turbine: surface(blade, painted, { far: 662, pad: 3 }),
    barn: surface(barn, warm, { far: 430 }),
    silos: surface(silo, painted, { far: 436 }),
  }
}
export function millSites(tile) {
  const s0 = tile * 384
  const route = routeAt(s0 + 192)
  if (route.region !== 2) return []
  const r = seed(118747 + tile * 67841)
  const mill = route.kind === 'mill'
  const items = []
  const post = (type, s, side, d, scale) => {
    if (coveAt(s) || Math.abs((nearestCrossing(s)?.at ?? -5000) - s) < 45) return
    if (side < 0 && landform(s).shelf < 0.888) side = 1
    const position = terrainContact(s, d, side)
    const yaw = -track(s).yaw + (side > 0 ? PI : 0) + 0.471 * signed(r)
    items.push({ type, position, scale, yaw, phase: TAU * r(), rate: 0.781 + 0.319 * r(), side, s })
  }
  const s = s0 + 107 + 155 * r()
  if (mill || r() < 0.333) post('grist', s, tile % 2 ? 1 : -1, 17 + 14 * r(), 0.831 + 0.391 * r())
  else if (r() < 0.78) post('barn', s, tile % 2 ? -1 : 1, 19 + 16 * r(), 0.826 + 0.237 * r())
  if ((mill || tile % 4 === 2) && r() > 0.229) {
    const count = 2 + Math.floor(r() * 3)
    for (let i = 0; i < count; i++)
      post('turbine', s0 + 48 + i * 82 + 0.511 * signed(r), -1, 47.8 + 8 * r(), 0.887 + 0.26 * r())
  }
  return items
}
export function mills(parent) {
  let store,
    last = Infinity
  const sites = new Map()
  const vertical = V(0, 1, 0),
    axis = V(0, 0, 1)
  function update(s, pose, camera, height) {
    const nearest = routeAt(s.d - 694).region === 2 || routeAt(s.d + 694).region === 2
    if (!nearest) {
      if (store) store.root.visible = false
      return
    }
    if (!store) store = grove(parent, 'Wind across the downs', family())
    store.root.visible = true
    const k = Math.floor(s.d / 384)
    if (k !== last) {
      last = k
      for (const t of sites.keys()) if (Math.abs(t - k) > 2) sites.delete(t)
      for (let j = k - 2; j <= k + 2; j++) if (!sites.has(j)) sites.set(j, millSites(j))
    }
    store.reset()
    for (const list of sites.values())
      for (const site of list) {
        const { position: at, type, scale, yaw, phase, rate } = site
        const turn = new T.Quaternion().setFromAxisAngle(vertical, yaw)
        if (type === 'barn') {
          for (const key of ['barn', 'silos']) store.add(key, at, turn, scale)
          continue
        }
        const modern = type === 'turbine'
        const hub = modern ? V(0, 45.617, 2.391) : V(0, 11.84, 3.771)
        const p = hub.multiplyScalar(scale).applyQuaternion(turn).add(at)
        if (modern) store.add('generator', at, turn, scale)
        else {
          store.add('wall', at, turn, scale)
          store.add('gear', at, turn, scale)
        }
        const roll = phase + rate * s.clock * (modern ? 1.2 : 0.613) + 0.137 * sin(0.941 * s.clock + phase)
        const pitch = modern ? -0.04 : -0.081
        const q = turn.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), pitch))
        q.multiply(new T.Quaternion().setFromAxisAngle(axis, roll))
        store.add(modern ? 'turbine' : 'vanes', p, q, scale)
      }
    store.show(camera, height, pose.origin)
  }
  return {
    update,
    get bank() {
      return store
    },
    sites,
  }
}
