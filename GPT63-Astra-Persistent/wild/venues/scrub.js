// Pleated green bark and curved branches. The same branch paths and
// crowns are used at every projected size so the silhouettes stay put.
import { T, V, C, axisY, TAU, PI, cos, sin, smooth, lerp, seed, signed, geometry } from '../lib/space.js'
import { mottled } from '../lib/grain.js'
import { routeAt } from '../race/course.js'
import { coveAt } from '../race/lines.js'
import { grove } from '../coast/instances.js'
import { landform } from '../coast/headlands.js'
import { terrainContact } from '../coast/terrain.js'
import { kit, surface } from './kit.js'

const varieties = [
  [
    6.82,
    0.283,
    [
      [0.189, 2.57, 1.126, 2.41],
      [3.43, 3.84, 1.069, 1.896],
      [-1.744, 2.091, 0.632, 1.426],
    ],
  ],
  [
    5.14,
    0.237,
    [
      [-0.574, 1.67, 0.866, 2.31],
      [2.938, 2.764, 0.857, 2.164],
    ],
  ],
  [3.95, 0.196, []],
  [
    7.743,
    0.319,
    [
      [0.772, 3.07, 1.21, 3.726],
      [-1.015, 2.47, 0.942, 2.64],
      [2.873, 4.587, 1.151, 1.78],
      [-2.449, 2.581, 1.05, 1.561],
    ],
  ],
]
function pleats(out, points, axis, radius, bark, spines, detail, tag) {
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
  const length = curve.getLength()
  const close = detail === 0
  const lobes = radius > 0.21 ? 16 : 13
  const n = close ? lobes * 4 : detail === 1 ? lobes * 2 : 8
  const steps = Math.ceil(length * (close ? 4.191 : detail === 1 ? 2.16 : 1.246)) + 2
  const rings = close ? 6 : detail === 1 ? 3 : 2
  const p = [],
    indices = [],
    pigment = []
  const r = seed(tag)
  const ribTone = Array.from({ length: lobes }, () => 0.886 + 0.18 * r())
  const at = (v) => curve.getPointAt(v)
  const trunk = (v) =>
    lerp(0.823, 1.081, smooth(0.014, 0.291, v)) *
    (1 - 0.126 * smooth(0.651, 1, v)) *
    (1 + 0.025 * sin(v * 17.481))
  const capLength = radius * 0.946
  for (let i = 0; i <= steps + rings; i++) {
    const v = Math.min(1, i / steps)
    const cap = Math.max(0, (i - steps) / rings) * PI * 0.5
    const radial = radius * trunk(v) * Math.max(0.004, cos(cap))
    const normal = curve.getTangentAt(v)
    const side = normal.clone().cross(axis).normalize()
    const origin = at(v).addScaledVector(normal, capLength * sin(cap))
    for (let j = 0; j < n; j++) {
      const phi = (TAU * j) / n + 0.046 * sin(v * 3.747)
      const peak = detail === 2 ? 0.449 : 0.5 + 0.5 * cos(lobes * phi)
      const width = radial * (0.921 + 0.116 * peak)
      const x = cos(phi) * width,
        z = sin(phi) * width
      const point = origin.clone().addScaledVector(axis, x).addScaledVector(side, z)
      p.push(...point)
      const rib = Math.round((j * lobes) / n) % lobes
      const light = (0.612 + 0.715 * peak) * ribTone[rib] * (0.621 + 0.419 * smooth(-0.05, 1.076, point.y))
      const tint = bark.clone().lerp(C(0xa1a062), 0.166 * smooth(0.217, 1, v) + 0.152 * sin(cap))
      if (points[0].y < 0) tint.lerp(C(0x78543a), 1 - smooth(-0.162, 0.451, point.y))
      tint.multiplyScalar(light)
      pigment.push(tint.r, tint.g, tint.b)
      if (i < steps + rings) {
        const a = i * n + j,
          b = i * n + ((j + 1) % n)
        indices.push(a, b, a + n, b, b + n, a + n)
      }
    }
  }
  for (let j = 1; j < n - 1; j++) {
    const k = n * (steps + rings)
    indices.push(k, k + j, k + j + 1)
  }
  out.shape(geometry(p, indices, null, pigment))
  if (!close) return
  // Each areole has a tuft of straw-coloured radial spines, offset on
  // alternate ridges. Their width is in millimetres, not screen pixels.
  const needles = [],
    faces = [],
    colors = []
  function vertex(x, light) {
    needles.push(...x)
    colors.push(spines.r * light, spines.g * light, spines.b * light)
  }
  const m = Math.floor(length / 0.097)
  for (let k = 1; k < m; k++) {
    const v = k / m
    const origin = at(v)
    const t = curve.getTangentAt(v)
    const side = t.clone().cross(axis).normalize()
    for (let j = 0; j < lobes; j++) {
      const a = (TAU * j) / lobes + 0.046 * sin(v * 3.747)
      const dir = axis.clone().multiplyScalar(cos(a)).addScaledVector(side, sin(a))
      const bitangent = t.clone().cross(dir)
      const root = origin
        .clone()
        .addScaledVector(dir, radius * trunk(v) * 1.018)
        .addScaledVector(t, (j % 2) * 0.044 + 0.009 * signed(r))
      const b = needles.length / 3
      vertex(root.clone().addScaledVector(t, 0.012), 0.291)
      vertex(root.clone().addScaledVector(bitangent, 0.008), 0.577)
      vertex(root.clone().addScaledVector(bitangent, -0.008), 0.697)
      vertex(root.clone().addScaledVector(t, -0.011), 0.71)
      const tip = root.clone().addScaledVector(dir, 0.025 + 0.037 * r())
      vertex(tip.clone().addScaledVector(t, -0.017).addScaledVector(bitangent, 0.014), 1.01)
      vertex(tip.clone().addScaledVector(t, 0.035).addScaledVector(bitangent, -0.008), 1.141)
      faces.push(b + 1, b + 2, b + 4, b, b + 3, b + 5)
    }
  }
  out.shape(geometry(needles, faces, null, colors))
  const end = at(1)
  if (tag % 4 === 0) return
  const ripe = tag % 3 === 0
  for (let i = 0; i < 5; i++) {
    const phi = i * 2.374
    const delta = V(cos(phi), 0.518 + r() * 0.49, sin(phi)).normalize()
    const root = end.clone().addScaledVector(delta, capLength * 0.945)
    const tip = root.clone().addScaledVector(delta, 0.059 + 0.106 * r())
    out.post(ripe ? 0xc34527 : 0x959756, root, tip, 0.042, 0.026, 6)
    const q = new T.Quaternion().setFromUnitVectors(axisY, delta)
    const rot = new T.Quaternion()
    for (let j = 0; j < 7; j++) {
      const a = (j * TAU) / 7
      const y = ripe ? 0.016 : 0.042
      const center = V(0.027 * cos(a), y, 0.027 * sin(a))
        .applyQuaternion(q)
        .add(tip)
      const up = V(0.443 * cos(a), 1, 0.443 * sin(a)).normalize()
      rot.setFromUnitVectors(axisY, up).premultiply(q)
      const petal = flower
      out.shape(petal, ripe ? 0x8d2821 : j % 2 ? 0xe8dfba : 0xeee9cb, center, [0.013, y * 1.166, 0.016], rot)
    }
  }
}
const flower = new T.SphereGeometry(1, 5, 3)
export function saguaro(id, detail = 0) {
  const [h, r, arms] = varieties[id]
  const model = kit('Carnegiea, form ' + (id + 1))
  const green = C([0x506037, 0x435640, 0x6b7941, 0x556744][id])
  const quill = C(0xd7b580)
  const u = id % 2 ? -0.047 : 0.054
  const stock = [
    V(0, -0.55, 0),
    V(0.019, h * 0.25, 0),
    V(u, h * 0.46, -0.031),
    V(0.633 * u, h * 0.742, 0.016),
    V(0.036, h, 0.072),
  ]
  pleats(model, stock, V(1, 0, 0), r, green, quill, detail, 32451 + id)
  arms.forEach(([angle, y, d, reach], j) => {
    const outward = V(cos(angle), 0, sin(angle))
    const from = (x, h) =>
      outward
        .clone()
        .multiplyScalar(x)
        .add(V(0, h, 0))
    const spine = [
      from(0.085, y),
      from(0.44 * d, y - 0.06),
      from(0.803 * d, y + 0.072 * reach),
      from(0.99 * d, y + 0.254 * reach),
      from(d, y + reach * 0.609),
      from(d * (1 + 0.087 * cos(j * 3.17)), y + reach),
    ]
    const axis = outward.clone().cross(axisY).normalize()
    pleats(model, spine, axis, r * (0.694 + 0.143 * cos(j * 2.17)), green, quill, detail, 4487 + j + 17 * id)
  })
  return model.build()
}

