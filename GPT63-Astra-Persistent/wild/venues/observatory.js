// The observatory rotates as a rigid dome with a continuous open slot.
// The tube follows elevation bearings on the yoke. All three share the
// same azimuth. Even the central lens looks out through real geometry.
import { T, PI, TAU, axisX, axisY, V, C, lerp, smooth, seed, sin, cos, grid } from '../lib/space.js'
import { pbr, shadeHook } from '../lib/pbr.js'
import { grove } from '../coast/instances.js'
import { kit, surface, projected } from './kit.js'
import { cell } from './survey.js'
import { highSite } from './highcountry.js'

export const springLine = 8.313
export const vaultRadius = 7.228
export const mouth = 1.826
export const tubeRadius = 1.182
export const zenithLimit = 1.842
const floor = 6.917
const rubber = 0x181e25,
  cladding = 0xc1d3d3,
  railing = 0x455365,
  zinc = 0x8a999d,
  enamel = 0xf2ebcf,
  white = 0xe7edea,
  amber = 0xd29338,
  copper = 0xaf6845,
  blue = 0x23445c

// A circular ring with a hollow centre, oriented either along the optic
// axis or around the building.
function ring(k, c, at, radius, wire, vert = false) {
  k.shape(new T.TorusGeometry(radius, wire, 7, 84), c, at, [1, 1, 1], vert ? [PI * 0.5, 0, 0] : [0, 0, 0])
}
function coat(k, c, low, high, r, vert = false, n = 96) {
  const g = new T.CylinderGeometry(r, r, high - low, n, 1, true)
  k.shape(
    g,
    c,
    vert ? [0, 0.5 * (low + high), 0] : [0, 0, 0.5 * (low + high)],
    [1, 1, 1],
    vert ? [0, 0, 0] : [PI * 0.5, 0, 0],
  )
}
const polar = (a, r, y) => V(sin(a) * r, y, cos(a) * r)
export function pedestal() {
  const concrete = kit('Dome support and retaining wall')
  const balcony = kit('Weather deck')
  const cable = kit('Guard rails and ladder')
  const ports = kit('Instrument windows')
  const lights = kit('Air traffic beacons')
  const r = seed(1870415)
  concrete.post(0xaaa69b, [0, -18, 0], [0, 0.269, 0], 10.663, 9.873, 56)
  concrete.post(0xbababa, [0, 0.197, 0], [0, 1.687, 0], 8.911, 8.916, 56)
  coat(balcony, cladding, 1.383, floor + 0.017, 7.619, true)
  coat(balcony, rubber, floor, springLine - 0.233, 7.446, true)
  coat(balcony, white, floor - 0.227, floor + 0.06, 8.813, true)
  for (const y of [floor - 0.211, floor + 0.06]) {
    const deck = new T.RingGeometry(4.71, 8.813, 96)
    balcony.shape(deck, white, [0, y, 0], [1, 1, 1], [-PI * 0.5, 0, 0])
  }
  balcony.post(blue, [0, 1.214, 0], [0, 1.573, 0], 8.913, 8.913, 85)
  balcony.post(railing, [0, 4.273, 0], [0, 4.413, 0], 7.792, 7.792, 84)
  for (let j = 0; j < 48; j++) {
    const a = (TAU * j) / 48
    const bar = polar(a, 7.618, 4.184)
    balcony.box(j % 4 ? zinc : blue, bar.x, bar.y, bar.z, j % 4 ? 0.071 : 0.214, 5.259, 0.241, [0, a, 0])
    if (j % 3 !== 0) {
      const b = polar(a + 0.044, 7.628, 5.413)
      const c = polar(a + 0.044, 7.716, 5.413)
      balcony.box(blue, b.x, b.y, b.z, 0.721, 1.214, 0.124, [0, a + 0.044, 0])
      if (r() > 0.371)
        ports.box(C(0xf9bb79).lerp(C(0xaccce1), r()), c.x, c.y, c.z, 0.597, 1.017, 0.013, [0, a + 0.044, 0])
      cable.post(railing, polar(a - 0.004, 7.793, 5.447), polar(a + 0.092, 7.793, 5.447), 0.027)
    }
    cable.post(railing, polar(a, 8.629, floor + 0.028), polar(a, 8.629, floor + 1.111), 0.039)
    if (j % 12 === 0) {
      const lamp = polar(a, 8.628, floor + 1.19)
      lights.ball(0xfa1b06, lamp.x, lamp.y, lamp.z, 0.089, 0.127, 0.089)
    }
    if (j % 2) {
      const p = polar(a, 7.589, floor - 1.147)
      const q = polar(a, 8.654, floor - 0.286)
      cable.post(white, p, q, 0.077)
    }
  }
  for (const u of [0.386, 0.721, 1.061]) ring(cable, zinc, [0, floor + u, 0], 8.629, 0.026, true)
  for (const u of [1.617, 6.479, 7.83]) ring(balcony, rubber, [0, u, 0], 7.619, 0.041, true)
  for (const hand of [-1, 1]) {
    const x = hand * 0.44
    cable.post(enamel, [x, 0.21, 9.148], [x, floor + 1.224, 9.148], 0.047)
    for (const y of [1.128, 2.253, 3.431, 4.677, 5.733, floor])
      cable.post(railing, [x, y, 9.147], [x, y, 7.37], 0.051)
  }
  for (let i = 0; i < 23; i++)
    cable.post(amber, [-0.416, 0.423 + i * 0.286, 9.148], [0.416, 0.423 + i * 0.286, 9.148], 0.026)
  for (let i = 0; i < 7; i++)
    cable.wire(
      zinc,
      Array.from({ length: 11 }, (_, j) => {
        const a = (j / 10) * PI
        return V(0.54 * cos(a), 2.93 + 0.568 * i, 9.14 + 0.877 * sin(a))
      }),
      0.022,
      15,
      6,
    )
  balcony.box(railing, 5.157, 2.57, 5.107, 2.197, 2.863, 1.731, [0, 0.782, 0])
  balcony.box(zinc, 5.761, 2.507, 5.786, 1.983, 2.639, 0.083, [0, 0.782, 0])
  balcony.box(blue, 5.774, 3.811, 5.799, 2.527, 0.186, 1.366, [0, 0.782, 0])
  ports.box(enamel, 5.791, 3.558, 5.861, 0.466, 0.179, 0.093, [0, 0.782, 0])
  cable.post(rubber, [-8.637, 0.181, 1.414], [-8.637, 8.643, 1.414], 0.084, 0.041)
  cable.post(zinc, [-8.637, 8.639, 1.414], [-8.637, 12.117, 1.414], 0.038, 0.019)
  lights.ball(0xff2814, -8.637, 12.127, 1.414, 0.086, 0.123, 0.086)
  return {
    plinth: projected(concrete.build(), 5.2),
    drum: balcony.build(),
    rails: cable.build(),
    ports: ports.build(),
    beacons: lights.build(),
  }
}

