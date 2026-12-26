// The lower panels, balconies and curved tiles get separate draw ranges.
// Close to the tower the field of view also picks up bracket sets,
// suspension cords, wind bells, ridge caps and the clay tile ends.
import { T, V, C, PI, TAU, axisY, smooth, grid, lerp, cos, sin, seed } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { cell } from './survey.js'
import { outposts } from './highcountry.js'
import { kit, surface, projected } from './kit.js'

const rust = 0x9c3923,
  red = 0xb34025,
  bone = 0xe4dcc3,
  gilt = 0xbe904c,
  wash = 0xa09a88,
  iron = 0x303637,
  teal = 0x28524d,
  cedar = 0x583122,
  umber = 0x36241d

function tiled() {
  const m = pbr('masonry/clay_roof_tiles_02', {
    vertexColors: true,
    roughness: 0.684,
    scale: 0.761,
    side: T.DoubleSide,
  })
  return shadeHook(m, 'slate-fired', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
     #include <map_fragment>
     float soot=dot(diffuseColor.rgb,vec3(.301,.616,.083));
     diffuseColor.rgb=vec3(.446,.636,.747)*soot*1.451;
   `,
    )
  })
}
function blockwork() {
  return pbr('masonry/medieval_blocks_03', { roughness: 0.843, vertexColors: true, scale: 0.767 })
}
export function eave(u, t, inner, outer, level) {
  const x = 2 * u - 1
  const width = lerp(inner, outer, t)
  const rise = 0.391 * (outer - inner)
  const sweep = 0.131 * outer * Math.pow(Math.abs(x), 3.33) * Math.pow(t, 1.743)
  const y = rise * (0.83 * (1 - t) ** 1.91 + 0.17 * (1 - t)) + sweep
  return V(x * width, level + y, width)
}
function fascia(wood, tiles, trim, hall, reach, h, final, r) {
  const inner = final ? 0.219 : hall * 0.842
  const span = 2 * reach
  const top = (u, t) => eave(u, t, inner, reach, h)
  const roof = grid(top, 47, 20)
  const { uv, position } = roof.attributes
  for (let j = 0; j < uv.count; j++) {
    uv.setXY(j, position.getX(j) / 2.916, position.getZ(j) / 2.715)
  }
  tiles.shape(roof, C(0x7a878b).multiplyScalar(0.936 + 0.12 * r()))
  const lower = grid(
    (u, t) => {
      const v = top(u, t)
      v.y -= 0.196
      return v
    },
    24,
    6,
    { flip: true },
  )
  wood.shape(lower, umber)
  const front = grid(
    (u, t) => {
      const p = top(u, 1)
      p.y -= 0.221 * t
      return p
    },
    42,
    1,
  )
  wood.shape(front, iron)
  const points = Array.from({ length: 19 }, (_, j) => top(j / 18, 1))
  wood.wire(0x536368, points, 0.081, 32, 6)
  const seam = Array.from({ length: 13 }, (_, j) => top(1, j / 12))
  for (const p of seam) p.y += 0.137
  wood.wire(0x445252, seam, 0.161, 18, 8)
  const tip = seam.at(-1)
  trim.post(iron, tip, tip.clone().add(V(0.064, 0.326, 0.073)), 0.212, 0.096, 9)
  trim.ball(gilt, tip.x, tip.y + 0.36, tip.z, 0.069)
  trim.post(umber, tip, tip.clone().add(V(0, -0.952, 0)), 0.019)
  trim.post(0x8b7441, tip.clone().add(V(0, -0.901, 0)), tip.clone().add(V(0, -1.12, 0)), 0.079, 0.156, 10)
  trim.post(0x393528, tip.clone().add(V(0, -1.121, 0)), tip.clone().add(V(0, -1.128, 0)), 0.153)
  trim.wire(gilt, [tip.clone().add(V(0, -1, 0)), tip.clone().add(V(0.019, -1.434, 0))], 0.008, 4, 4)
  trim.box(teal, tip.x + 0.019, tip.y - 1.466, tip.z, 0.126, 0.167, 0.019, [0, 0.743, 0.141])
  const lines = Math.round(span / 0.203)
  for (let j = 0; j < lines; j++) {
    const u = (j + 0.5) / lines
    const end = top(u, 1),
      root = top(u, 0.846)
    const shift = (j % 2 ? 0.944 : 1.03) * (0.918 + 0.114 * r())
    const tint = C(0x515b61).multiplyScalar(shift)
    trim.post(tint, root, end.clone().add(V(0, 0, 0.117)), 0.056, 0.073, 7)
    trim.post(0x293238, end.clone().add(V(0, 0, 0.116)), end.clone().add(V(0, 0, 0.139)), 0.038, 0.051)
    if (!(j % 2)) {
      const toe = end.clone().add(V(0, -0.221, 0))
      trim.post(cedar, top(u, 0.61).add(V(0, -0.211, 0)), toe, 0.061, 0.076, 6)
      trim.box(j % 4 ? bone : red, toe.x, toe.y, toe.z, 0.122, 0.11, 0.081)
    }
  }
}

function gallery(wood, trim, light, x, h, w, solid) {
  const k = x + 0.491
  wood.box(cedar, 0, h + 0.126, x * 0.675, 2 * k, 0.244, x * 0.885)
  wood.box(umber, 0, h + 0.313, x * 0.891, 2 * x, 0.144, 0.436)
  wood.box(0x5b3628, 0, h + w * 0.51, x - 0.13, 2 * x - 0.084, w, 0.261)
  const bays = 5
  const pitch = (2 * x) / bays
  for (let j = 0; j < bays; j++) {
    const mid = -x + pitch * (j + 0.5)
    if (j === 2 || solid) {
      wood.box(rust, mid, h + 1.514, x + 0.092, pitch - 0.156, 2.313, 0.124)
      for (const s of [-1, 1]) {
        trim.box(cedar, mid + s * 0.211 * pitch, h + 1.526, x + 0.149, pitch * 0.361, 1.914, 0.124)
        trim.ball(gilt, mid + s * 0.066, h + 1.345, x + 0.261, 0.046)
      }
    } else {
      light.box(0xffdfaa, mid, h + 1.761, x + 0.081, pitch - 0.116, 1.373, 0.087)
      for (let j = 0; j < 6; j++) {
        trim.box(umber, mid + pitch * (j / 6 - 0.5), h + 1.761, x + 0.144, 0.033, 1.413, 0.061)
        trim.box(cedar, mid, h + 1.154 + j * 0.231, x + 0.154, pitch, 0.033, 0.037)
      }
    }
    for (let j = 0; j < 3; j++) {
      const a = h + (j === 0 ? 0.947 : j === 1 ? 2.51 : 2.737)
      wood.box(j === 1 ? rust : cedar, mid, a, x + 0.094, pitch, 0.147, 0.211)
    }
  }
  for (let j = 0; j <= bays; j++) {
    const v = -x + pitch * j
    wood.post(red, [v, h + 0.122, x + 0.064], [v, h + w, x + 0.064], 0.151, 0.122, 10)
    trim.post(0x393b36, [v, h + 0.132, x + 0.064], [v, h + 0.509, x + 0.064], 0.174, 0.161)
    for (let tier = 0; tier < 3; tier++) {
      const y = h + w - 0.937 + 0.239 * tier
      wood.box(
        tier === 1 ? teal : rust,
        v,
        y,
        x + 0.226 + 0.186 * tier,
        0.551 + 0.141 * tier,
        0.167,
        0.62 + 0.387 * tier,
      )
      trim.box(
        bone,
        v,
        y + 0.096,
        x + 0.347 + 0.247 * tier,
        0.424 + 0.136 * tier,
        0.061,
        0.558 + 0.344 * tier,
      )
      trim.box(gilt, v, y, x + 0.553 + 0.381 * tier, 0.259, 0.129, 0.034)
    }
  }
  for (const t of [0.291, 0.582, 0.938]) wood.box(red, 0, h + t, k, 2 * k + 0.071, 0.077, 0.081)
  for (let j = 0; j < 20; j++) {
    const mid = k * ((2 * j) / 20 - 1)
    trim.post(rust, [mid, h + 0.162, k], [mid, h + 0.943, k], 0.044)
  }
  for (const v of [-k, 0, k]) {
    wood.post(rust, [v, h + 0.082, k], [v, h + 1.171, k], 0.076)
    trim.ball(gilt, v, h + 1.204, k, 0.082, 0.107, 0.082)
  }
}

function pedestal(stone, kind) {
  const tall = kind === 'pagoda'
  const w = tall ? 7.143 : 5.627,
    z = tall ? 7.181 : 4.183
  stone.box(wash, 0, -7.431, 0, w * 2, 14.66, z * 2)
  for (let i = 0; i < 3; i++) {
    const depth = 0.211 * i
    stone.box(
      i === 2 ? 0xb1ad9e : 0x90948e,
      0,
      -0.077 - 0.344 * i,
      0,
      w * 2 + 0.493 - depth,
      0.337,
      z * 2 + 0.41 - depth,
    )
  }
  const count = tall ? 10 : 6
  const width = tall ? 4.73 : 3.141
  for (let i = 0; i < count; i++) {
    const h = 10.6 - 0.251 * i
    stone.box(0xc2b9a5, 0, -0.5 * h - 0.251 * i, z + 0.31 * i, width, h, 0.516)
  }
  if (tall) {
    for (const side of [-1, 1])
      for (let i = 0; i < 9; i++) {
        stone.box(0xa69e91, side * 2.619, -0.214 * i, 7.271 + 0.311 * i, 0.408, 0.644, 0.331)
      }
  }
}
function spire(wood, ornament, y) {
  const brass = 0xa0804e
  wood.post(0x474335, [0, y - 0.263, 0], [0, y + 6.441, 0], 0.223, 0.061, 12)
  ornament.ball(brass, 0, y + 0.384, 0, 0.481, 0.327, 0.481)
  ornament.post(iron, [0, y + 0.543, 0], [0, y + 0.897, 0], 0.561, 0.276, 12)
  for (let i = 0; i < 9; i++) {
    const radius = 0.846 - 0.042 * i
    const t = y + 1.139 + i * 0.389
    const ring = new T.TorusGeometry(radius, 0.053, 6, 32)
    ornament.shape(ring, brass, [0, t, 0], [1, 1, 1], [PI * 0.5, 0, 0])
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5
      ornament.post(brass, [0, t, 0], [radius * sin(a), t, radius * cos(a)], 0.022)
    }
    ornament.post(0x635743, [0, t + 0.024, 0], [0, t + 0.213, 0], 0.198, 0.154, 12)
  }
  for (let i = 0; i < 4; i++) {
    ornament.ball(brass, 0, y + 4.822 + 0.357 * i, 0, 0.224 - 0.032 * i, 0.192, 0.224 - 0.032 * i)
  }
  ornament.post(gilt, [0, y + 5.899, 0], [0, y + 6.632, 0], 0.166, 0.023, 9)
}

function lantern(stone, beacon, gear, x, z) {
  stone.post(0xb0ac96, [x, 0.021, z], [x, 0.237, z], 0.411, 0.271, 8)
  stone.post(wash, [x, 0.142, z], [x, 1.213, z], 0.162, 0.143, 8)
  stone.post(0x97988e, [x, 1.16, z], [x, 1.32, z], 0.291, 0.363, 8)
  beacon.box(0xffdea0, x, 1.519, z, 0.417, 0.429, 0.417)
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      gear.box(iron, x + dx * 0.196, 1.517, z + dz * 0.196, 0.051, 0.526, 0.051)
    }
  stone.post(wash, [x, 1.704, z], [x, 1.911, z], 0.557, 0.137, 8)
  stone.ball(wash, x, 1.994, z, 0.09, 0.124, 0.09)
}
// Corner and central tiers share an exact rise, so ridge ends always
// meet and the next floor has room for a walkable outer gallery.
export function pagoda(floors = 5) {
  const stone = kit('Temple terrace')
  const frame = kit('Brackets and galleries')
  const roof = kit('Hip roofs')
  const pins = kit('Tile finials and brackets')
  const lamps = kit('Rice paper windows')
  pedestal(stone, 'pagoda')
  const r = seed(734436 + floors)
  let h = 0.35
  frame.box(cedar, 0, h, 0, 10.441, 0.611, 10.441)
  for (let i = 0; i < floors; i++) {
    const final = i + 1 === floors
    const w = 4.477 - i * 0.392
    const rise = 3.547 - i * 0.146
    const overhang = w + 2.667 - i * 0.093
    const y = h + rise
    const wood = kit('Eave and gallery')
    const tiles = kit('Clay tiles')
    const trim = kit('Tile ends and bells')
    const light = kit('Open screens')
    gallery(wood, trim, light, w, h, rise, false)
    fascia(wood, tiles, trim, w, overhang, y, final, r)
    const sections = [
      [wood.build(), frame],
      [tiles.build(), roof],
      [trim.build(), pins],
      [light.build(), lamps],
    ]
    for (let j = 0; j < 4; j++) {
      const angle = new T.Quaternion().setFromAxisAngle(axisY, j * PI * 0.5)
      for (const [g, model] of sections) model.shape(g, null, [0, 0, 0], [1, 1, 1], angle)
    }
    frame.box(cedar, 0, y - 0.126, 0, 2 * w + 0.551, 0.241, 2 * w + 0.551)
    if (final) {
      const top = eave(0.5, 0, 0.219, overhang, y)
      spire(frame, pins, top.y)
      frame.box(0x596560, 0, top.y, 0, 0.632, 0.211, 0.632)
    }
    const pitch = 0.391 * (overhang - w * 0.842)
    h = y + pitch - 0.211
  }
  for (const sign of [-1, 1]) {
    lantern(stone, lamps, pins, sign * 4.584, 6.149)
    lantern(stone, lamps, pins, sign * 6.636, -4.94)
  }
  return {
    terrace: projected(stone.build(), 3.737),
    wood: frame.build(),
    roof: roof.build(),
    brass: pins.build(),
    window: lamps.build(),
  }
}

function lintel(beam, posts, ironwork, cord, z, scale) {
  const q = (x, y, d = 0) => [x * scale, y * scale, z + d]
  for (const sign of [-1, 1]) {
    const x = sign * 3.21
    posts.post(red, q(x, 0.121), q(0.912 * x, 6.81), 0.321 * scale, 0.283 * scale, 20)
    ironwork.post(iron, q(x, 0), q(x * 0.981, 1.043), 0.354 * scale, 0.327 * scale, 19)
    posts.post(0xcc6b36, q(x * 0.981, 1.046), q(x * 0.978, 1.176), 0.346 * scale, 0.344 * scale, 19)
    ironwork.box(iron, x * 0.912 * scale, 6.741 * scale, z, 0.957 * scale, 0.234 * scale, 0.868 * scale)
    ironwork.box(gilt, x * 0.912 * scale, 6.821 * scale, z, 0.963 * scale, 0.046 * scale, 0.917 * scale)
  }
  posts.box(rust, 0, 5.413 * scale, z, 9.567 * scale, 0.462 * scale, 0.521 * scale)
  posts.box(red, 0, 6.062 * scale, z, 0.379 * scale, 1.314 * scale, 0.417 * scale)
  ironwork.box(gilt, 0, 6.079 * scale, z + 0.327 * scale, 0.938 * scale, 1.127 * scale, 0.114 * scale)
  ironwork.box(ink, 0, 6.08 * scale, z + 0.411 * scale, 0.863 * scale, 1.08 * scale, 0.084 * scale)
  for (let j = 0; j < 3; j++)
    ironwork.ball(gilt, 0, (5.799 + j * 0.286) * scale, z + 0.476 * scale, 0.091, 0.103, 0.037)
  const contour = (u) => 6.867 + 0.681 * Math.pow(Math.abs(u), 2.823)
  for (let j = 0; j < 41; j++) {
    const i = ((j - 20) * 2) / 41
    const t = Math.atan2(contour(i + 0.013) - contour(i - 0.013), 5.79 * 0.026)
    beam.box(red, i * 5.791 * scale, contour(i) * scale, z, 0.332 * scale, 0.387 * scale, 0.839 * scale, [
      0,
      0,
      t,
    ])
    beam.box(
      ink,
      i * 5.949 * scale,
      (contour(i) + 0.257) * scale,
      z,
      0.343 * scale,
      0.261 * scale,
      0.924 * scale,
      [0, 0, t],
    )
  }
  const low = (t) => V(...q((t - 0.5) * 6.123, 5.012 - 0.786 * sin(PI * t), 0.043))
  const points = Array.from({ length: 16 }, (_, i) => low(i / 15))
  cord.wire(0xc09a64, points, 0.088 * scale, 29, 9)
  for (let j = 0; j < 7; j++) {
    const t = (j + 1) / 8
    const pos = low(t)
    cord.post(0xb2884b, pos, pos.clone().add(V(0, -0.362 * scale, 0)), 0.073 * scale, 0.141 * scale)
    const start = low(t - 0.044)
    for (let k = 0; k < 4; k++) {
      const shift = (k % 2 ? -0.094 : 0.08) * scale
      cord.box(
        0xe7e6d8,
        start.x + shift,
        start.y - 0.124 * scale * (k + 0.56),
        start.z + 0.119,
        0.272 * scale,
        0.147 * scale,
        0.009,
        [0.124, 0.171, k % 2 ? 0.197 : -0.231],
      )
    }
  }
}
const ink = 0x202624
export function gateway() {
  const posts = kit('Vermilion columns')
  const ironwork = kit('Collars and finials')
  const stone = kit('Lantern stairs')
  const lamp = kit('Lanterns')
  pedestal(stone, 'gate')
  lintel(posts, posts, ironwork, ironwork, 2.41, 1)
  lintel(posts, posts, ironwork, ironwork, -2.671, 0.789)
  for (const hand of [-1, 1]) {
    lantern(stone, lamp, ironwork, hand * 4.517, 3.5)
    lantern(stone, lamp, ironwork, hand * 4.517, -2.756)
    for (let i = 0; i < 8; i++) {
      const x = hand * 4.577,
        z = -2.144 + 0.671 * i
      posts.post(rust, [x, 0.074, z], [x, 1.217, z], 0.084)
      ironwork.post(ink, [x, 1.133, z], [x, 1.209, z], 0.094)
    }
    for (const y of [0.516, 0.947]) posts.box(red, hand * 4.577, y, 0.083, 0.106, 0.146, 5.927)
  }
  return {
    terrace: projected(stone.build(), 3.739),
    wood: posts.build(),
    brass: ironwork.build(),
    window: lamp.build(),
  }
}
export function eastModels() {
  const wood = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.693,
    metalness: 0.041,
    side: T.DoubleSide,
  })
  const hardware = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.394,
    roughness: 0.471,
    side: T.DoubleSide,
  })
  const screens = new T.MeshStandardMaterial({
    roughness: 0.666,
    emissive: 0xffb369,
    emissiveIntensity: 1.117,
    vertexColors: true,
  })
  const slate = tiled()
  const foundation = blockwork()
  const entries = {}
  const make = (id, geometry, material, far, shadow = true) => {
    entries[id] = surface(geometry, material, {
      variants: !!Array.isArray(geometry),
      far,
      receive: true,
      penumbra: shadow,
    })
  }
  const gate = gateway()
  make('torii', gate.wood, wood, 346)
  make('tieRope', gate.brass, hardware, 213, false)
  make('stoneLamp', gate.window, screens, 266, false)
  make('causeway', gate.terrace, foundation, 356)
  const forms = [pagoda(3), pagoda(5)]
  make(
    'slate',
    forms.map((a) => a.roof),
    slate,
    628,
  )
  make(
    'stone',
    forms.map((a) => a.terrace),
    foundation,
    596,
  )
  make(
    'tower',
    forms.map((a) => a.wood),
    wood,
    587,
  )
  make(
    'finials',
    forms.map((a) => a.brass),
    hardware,
    233,
    false,
  )
  make(
    'litWindow',
    forms.map((a) => a.window),
    screens,
    501,
    false,
  )
  return { entries, screens }
}
export function easternRidge(parent) {
  let bank,
    models,
    last = NaN
  function update(s, pose, camera, h, spec) {
    const k = cell(s.d)
    if (last !== k) {
      last = k
      const sites = outposts(s.d, 2).filter((site) => site.kind === 'gate' || site.kind === 'pagoda')
      if (!sites.length) {
        if (bank) bank.root.visible = false
        return
      }
      if (!bank) {
        models = eastModels()
        bank = grove(parent, 'Shrines of the eastern coast', models.entries)
      }
      bank.root.visible = true
      bank.reset()
      for (const site of sites) {
        const tower = site.kind === 'pagoda'
        const parts = tower
          ? ['slate', 'stone', 'tower', 'finials', 'litWindow']
          : ['torii', 'tieRope', 'stoneLamp', 'causeway']
        const tint = C([0xfff2de, 0xe2d0b9, 0xffe7db][site.variant])
        for (const p of parts)
          bank.add(
            p,
            site.base,
            site.turn,
            site.scale,
            p === 'tower' || p === 'torii' ? tint : 0xffffff,
            +(tower && site.variant > 0),
          )
      }
    }
    if (!bank?.root.visible) return
    models.screens.emissiveIntensity = lerp(2.316, 0.116, smooth(0.53, 3.27, spec?.strength ?? 3.07))
    bank.show(camera, h, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
