import { T, group, egg, rod, box, tube, loft, mesh, ring, link } from '../shape.js'
import { batch, round, cone } from '../scenery.js'
import { model } from '../pilots.js'
import { cream, navy, honey, pass, sea, phase, tau, particles, gaze, rainbow, contact } from './props.js'
const wood = 0x794120,
  coral = 0xf74e20,
  leaf = [0x8f2119, 0xd73721, 0xed6c25, 0xffaa0d]
function maple(x, c) {
  const shape = new T.Shape()
  const pts = [
    [0, 1.782],
    [0.26, 1.087],
    [0.62, 1.33],
    [0.497, 0.458],
    [1.067, 0.991],
    [1.03, 0.531],
    [1.71, 0.621],
    [1.45, 0.161],
    [1.712, -0.096],
    [0.817, -0.496],
    [1.21, -0.724],
    [0.79, -0.843],
    [0.892, -1.318],
    [0.173, -0.913],
    [0.126, -0.967],
  ]
  shape.moveTo(0, 1.782)
  for (const [u, v] of pts.slice(1)) shape.lineTo(u, v)
  for (const [u, v] of pts.toReversed()) shape.lineTo(-u, v)
  shape.closePath()
  mesh(
    x,
    new T.ExtrudeGeometry(shape, {
      depth: 0.085,
      bevelThickness: 0.043,
      bevelSize: 0.023,
      bevelSegments: 2,
    }),
    c,
  )
  const vein = 0xffcc43
  rod(x, vein, [0, -1.383, 0.133], [0, 1.42, 0.133], 0.036)
  for (const s of [-1, 1])
    for (const [dx, dy] of [
      [1.387, 0.41],
      [0.939, 0.763],
      [0.709, -0.938],
    ])
      rod(x, vein, [0, -0.634, 0.133], [dx * s, dy, 0.133], 0.029)
}
export function ferry(root) {
  const boats = Array.from({ length: 3 }, (_, j) => {
    const g = group(root),
      boat = group(g)
    const hull = [
      [-2.79, 0.793, 0, 0.031, 0.061],
      [-2.433, 0.351, 0, 0.176, 0.317],
      [-1.358, 0.056, 0, 0.45, 0.635],
      [0.433, 0.007, 0, 0.414, 0.815],
      [1.74, 0.131, 0, 0.386, 0.543],
      [2.518, 0.552, 0, 0.186, 0.302],
      [2.826, 0.939, 0, 0.053, 0.033],
    ]
    loft(boat, wood, hull)
    loft(
      boat,
      honey,
      hull.map(([x, y, z, r, w]) => [x, y + 0.303 * r, z, 0.286 * r, w * 1.052]),
    )
    for (let i = -2; i <= 2; i++) box(boat, 0xc5883f, i * 0.701, 0.413, 0, 0.221, 0.154, 1.184)
    rod(boat, wood, [-0.479, 0.293, 0], [-0.479, 4.136, 0], 0.07)
    rod(boat, 0xb37c2c, [-0.479, 4.136, 0], [2.48, 0.633, 0], 0.018)
    const sail = group(boat, -0.501, 2.794, 0)
    maple(sail, [coral, 0xffad1b, 0xe62e25][j])
    sail.rotation.y = 0.428
    batch(boat)
    const squirrel = model(g, [4, 3, 1][j], false)
    squirrel.position.set(1.206, 0.469, 0.121)
    squirrel.scale.setScalar(1.147)
    squirrel.rotation.y = -0.671
    const wheels = [-1, 1].map((s) => {
      const f = group(g, -1.313, 0.407, s * 0.722)
      for (const z of [-0.227, 0.227]) ring(f, wood, 0, 0, z, 0.711, 0.073)
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10
        rod(f, 0xa76223, [0, 0, 0], [0.757 * Math.cos(a), 0.757 * Math.sin(a), 0], 0.047)
        box(f, honey, 0.66 * Math.cos(a), 0.66 * Math.sin(a), 0, 0.253, 0.071, 0.536).rotation.z = a
      }
      round(f, wood, 0, 0, 0, 0.211, 0.211, 0.283)
      batch(f)
      return f
    })
    return { g, wheels }
  })
  const foam = particles(root, 303, [cream, 0x83f5fc])
  return (t, act) => {
    boats.forEach(({ g, wheels }, j) => {
      const x = pass(t, 49) - 8.319 + (j === 0 ? 1.038 * Math.sin(0.469 * t) : 1.259 * (t - 12 * j) + 3.55)
      const z = -7.504 - j * 4.416 + 0.417 * Math.sin(t * 0.812 + j)
      g.position.set(x, sea + 0.248 + 0.093 * Math.sin(t * 1.166 + j), z)
      g.rotation.set(
        0.069 * Math.sin(t * 1.07),
        -0.203 + 0.1 * Math.cos(t * 0.356 + j),
        0.037 + 0.052 * Math.sin(t * 1.629),
      )
      g.scale.setScalar(j === 0 ? 1.394 : 1.066)
      wheels.forEach((w) => (w.rotation.z = -t * (3.468 + act * 0.41)))
      for (let i = 0; i < 101; i++) {
        const u = phase(i * 0.776 + t * 1.278)
        const w = 0.132 * Math.sin(u * Math.PI)
        foam.put(
          j * 101 + i,
          x - 1.465 - 4.797 * u,
          sea + 0.069 + Math.sin(u * Math.PI) * phase(i * 0.477) * 0.351,
          z + Math.sin(i * 2.4) * (1.09 + 0.913 * u),
          w * 1.48,
          w * 0.478,
          w,
        )
      }
    })
    foam.done()
  }
}
function stag(g, male) {
  const fur = male ? 0xae5c28 : 0xd16b2a
  const body = group(g)
  egg(body, fur, 0, 1.815, 0, 1.182, 0.49, 0.51)
  egg(body, cream, 0.229, 1.563, 0, 0.808, 0.274, 0.47)
  egg(body, fur, 0.889, 2.256, 0, 0.362, 0.933, 0.386, -0.391)
  egg(body, cream, 1.144, 2.16, 0, 0.181, 0.662, 0.267, -0.391)
  egg(body, cream, -1.063, 2.01, 0, 0.372, 0.175, 0.246, -0.576)
  for (let s of [-1, 1])
    for (let j = 0; j < 12; j++) {
      const x = phase(j * 0.614) * 1.29 - 0.85
      const y = 0.085 + 0.219 * phase(j * 0.149)
      round(
        body,
        cream,
        x,
        1.815 + y,
        s * (0.51 * Math.sqrt(1 - (x / 1.182) ** 2 - (y / 0.49) ** 2)),
        0.051,
        0.04,
        0.042,
      )
    }
  batch(body)
  const h = group(g, 1.162, 2.935)
  egg(h, fur, 0.094, 0, 0, 0.436, 0.428, 0.357)
  egg(h, 0xe9af73, 0.426, -0.139, 0, 0.419, 0.212, 0.254, -0.23)
  round(h, navy, 0.785, -0.182, 0, 0.155, 0.121, 0.184)
  gaze(h, 0.298, 0.056, 0.309, 0.652)
  for (const s of [-1, 1]) {
    const ear = group(h, -0.097, 0.253, 0.251 * s)
    ear.rotation.x = s * 0.871
    egg(ear, fur, 0, 0.216, 0, 0.157, 0.361, 0.155, 0.34)
    round(ear, 0xef9e80, 0.077, 0.253, 0, 0.065, 0.244, 0.089, 0.364)
    if (!male) continue
    const stem = 0.201 * s
    tube(
      h,
      wood,
      [
        [0.07, 0.329, stem],
        [-0.064, 0.735, stem * 1.47],
        [-0.369, 1.012, stem * 1.996],
        [-0.729, 1.145, stem * 2.457],
        [-1.104, 1.565, stem * 2.398],
      ],
      0.063,
    )
    for (let j = 0; j < 3; j++)
      rod(
        h,
        wood,
        [-0.198 - j * 0.303, 0.873 + j * 0.159, stem * (1.694 + 0.351 * j)],
        [-j * 0.316, 1.41 + j * 0.14, stem * (1.564 + j * 0.343)],
        0.049,
      )
  }
  batch(h)
  const legs = []
  for (const a of [-1, 1])
    for (const s of [-1, 1]) {
      const thigh = cone(g, fur, 0, 0, 0, 0.66, 1, 1)
      const shin = cone(g, fur, 0, 0, 0, 0.841, 1, 1)
      const foot = round(g, wood, 0, 0, 0, 0.112, 0.108, 0.106)
      const joint = round(g, fur, 0, 0, 0, 0.114, 0.107, 0.115)
      legs.push({ a, s, thigh, shin, foot, joint })
    }
  return (t) => {
    const u = t * 5.926
    const rise = 0.211 * Math.cos(u) + 0.089
    body.position.y = rise
    body.rotation.z = 0.069 * Math.cos(u - 0.819)
    h.position.y = 2.935 + rise + 0.072 * Math.sin(u)
    h.rotation.set(0, -0.329 + 0.238 * Math.sin(t * 1.327), 0.147 * Math.cos(u - 0.94))
    for (const { a, s, thigh, shin, foot, joint } of legs) {
      const q = u + (s > 0 ? 0.159 : -0.159) + (a < 0 ? Math.PI : 0)
      const hip = [0.772 * a, 1.809 + rise, 0.276 * s]
      const toe = [0.827 * a + 0.761 * Math.cos(q), 0.13 + 0.364 * (1 + Math.sin(q)), 0.29 * s]
      const dx = toe[0] - hip[0],
        dy = toe[1] - hip[1],
        len = Math.hypot(dx, dy)
      const l = (-a * Math.sqrt(Math.max(0.092, 1.08 ** 2 - 0.25 * len ** 2))) / len
      const mid = [hip[0] + dx * 0.5 - dy * l, hip[1] + dy * 0.5 + dx * l, s * 0.297]
      link(thigh, hip, mid, 0.164)
      link(shin, mid, toe, 0.077)
      joint.position.set(...mid)
      foot.position.set(...toe)
    }
  }
}
export function deer(root) {
  const trail = group(root)
  box(trail, 0x8d5131, 63, -0.827, 0, 126, 0.974, 8.581)
  box(trail, 0xffad37, 63, -0.296, 0, 126, 0.152, 8.711)
  for (let i = 0; i < 39; i++) {
    const x = 3.137 * i,
      z = -4.291 + Math.sin(i * 0.74) * 1.061
    rod(trail, wood, [x, -0.191, z], [x, 3.1, z], 0.126)
    const crown = 3.954 + 1.244 * Math.sin(i * 2.41)
    const oak = group(trail, x, 0, z)
    round(oak, leaf[i % 4], 0, crown, 0, 1.577, 1.743, 1.269)
    for (const side of [-1, 1]) {
      rod(oak, wood, [0, 1.472, 0], [side * 0.946, crown - 0.229, 0.46], 0.077)
      round(
        oak,
        leaf[(i + (side > 0 ? 1 : 0)) % 4],
        side * 1.072,
        crown - 0.512,
        0.463 * 0.72,
        1.086,
        1.168,
        0.952,
      )
      for (let b = 0; b < 4; b++) {
        const a = phase(b * 0.866 + i * 0.529)
        round(
          oak,
          leaf[(i + b) % 4],
          side * (0.803 + a),
          crown - 0.65 + 0.871 * Math.sin(b),
          1.163,
          0.39,
          0.366,
          0.33,
        )
      }
    }
    if (i % 3 === 1) {
      for (const side of [-1, 1]) {
        cone(trail, cream, x + side * 0.317, 0.065, -2.758, 0.078, 0.138, 0.547, 8)
        round(trail, 0xff4d28, x + side * 0.317, 0.384, -2.758, 0.325, 0.164, 0.239)
      }
    }
    for (let j = 0; j < 4; j++)
      round(
        trail,
        leaf[(i + j) % 4],
        x + j * 0.876,
        -0.041,
        4.186,
        0.63 + 0.2 * Math.cos(j),
        0.236 + 0.12 * phase(i * 0.47 + j * 0.41),
        0.553,
      )
  }
  batch(trail)
  const herd = Array.from({ length: 4 }, (_, i) => {
    const g = group(root)
    const run = stag(g, i === 0 || i === 3)
    contact(g, 0, 0, 0, 4.616, 2.018)
    return { g, run }
  })
  return (t, act) => {
    const start = 13 - 4.97 * t
    trail.position.set(start, 0, -10.705)
    herd.forEach(({ g, run }, i) => {
      const x =
        -8.609 +
        1.914 * Math.cos(t * 0.31 + act) +
        i * (-5.75 + 1.139 * Math.cos(t * 0.422)) +
        0.656 * (t - 16)
      g.visible = x > start + 1.7 && x < start + 124.4
      const k = Math.max(0, Math.min(1, (x - start - 1.7) / 3, (start + 124.4 - x) / 3))
      g.position.set(x, -0.207, -8.471 - i * 0.727 + Math.sin(t * 0.506 + i) * 0.673)
      g.scale.setScalar((i === 0 ? 1.182 : 0.725 + 0.159 * (i % 2)) * k)
      g.rotation.y = -0.057 + 0.123 * Math.cos(i + t * 0.67)
      run(t * (1 + act * 0.11) + i)
    })
  }
}
export function falls(root) {
  const bluff = group(root)
  const stone = new T.DodecahedronGeometry(1)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const x = side * (3.496 + phase(i * 0.46) * 5.075)
      const h = 7.482 - 0.391 * Math.abs(x) + 0.451 * Math.cos(i)
      mesh(
        bluff,
        stone,
        [0x996151, 0x804833, 0xc49762][i % 3],
        x,
        0.677,
        -2.277 + 4.51 * phase(i * 0.714),
      ).scale.set(1.074, h, 1.287)
      if (i % 3 === 0)
        round(bluff, leaf[i % 4], x, 0.884 + h, -0.142 + 0.55 * Math.sin(i), 1.157, 1.23, 0.966)
    }
  }
  box(bluff, 0x734d45, 0, 2.116, -2.92, 9.364, 7.723, 0.896)
  const arch = (x) => 1.574 + 0.046 * x * x
  for (let i = -11; i <= 11; i++) {
    const x = i * 0.428
    box(bluff, wood, x, arch(x), 2.927, 0.409, 0.107, 0.973).rotation.z = 0.092 * x
    for (let s of [-1, 1]) {
      const z = 2.927 + s * 0.424
      rod(bluff, wood, [x, arch(x), z], [x, arch(x) + 0.874, z], 0.031)
      rod(bluff, 0xe3a762, [x, arch(x) + 0.874, z], [x + 0.428, arch(x + 0.428) + 0.874, z], 0.046)
    }
  }
  batch(bluff)
  const water = particles(
    root,
    696,
    [0x70def9, 0xaae9f3, 0xffffff, 0x43bbde],
    new T.SphereGeometry(1, 7, 4),
  )
  const spray = particles(root, 208, [cream, 0xd4ffff, 0x8ee9ff], new T.SphereGeometry(1, 8, 5))
  const archGlow = group(root)
  const bow = rainbow(archGlow, 0, sea + 0.1, 0, 5.05)
  return (t, act) => {
    const x = 19.31 - 1.702 * t
    bluff.position.set(x, 0, -11.338)
    archGlow.position.set(x, 0, -7.453)
    bow(0.48 + 0.153 * Math.sin(1.36 * t + act))
    for (let j = 0; j < 696; j++) {
      const u = phase(t * 0.627 + j * 0.14355)
      const d = phase(j * 0.5177) * 2 - 1
      const y = 6.11 - 7.515 * u * u
      const r = 0.076 + phase(j * 0.27) * 0.121
      water.put(
        j,
        x + 3.316 * d,
        y,
        -13.504 + u * 3.413 + phase(j * 0.89) * 0.437,
        r,
        0.121 + u * 0.967,
        r,
        0,
        0,
        -Math.atan2(0.26, u + 0.041),
      )
    }
    water.done()
    for (let j = 0; j < 208; j++) {
      const u = phase(0.67 * t + j * 0.7354)
      const r = 0.295 * Math.sin(Math.PI * u)
      spray.put(
        j,
        x + 4.179 * Math.sin(2.4 * j),
        sea + 0.087 + 0.975 * u,
        -10.343 + 1.574 * Math.sin(0.672 * j) + u,
        r * 1.377,
        r,
        r,
      )
    }
    spray.done()
  }
}