export function arcPoint(x, angle, offset = 0) {
  const dist = Math.sqrt(Math.max(0, (vaultRadius + offset) ** 2 - x * x))
  return V(x, dist * sin(angle), dist * cos(angle))
}
export function dome() {
  const shell = kit('Stainless steel rotating dome')
  const seams = kit('Sliding shutter and tracks')
  const ma = kit('Azimuth assembly')
  const trim = kit('Dome cables and vents')
  const lights = kit('Slit lights')
  const section = (lo, hi, start, end, tint, offset = 0, cols = 24) => {
    const g = grid((u, v) => arcPoint(lerp(lo, hi, u), lerp(start, end, v), offset), cols, 79)
    shell.shape(g, tint)
  }
  for (const side of [-1, 1]) {
    const n = 13
    const at = (i) => side * (mouth + (vaultRadius - mouth) * sin((i / n) * PI * 0.5))
    for (let j = 0; j < n; j++) {
      const lo = at(j)
      section(lo, at(j + 1), 0, PI, j % 2 ? white : cladding, 0, 3)
      const points = Array.from({ length: 45 }, (_, m) => arcPoint(lo, (PI * m) / 44, 0.027))
      seams.wire(j === 0 ? rubber : zinc, points, j === 0 ? 0.119 : 0.03, 69, 5)
    }
    for (const edge of [mouth + 0.053, mouth + 0.438]) {
      const path = Array.from({ length: 42 }, (_, m) => arcPoint(side * edge, (m / 41) * 2.831, 0.122))
      seams.wire(railing, path, 0.086, 58, 8)
    }
    const slot = Array.from({ length: 43 }, (_, m) =>
      arcPoint(side * (mouth + 0.226), 0.071 + (m / 42) * 1.816, 0.231),
    )
    seams.wire(enamel, slot, 0.109, 47, 8)
    for (let j = 0; j < 12; j++) {
      const a = arcPoint(side * (mouth + 0.227), 0.271 + j * 0.129, 0.334)
      trim.post(blue, a.clone().add(V(-0.273, 0, 0)), a.clone().add(V(0.273, 0, 0)), 0.063)
    }
    ma.post(blue, [side * 1.439, -3.73, 0], [side * 1.439, 0.451, 0], 0.258, 0.218, 12)
    ma.post(zinc, [side * 0.742, 0.113, 0], [side * 1.592, 0.113, 0], 0.383, 0.383, 24)
    ma.post(white, [side * 1.641, 0.113, 0], [side * 1.772, 0.113, 0], 0.274, 0.226, 24)
    const p = arcPoint(side * mouth, 0.164, 0.173)
    lights.ball(0xff370e, p.x, p.y, p.z, 0.094)
  }
  section(-mouth, mouth, 0, 0.116, cladding)
  section(-mouth, mouth, zenithLimit, PI, zinc)
  section(-mouth - 0.412, mouth + 0.412, zenithLimit + 0.071, PI - 0.19, white, 0.144)
  for (let i = 0; i < 21; i++) {
    const a = zenithLimit + 0.119 + 0.038 * i
    trim.wire(
      i === 0 ? rubber : railing,
      Array.from({ length: 13 }, (_, j) => arcPoint((j - 6) * 0.367, a, 0.173)),
      0.023,
      18,
      6,
    )
  }
  ring(seams, rubber, [0, 0, 0], vaultRadius, 0.171, true)
  ring(seams, zinc, [0, 0.173, 0], vaultRadius, 0.071, true)
  coat(shell, cladding, -0.363, 0.024, vaultRadius, true)
  ma.post(blue, [0, -3.93, 0], [0, -3.611, 0], 1.742, 1.742, 48)
  return {
    shell: shell.build(),
    seams: seams.build(),
    yoke: ma.build(),
    vents: trim.build(),
    indicator: lights.build(),
  }
}

