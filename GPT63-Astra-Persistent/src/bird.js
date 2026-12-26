import { flightWings } from './flight/wings.js'
import { T, group, egg, rod, ring, loft, mesh, link } from './shape.js'
import { crank } from './bike.js'
const snow = 0xfff9e9,
  cream = 0xffefcf,
  orange = 0xff8b13,
  red = 0xf4371e,
  navy = 0x172c48,
  gold = 0xffbc35
function streamer(parent, y, z, len, width, offset) {
  const geo = new T.PlaneGeometry(1, 1, 36, 4),
    pos = geo.attributes.position
  const silk = new T.MeshStandardMaterial({ color: red, side: T.DoubleSide, roughness: 0.82 })
  mesh(parent, geo, silk)
  return (t) => {
    for (let i = 0; i < pos.count; i++) {
      let u = (i % 37) / 36,
        v = Math.floor(i / 37) / 4 - 0.5
      let wave = Math.sin(8 * u - 5 * t + offset)
      pos.setXYZ(
        i,
        -0.58 - u * len + Math.max(0, u - 0.91) * 2 * (0.5 - Math.abs(v)),
        y + v * width + u * (0.18 * wave + offset * 0.13) + 0.1 * Math.sin(u * 4),
        z + u * 0.1 * Math.cos(9 * u - 5 * t) + 0.12 * v * wave + 0.046 * (1 - 4 * v * v),
      )
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
function face(p) {
  const head = group(p, 0.035, 3.9)
  egg(head, snow, 0, 0, 0, 0.69, 0.68, 0.62)
  for (let i = 0; i < 3; i++)
    egg(
      head,
      snow,
      -0.39 + i * 0.12,
      0.46 + i * 0.06,
      (i - 1) * 0.13,
      0.39 - i * 0.045,
      0.108,
      0.117,
      -0.4 - i * 0.14,
    )
  // Underslung expandable pouch and a separate hooked upper mandible
  const jaw = group(head, 0.38, -0.035, 0)
  const pouched = loft(jaw, 0xff9824, [
    [0.22, -0.19, 0, 0.001, 0.001],
    [0.42, -0.256, 0, 0.276, 0.45],
    [0.84, -0.35, 0, 0.372, 0.409],
    [1.26, -0.326, 0, 0.327, 0.324],
    [1.74, -0.218, 0, 0.17, 0.202],
    [2, -0.14, 0, 0.078, 0.089],
    [2.056, -0.14, 0, 0, 0],
  ])
  pouched.position.set(-0.38, 0.035, 0)
  const lip = loft(jaw, 0x91391d, [
    [0.33, 0, 0, 0, 0],
    [0.49, -0.036, 0, 0.037, 0.46],
    [0.94, -0.067, 0, 0.026, 0.412],
    [1.56, -0.086, 0, 0.022, 0.274],
    [2.05, -0.103, 0, 0.022, 0.09],
    [2.09, -0.1, 0, 0, 0],
  ])
  lip.position.copy(pouched.position)
  loft(head, gold, [
    [0.31, 0.014, 0, 0, 0],
    [0.495, 0.067, 0, 0.127, 0.469],
    [0.725, 0.082, 0, 0.133, 0.461],
    [1.21, 0.044, 0, 0.106, 0.359],
    [1.875, -0.003, 0, 0.089, 0.177],
    [2.039, -0.053, 0, 0.103, 0.111],
    [2.113, -0.124, 0, 0.088, 0.064],
    [2.143, -0.186, 0, 0, 0],
  ])
  const eyes = []
  for (const s of [-1, 1]) {
    egg(head, 0xb85b19, 0.835, 0.113, 0.442 * s, 0.068, 0.017, 0.011, -0.06)
    egg(head, cream, 0.23, -0.109, 0.525 * s, 0.214, 0.17, 0.06, 0.15)
    egg(head, 0xffab62, 0.2, -0.13, 0.582 * s, 0.086, 0.035, 0.008, 0.12)
    const eye = group(head, 0.332, 0.111, 0.53 * s)
    eye.rotation.y = 0.42 * s
    egg(eye, 0x232235, 0, 0, 0, 0.085, 0.116, 0.043)
    egg(eye, new T.MeshBasicMaterial({ color: 0xffffff }), 0.023, 0.046, 0.041 * s, 0.026, 0.029, 0.01)
    eyes.push(eye)
    egg(head, navy, 0.279, 0.289, 0.49 * s, 0.089, 0.024, 0.026, 0.18)
  }
  // Vintage flight goggles pushed up above the eyes
  const band = group(head, 0, 0.276, 0)
  band.rotation.z = 0.265
  for (let i = -2; i <= 2; i++) {
    const strap = ring(band, 0x693728, 0, i * 0.026, 0, 0.602, 0.025)
    strap.rotation.x = Math.PI / 2
    strap.scale.set(1.11, 0.99, 1)
  }
  for (const s of [-1, 1]) {
    const lens = group(band, 0.555, 0, 0.287 * s)
    lens.rotation.order = 'YXZ'
    lens.rotation.y = s === 1 ? 1.04 : 2.1
    lens.rotation.x = -0.37
    egg(lens, navy, 0, 0, 0, 0.265, 0.257, 0.092)
    ring(lens, 0xf7ab39, 0, 0, 0.065, 0.213, 0.032)
    egg(
      lens,
      new T.MeshStandardMaterial({ color: 0x097e98, metalness: 0.28, roughness: 0.18 }),
      0,
      0,
      0.071,
      0.202,
      0.202,
      0.067,
    )
    egg(lens, 0x96ede9, -0.062, 0.075, 0.129, 0.079, 0.018, 0.008, 0.58)
    egg(lens, 0xe3ffff, 0.032, 0.119, 0.124, 0.024, 0.013, 0.008, 0.58)
    egg(band, 0xf8af38, 0.129, 0, s * 0.582, 0.04, 0.04, 0.015)
  }
  return (t, a, nod) => {
    jaw.rotation.z = -nod * 0.159
    head.rotation.z = 0.18 * nod + 0.028 * Math.sin(a * 2) + 0.025 * Math.sin(t * 2)
    head.rotation.y = 0.15 * Math.sin(0.93 * t) + 0.24 * Math.pow(Math.max(0, Math.sin(t * 0.68)), 6)
    eyes.forEach((e) => (e.scale.y = 1 - 0.958 * Math.pow(Math.max(0, Math.cos(t * 1.82 + 2)), 95)))
  }
}
export function pelican(scene) {
  const p = group(scene),
    legs = [],
    shoulders = []
  for (const s of [-1, 1]) {
    const top = rod(scene, orange, [0, 0, 0], [0, 1, 0], 0.085)
    const lower = rod(scene, orange, [0, 0, 0], [0, 1, 0], 0.069)
    const knee = egg(scene, orange, 0, 0, 0, 0.091, 0.096, 0.089)
    const foot = group(scene)
    egg(foot, orange, 0.062, 0.084, 0, 0.247, 0.067, 0.132, -0.08)
    for (let j = -1; j < 2; j++) {
      const toe = egg(foot, orange, 0.179, 0.066, j * 0.085, 0.17, 0.052, 0.061, -0.08)
      toe.rotation.y = -0.255 * j
    }
    legs.push((a, bob) => {
      if (s < 0) a += Math.PI
      const x = -0.26 + crank * Math.cos(a),
        y = 0.76 + crank * Math.sin(a),
        z = 0.355 * s
      foot.position.set(x, y, z)
      foot.rotation.z = 0.12 * Math.cos(a)
      const hip = [-0.56, 2.23 + bob, z],
        ankle = [x - 0.045, y + 0.122, z]
      const dx = ankle[0] - hip[0],
        dy = ankle[1] - hip[1]
      const bend = Math.sqrt(Math.max(0, 0.94 ** 2 / (dx * dx + dy * dy) - 0.25))
      const mid = [hip[0] + 0.5 * dx - dy * bend, hip[1] + 0.5 * dy + dx * bend, z + 0.048 * s]
      knee.position.set(...mid)
      link(top, hip, mid, 0.085)
      link(lower, mid, ankle, 0.069)
    })
  }
  for (let i = -2; i <= 2; i++)
    egg(p, i % 2 ? navy : 0x294462, -1.46, 2.673, i * 0.12, 0.49 - 0.04 * Math.abs(i), 0.115, 0.124, -0.29)
  egg(p, snow, -0.579, 2.662, 0, 0.999, 0.736, 0.696, 0.09)
  egg(p, snow, -0.121, 3.076, 0, 0.55, 0.791, 0.537, -0.21)
  for (const s of [-1, 1]) {
    egg(p, cream, -0.46, 2.138, 0.358 * s, 0.337, 0.245, 0.265, 0.17)
    const pivot = group(p, -0.676, 2.644, 0.531 * s)
    const wing = group(pivot, 0.676, -2.644, -0.531 * s)
    shoulders.push(pivot)
    loft(wing, snow, [
      [-1.36, 2.63, s * 0.42, 0, 0],
      [-1.04, 2.714, s * 0.53, 0.25, 0.147],
      [-0.567, 2.709, s * 0.61, 0.365, 0.178],
      [-0.113, 2.534, s * 0.64, 0.274, 0.143],
      [0.34, 2.389, s * 0.56, 0.172, 0.115],
      [0.6, 2.287, s * 0.53, 0.012, 0.028],
    ])
    for (let j = 0; j < 4; j++)
      egg(
        wing,
        j === 3 ? 0x324965 : navy,
        0.536 - j * 0.081,
        2.299 - j * 0.038,
        s * (0.514 + 0.033 * j),
        0.47 - j * 0.031,
        0.094,
        0.089,
        -0.375 + j * 0.06,
      )
    for (let i = 0; i < 3; i++)
      egg(
        wing,
        i === 2 ? 0xf1e7d0 : snow,
        -0.043 - i * 0.118,
        2.59 - i * 0.083,
        s * 0.694,
        0.409,
        0.117,
        0.086,
        -0.402 + i * 0.04,
      )
  }
  const collar = group(p, -0.116, 3.287, 0)
  collar.rotation.z = -0.105
  for (let i = 0; i < 2; i++) {
    const r = ring(collar, i ? red : 0xdb2616, 0, i * 0.113, 0, 0.511, 0.119)
    r.rotation.x = Math.PI / 2
    r.scale.x = 1.052
  }
  egg(p, red, -0.7, 3.376, 0.218, 0.201, 0.173, 0.171)
  const tails = [streamer(p, 3.37, 0.22, 1.57, 0.223, 0.8), streamer(p, 3.316, 0.18, 1.27, 0.184, -1.3)]
  const look = face(p)
  let flying
  return (t, a, nod, flight) => {
    const spread = flight?.spread || 0
    if (spread && !flying) flying = flightWings(p)
    flying?.(flight?.t ?? 0, spread, flight?.roll ?? 0)
    p.position.y = 0.027 * Math.sin(2 * a)
    const wave = Math.pow(Math.max(0, Math.sin(t * 0.193 - 0.61)), 22)
    shoulders.forEach((joint, i) => {
      const greet = i ? wave * (1 - spread) : 0
      joint.visible = spread < 0.98
      joint.scale.x = 1 - 0.77 * spread
      joint.scale.y = 1 - 0.49 * spread
      joint.rotation.z = -p.position.y * 0.59 + greet * (0.416 + 0.107 * Math.sin(t * 11))
      joint.rotation.y = -greet * 0.683 + (i ? -1 : 1) * spread * 1.49
    })
    legs.forEach((fn) => fn(a, p.position.y))
    look(t, a, nod)
    tails.forEach((fn) => fn(t))
  }
}