export function agave(detail = 0) {
  const garden = kit('Agave rosette')
  const r = seed(874099)
  const p = [],
    q = [],
    inks = []
  const steps = detail === 0 ? 8 : detail === 1 ? 4 : 2
  for (let j = 0; j < 29; j++) {
    const a = j * 2.39996323 + 0.197 * signed(r)
    const forward = V(sin(a), 0, cos(a)),
      right = V(cos(a), 0, -sin(a))
    const age = 1 - j / 29
    const y = (0.994 - 0.694 * age) * (0.773 + 0.347 * r())
    const run = (0.174 + 0.751 * age) * (0.853 + 0.314 * r())
    const breadth = 0.086 + 0.022 * r()
    const roll = signed(r) * 0.061
    const base = C(0x53705a).lerp(C(0x86a690), r() * 0.764)
    if (age > 0.876) base.lerp(C(0x965f38), r() * 0.747)
    const start = p.length / 3
    for (let h = 0; h <= steps; h++) {
      const t = h / steps
      const width = (0.376 + 0.661 * sin(t * PI) ** 0.66) * breadth * (1 - 0.977 * t ** 4)
      const x = run * (0.089 + 0.273 * t + 0.674 * t * t)
      const climb = -0.036 + y * (1.334 * t - 0.321 * t * t) - age * 0.179 * t ** 4
      const center = forward
        .clone()
        .multiplyScalar(x)
        .addScaledVector(axisY, climb)
        .addScaledVector(right, roll * t * t)
      const col = base.clone().multiplyScalar(0.444 + 0.589 * smooth(0.063, 0.711, t))
      if (h === steps) col.lerp(C(0x722c14), 0.884)
      for (const side of [-1, 0, 1]) {
        const leaf = center.clone().addScaledVector(right, width * side)
        leaf.y += Math.abs(side) * width * 0.319
        p.push(...leaf)
        const tip = col.clone().multiplyScalar(side ? 0.91 : 1.116)
        if (side) tip.lerp(C(0xd2b05d), detail === 0 ? 0.231 : 0.127)
        inks.push(tip.r, tip.g, tip.b)
        if (h < steps && side !== 1) {
          const i = start + h * 3 + side + 1
          q.push(i, i + 3, i + 1, i + 1, i + 3, i + 4)
          if (!detail && h > 0) {
            const foot = leaf.clone()
            if (!side) foot.addScaledVector(right, width).addScaledVector(axisY, 0.309 * width)
            const s = side || 1
            const spike = foot
              .clone()
              .addScaledVector(right, s * 0.018)
              .addScaledVector(forward, 0.033)
            garden.post(0x935725, foot, spike, 0.006, 0.0008, 4)
          }
        }
      }
    }
  }
  garden.shape(geometry(p, q, null, inks))
  return garden.build()
}
function nursery() {
  const skin = new T.MeshStandardMaterial({
    roughness: 0.76,
    vertexColors: true,
    side: T.DoubleSide,
  })
  mottled(
    skin,
    'desert-wax',
    `
    vec3 chlorophyll=mix(vec3(.791,.773,.69),vec3(1.147,1.133,1.177),cell.x);
    float flecks=smoothstep(.697,.91,pore.x*.717+cloud.a*.281);
    diffuseColor.rgb=diffuseColor.rgb*chlorophyll*(.813+.378*cloud.g)+flecks*.032;
  `,
  )
  const palette = {}
  for (let id = 0; id < varieties.length; id++) {
    palette['saguaro' + id] = surface(
      [0, 1, 2].map((d) => saguaro(id, d)),
      skin,
      {
        thresholds: [179, 49],
        far: 244,
        receive: true,
      },
    )
  }
  palette.agave = surface([0, 1, 2].map(agave), skin, { thresholds: [124, 35], far: 82, receive: true })
  return palette
}
const width = 32
export function succulentBed(index, add) {
  const base = index * width
  const route = routeAt(base + 16)
  if (route.region !== 3) return
  const r = seed(19637 + index * 578103)
  const heat = route.kind === 'cactus'
  const pocket = 0.527 + 0.22 * cos(0.076 * base) + 0.331 * sin(0.028 * base)
  const height = 0.77 + 0.31 * cos(0.01 * base)
  for (const side of [-1, 1]) {
    const count = Math.floor((heat ? 9 : 3) * pocket + 1 + 3 * r())
    for (let j = 0; j < count; j++) {
      const s = base + (width * (j + 0.194 + 0.63 * r())) / count
      if (coveAt(s)) continue
      const form = landform(s)
      if (form.desert < 0.617 || (side < 0 && form.shelf < 0.891)) continue
      const d = 1.267 + (0.741 + 23.14 * r()) * r()
      const pos = terrainContact(s, d, side)
      const scale = lerp(0.617, 1.313, r()) * (0.803 + 0.272 * height)
      pos.y -= 0.079 * scale
      const color = C(0xeed696)
        .lerp(C(0xd3ebdb), 0.836 * r())
        .multiplyScalar(0.96 + 0.422 * r())
      const id = 'saguaro' + Math.floor(r() * varieties.length)
      add(id, pos, [0.031 * signed(r), r() * TAU, 0.032 * signed(r), 'YXZ'], scale, color)
    }
    for (let j = 0; j < (heat ? 14 : 9); j++) {
      const s = base + width * r()
      if (coveAt(s) || landform(s).desert < 0.214) continue
      const d = 0.259 + 5.911 * r() ** 3
      if (side < 0 && d > 1.17 && landform(s).shelf < 0.84) continue
      const p = terrainContact(s, d, side)
      const size = lerp(0.37, 1.216, r()) * Math.min(1, 0.792 + d * 0.287)
      p.y -= 0.033 * size
      const color = C(0xdce4b3)
        .lerp(C(0xffd092), 0.621 * r())
        .multiplyScalar(1.243)
      add('agave', p, [0.128 * signed(r), TAU * r(), 0.088 * signed(r), 'YXZ'], size, color)
    }
  }
}
export function scrub(parent) {
  let bank,
    last = -1
  function update(s, pose, camera, height) {
    if (routeAt(s.d + 296).region !== 3 && routeAt(s.d - 296).region !== 3) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) bank = grove(parent, 'Sonoran scrub', nursery())
    bank.root.visible = true
    const tile = Math.floor(s.d / width)
    if (tile !== last) {
      last = tile
      bank.reset()
      for (let j = -9; j <= 9; j++) bank.collect(tile + j, (add) => succulentBed(tile + j, add))
    }
    bank.show(camera, height, pose.origin)
  }
  return {
    update,
    get bank() {
      return bank
    },
  }
}