export function refractor() {
  const tube = kit('Optical axis, baffles and retaining rings')
  const detail = kit('Instrument cradle')
  const glass = kit('Front element')
  const aft = -2.643,
    nose = 10.267
  coat(tube, enamel, aft, nose, tubeRadius)
  coat(tube, rubber, 8.871, nose + 0.104, tubeRadius * 0.958)
  tube.post(railing, [0, 0, aft - 0.239], [0, 0, aft], 0.929, tubeRadius, 48)
  tube.post(blue, [0, 0, aft - 0.667], [0, 0, aft - 0.217], 0.456, 0.692, 32)
  for (const z of [aft, 0.179, 1.337, 4.011, 6.672, 9.706, nose])
    ring(tube, z > nose - 0.133 ? rubber : blue, [0, 0, z], tubeRadius, 0.072)
  for (let i = 0; i < 6; i++) {
    const z = 9.022 + i * 0.21
    ring(detail, ironLens, [0, 0, z], tubeRadius * 0.933, 0.031)
  }
  tube.post(rubber, [0, 0, 8.717], [0, 0, 8.912], tubeRadius, tubeRadius, 72)
  const lens = grid(
    (u, v) => {
      const d = 1.104 * v
      const t = TAU * u
      return V(d * cos(t), d * sin(t), 8.971 + 0.166 * (1 - v * v))
    },
    72,
    21,
    { wrapU: true, flip: true },
  )
  glass.shape(lens, 0x436f81)
  for (let j = 0; j < 24; j++) {
    const a = (j * TAU) / 24
    const x = tubeRadius * cos(a),
      y = tubeRadius * sin(a)
    detail.post(copper, [x, y, nose + 0.063], [x, y, nose + 0.103], 0.022)
    if (j % 4 === 0) detail.post(zinc, [x, y, -1.434], [x, y, 0.913], 0.068)
  }
  for (const hand of [-1, 1]) {
    detail.post(zinc, [hand * 0.81, -0.717, 5.67], [hand * 0.843, -0.716, 9.79], 0.053)
    detail.post(rubber, [hand * 0.83, -0.581, 5.617], [hand * 0.838, -0.641, 9.941], 0.033)
    detail.post(white, [hand * 0.667, 0.43, 6.36], [hand * 1.231, 0.783, 6.561], 0.091)
    detail.post(white, [hand * 1.238, 0.798, 5.331], [hand * 1.238, 0.798, 8.381], 0.098)
    detail.post(blue, [hand * 1.238, 0.798, 8.381], [hand * 1.238, 0.798, 8.51], 0.112)
  }
  return { barrel: tube.build(), relays: detail.build(), objective: glass.build() }
}
const ironLens = 0x34454b

export function observatoryPose(site, clock) {
  const offset = site.seed * 0.01277
  // Gentle sidereal sweep, with periodic adjustments of the tracking drive.
  const azimuth = site.yaw + 0.659 * sin(0.0727 * clock + offset) + 0.096 * cos(0.54 * offset)
  const pitch = 0.743 + 0.201 * cos(0.05761 * clock + offset) + 0.039 * sin(0.301 * clock)
  const roof = new T.Quaternion().setFromAxisAngle(axisY, azimuth)
  const axis = roof.clone().multiply(new T.Quaternion().setFromAxisAngle(axisX, -pitch))
  const spring = site.base.clone().addScaledVector(axisY, site.scale * springLine)
  const lens = spring.clone().addScaledVector(axisY, site.scale * 0.113)
  return { pitch, azimuth, roof, axis, spring, lens }
}
export function instruments() {
  const shiny = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.476,
    roughness: 0.347,
    side: T.DoubleSide,
  })
  const painted = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.743,
    metalness: 0.171,
    side: T.DoubleSide,
  })
  const star = new T.MeshStandardMaterial({
    emissive: 0xf51605,
    emissiveIntensity: 2.814,
    roughness: 0.323,
    color: 0xc72a08,
  })
  const warm = new T.MeshStandardMaterial({
    vertexColors: true,
    emissive: 0xfebb72,
    emissiveIntensity: 0.943,
    roughness: 0.22,
  })
  shadeHook(warm, 'room-temperature', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance*=diffuseColor.rgb;
   `,
    )
  })
  const granite = pbr('masonry/medieval_blocks_03', { vertexColors: true, roughness: 0.823 })
  const crystal = new T.MeshPhysicalMaterial({
    color: 0x4a7d91,
    metalness: 0.63,
    roughness: 0.076,
    clearcoat: 1,
    clearcoatRoughness: 0.056,
    iridescence: 0.41,
    iridescenceIOR: 1.43,
    side: T.DoubleSide,
  })
  const palette = {}
  const add = (key, g, m, distance, casts = true) => {
    palette[key] = surface(g, m, { far: distance, receive: true, penumbra: casts })
  }
  const shell = dome(),
    mount = pedestal(),
    optic = refractor()
  add('basement', mount.plinth, granite, 692)
  add('drum', mount.drum, painted, 666)
  add('gallery', mount.rails, shiny, 272, false)
  add('office', mount.ports, warm, 566, false)
  add('aviation', mount.beacons, star, 438, false)
  add('vault', shell.shell, shiny, 693)
  add('drive', shell.yoke, painted, 251, false)
  add('slot', shell.seams, painted, 533)
  add('precise', shell.vents, painted, 182, false)
  add('beacon', shell.indicator, star, 246, false)
  add('telescope', optic.barrel, painted, 593)
  add('finder', optic.relays, shiny, 287, false)
  add('lens', optic.objective, crystal, 363, false)
  return { palette, star, warm }
}
export function observatories(parent) {
  let bank,
    workshop,
    last = NaN,
    sites = []
  function update(s, pose, camera, h, spec) {
    const k = cell(s.d)
    if (k !== last) {
      last = k
      sites = []
      for (let j = k - 3; j <= k + 3; j++) {
        const site = highSite(j)
        if (site?.kind === 'scope') sites.push(site)
      }
    }
    if (!sites.length) {
      if (bank) bank.root.visible = false
      return
    }
    if (!bank) {
      workshop = instruments()
      bank = grove(parent, 'Survey observatories', workshop.palette)
    }
    bank.root.visible = true
    bank.reset()
    const night = 1 - smooth(0.421, 3.4, spec?.strength ?? 3.4)
    const flash = 0.07 + 0.93 * smooth(0.37, 0.978, cos(TAU * 0.613 * s.clock))
    workshop.star.emissiveIntensity = flash * (2.381 + 6.113 * night)
    workshop.warm.emissiveIntensity = lerp(0.116, 1.911, night)
    for (const site of sites) {
      const { roof, spring, axis, lens } = observatoryPose(site, s.clock)
      const { base, turn, scale } = site
      for (const part of ['basement', 'drum', 'gallery', 'office', 'aviation'])
        bank.add(part, base, turn, scale)
      for (const part of ['vault', 'slot', 'drive', 'precise', 'beacon']) bank.add(part, spring, roof, scale)
      for (const part of ['telescope', 'finder', 'lens']) bank.add(part, lens, axis, scale)
    }
    bank.show(camera, h, pose.origin)
  }
  return {
    get bank() {
      return bank
    },
    update,
  }
}
