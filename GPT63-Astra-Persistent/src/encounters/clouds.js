import { T, group, egg, rod, box, ring, tube, loft, V } from '../shape.js'
import { batch, round, cone } from '../scenery.js'
import { model } from '../pilots.js'
import { cream, honey, coral, pass, phase, particles, gaze, tau, beat } from './props.js'
const jade = 0x1baca4,
  rose = 0xed5399,
  gold = 0xffca55,
  azure = 0x2675c2

function koi(parent, color) {
  const body = group(parent)
  const front = group(body)
  const ink = 0x1f3651
  const profile = [
    [-1.385, 0, 0, 0.133, 0.118],
    [-0.97, 0.064, 0, 0.359, 0.357],
    [-0.34, 0.107, 0, 0.626, 0.566],
    [0.387, 0.117, 0, 0.724, 0.623],
    [1.034, 0.067, 0, 0.626, 0.567],
    [1.463, 0, 0, 0.327, 0.355],
    [1.594, -0.029, 0, 0.036, 0.081],
  ]
  loft(front, cream, profile)
  for (const side of [-1, 1]) {
    const z = side
    for (const [x, y, rz, w, h] of [
      [-0.681, 0.112, 0.437, 0.368, 0.331],
      [0.217, 0.224, 0.567, 0.387, 0.397],
      [0.556, 0.359, 0.551, 0.218, 0.21],
      [1.008, 0.48, 0.332, 0.358, 0.26],
    ]) {
      round(front, color, x, y, z * rz, w, h, 0.079)
    }
    for (let j = 0; j < 8; j++) {
      const x = 0.046 - j * 0.112
      const y = 0.502 - j * 0.022
      round(front, color, x, y, 0, 0.14, 0.462 - j * 0.029, 0.071, 0.676)
    }
    for (let i = 0; i < 7; i++) {
      const x = -0.789 + i * 0.194
      const y = 0.162 + 0.238 * Math.sin(i * 2.09)
      round(front, gold, x, y, z * (0.636 - 0.27 * x * x), 0.04, 0.048, 0.036)
    }
    tube(
      front,
      gold,
      [
        [1.391, -0.076, z * 0.362],
        [1.71, -0.149, z * 0.547],
        [1.76, -0.391, z * 0.786],
        [1.594, -0.654, z * 0.844],
        [1.389, -0.598, z * 0.871],
      ],
      0.023,
    )
    tube(
      front,
      ink,
      [
        [1.308, -0.125, z * 0.457],
        [1.494, -0.096, z * 0.321],
        [1.582, -0.051, 0],
      ],
      0.016,
    )
  }
  egg(front, color, 1.024, 0.544, 0, 0.416, 0.182, 0.456, -0.25)
  gaze(front, 1.131, 0.119, 0.541, 0.87)
  batch(front)
  const fins = [-1, 1].map((side) => {
    const g = group(body, 0.467, -0.22, 0.456 * side)
    for (let i = 0; i < 7; i++) {
      const f = round(
        g,
        i % 3 === 0 ? color : honey,
        -0.156 - 0.079 * i,
        -0.05 - i * 0.059,
        side * 0.421,
        0.227,
        0.083,
        0.665 - i * 0.028,
      )
      f.rotation.y = -0.57 * side
    }
    batch(g)
    return g
  })
  const tail = group(body, -1.227, 0, 0)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = 0.711 - i * 0.098
      egg(
        tail,
        i === 0 || i === 1 ? honey : color,
        -0.491 - 0.024 * i,
        a * 0.588 * side,
        0,
        0.836 - i * 0.064,
        0.135,
        0.071,
        -a * side,
      )
    }
  }
  batch(tail)
  return (t) => {
    tail.rotation.y = 0.609 * Math.sin(t * 4.077)
    fins.forEach((m, i) => (m.rotation.x = (i ? 1 : -1) * (0.274 + 0.421 * Math.sin(3.523 * t))))
    front.rotation.y = 0.099 * Math.sin(t * 4.077 - 0.6)
  }
}
export function fish(root) {
  const school = Array.from({ length: 7 }, (_, i) => {
    const g = group(root)
    const run = koi(g, [coral, gold, jade, rose, coral, azure, gold][i])
    g.scale.setScalar(i === 0 ? 1.62 : 0.496 + phase(i * 0.369) * 0.402)
    return { g, run }
  })
  const bubbles = particles(
    root,
    54,
    [0x99ffed, 0xffdbf5, 0xffffff],
    new T.SphereGeometry(1, 10, 6),
    new T.MeshPhysicalMaterial({ transparent: true, opacity: 0.37, roughness: 0.14, depthWrite: false }),
  )
  return (t, act) => {
    const x = pass(t, 45) - 8.642 + 1.18 * Math.sin(t * 0.473)
    school.forEach(({ g, run }, i) => {
      const a = 0.919 * t + i * 2.399 + act
      const dx = i === 0 ? x : x - 2.116 - (i % 3) * 2.87 + 5.104 * Math.sin(0.478 * t + i * 1.422)
      const y = i === 0 ? 3.229 + 1.049 * Math.sin(t * 1.101 + act) : 2.795 + 2.334 * Math.sin(a)
      g.position.set(dx, y, -8.563 - (i % 3) * 1.663 + Math.cos(0.798 * t + i) * 1.27)
      g.rotation.set(
        0.123 * Math.cos(a),
        -0.397 + 0.247 * Math.sin(t * 1.21 + i),
        0.22 * Math.cos(t * 1.101 + i),
      )
      run(t + i)
    })
    for (let j = 0; j < 54; j++) {
      const a = phase(j * 0.651 + t * 0.398)
      const r = 0.186 * Math.sin(Math.PI * a) * (0.321 + phase(0.732 * j))
      bubbles.put(
        j,
        x - 2.281 - a * (5.632 + 3.414 * Math.sin(j)),
        3.172 + Math.sin((t - 2.494 * a) * 1.101 + act) + a * (2.613 * Math.cos(j * 3.73) + 0.81),
        -8.9 + 1.679 * Math.cos(j * 2.36),
        r,
      )
    }
    bubbles.done()
  }
}
function cup(g, c) {
  cone(g, cream, 0, 0.283, 0, 0.793, 0.453, 0.819, 32)
  cone(g, c, 0, 0.348, 0, 0.723, 0.693, 0.101, 32)
  cone(g, 0xcf6226, 0, 0.703, 0, 0.743, 0.743, 0.023, 32)
  ring(g, gold, 0, 0.693, 0, 0.787, 0.044).rotation.x = Math.PI / 2
  ring(g, c, -0.753, 0.348, 0, 0.312, 0.086)
  round(g, c, 0, -0.204, 0, 0.973, 0.156, 0.911)
  round(g, cream, 0, -0.099, 0, 0.954, 0.069, 0.894)
  batch(g)
}
export function tea(root) {
  const pot = group(root)
  egg(pot, cream, 0, 0, 0, 1.437, 1.184, 1.363)
  for (const y of [-0.803, 0.788]) {
    ring(pot, jade, 0, y, 0, 1.039, 0.091).rotation.x = Math.PI / 2
    ring(pot, gold, 0, y * 0.89, 0, 1.148, 0.034).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 17; i++) {
    const a = (tau * i) / 17
    const petal = group(pot, 1.413 * Math.sin(a), 0, 1.347 * Math.cos(a))
    petal.rotation.y = a
    for (let j = 0; j < 5; j++)
      round(
        petal,
        j % 2 ? rose : coral,
        0.159 * Math.sin((j * tau) / 5),
        0.159 * Math.cos((j * tau) / 5),
        0,
        0.116,
        0.132,
        0.043,
      )
    round(petal, honey, 0, 0, 0.036, 0.083, 0.088, 0.053)
  }
  round(pot, jade, 0, 1.044, 0, 1.016, 0.242, 0.919)
  round(pot, gold, 0, 1.316, 0, 0.193, 0.178, 0.193)
  ring(pot, jade, -1.311, 0.094, 0, 0.924, 0.159)
  tube(
    pot,
    cream,
    [
      [1.144, -0.308, 0],
      [1.753, -0.263, 0],
      [2.223, 0.541, 0],
      [2.784, 0.813, 0],
    ],
    0.217,
  )
  ring(pot, jade, 2.744, 0.808, 0, 0.219, 0.071).rotation.y = Math.PI / 2
  batch(pot)
  const cups = [jade, rose, azure].map((color, i) => {
    const g = group(root),
      s = group(g)
    cup(s, color)
    g.scale.setScalar(i === 0 ? 1.351 : 1.063)
    if (i) {
      const friend = model(g, i === 1 ? 5 : 2, false)
      friend.position.set(0, 0.603, 0.12)
      friend.rotation.y = -0.819
    }
    return g
  })
  const tea = particles(root, 106, [0xffa51b, 0xe95812, 0xffdb4c], new T.SphereGeometry(1, 9, 5))
  const steam = particles(
    root,
    62,
    [0xfff9e9, 0xfffac4],
    new T.SphereGeometry(1, 8, 6),
    new T.MeshLambertMaterial({ transparent: true, opacity: 0.32, depthWrite: false }),
  )
  const origin = V(),
    target = V()
  return (t, act) => {
    const x = pass(t, 36) - 10.635 + Math.sin(0.734 * t + act) * 0.943
    const k = beat(t, 6.383, 15, 1.411) + beat(t, 17.381, 26, 1.696)
    pot.position.set(x, 4.046 + 0.294 * Math.cos(0.856 * t), -9.245)
    pot.rotation.set(0.069, -0.154, -0.483 * k + 0.071 * Math.sin(t * 1.288))
    pot.localToWorld(origin.set(2.786, 0.812, 0))
    root.worldToLocal(origin)
    cups[0].position.set(x + 3.687, 0.379, -8.56)
    target.set(x + 3.687, 1.317, -8.56)
    for (let i = 1; i <= 2; i++) {
      const g = cups[i]
      g.position.set(
        x - 2.432 + (i === 1 ? 0.001 : -2.219) + 0.851 * Math.sin(t * 0.852 + i),
        1.08 + i * 0.811 + 0.559 * Math.sin(t + i),
        -7.443 - i * 2.424,
      )
      g.rotation.z = 0.14 * Math.sin(t * 1.68 + i)
    }
    for (let j = 0; j < 106; j++) {
      const u = phase(t * 1.739 + j * 0.663)
      const r = (0.048 + 0.034 * phase(j * 0.316)) * k
      tea.put(
        j,
        origin.x + (target.x - origin.x) * u + Math.sin(Math.PI * u) * 0.077 + Math.cos(j) * 0.054,
        origin.y + (target.y - origin.y) * u * u,
        origin.z + (target.z - origin.z) * u + 0.051 * Math.sin(j),
        r,
        r * 1.471,
        r,
        -0.75 + 0.48 * u,
      )
    }
    tea.done()
    for (let j = 0; j < 62; j++) {
      const u = phase(t * 0.618 + j * 0.722)
      const w = (0.12 + 0.32 * u) * Math.sin(Math.PI * u)
      steam.put(
        j,
        origin.x - 0.8 * u + 0.553 * u * Math.cos(j * 2.4),
        origin.y + u * 1.944,
        origin.z + 0.286 * Math.sin(j),
        w,
      )
    }
    steam.done()
  }
}
export function orrery(root) {
  const frame = group(root),
    clock = group(frame)
  const ink = 0x274672
  ring(clock, gold, 0, 0, 0, 3.326, 0.101)
  ring(clock, ink, 0, 0, 0, 3.232, 0.073)
  for (let i = 0; i < 60; i++) {
    const a = (tau * i) / 60
    const long = i % 5 === 0
    box(
      clock,
      long ? gold : cream,
      Math.sin(a) * 3.147,
      Math.cos(a) * 3.147,
      0,
      long ? 0.064 : 0.018,
      long ? 0.346 : 0.112,
      0.047,
    ).rotation.z = -a
    if (long) round(clock, coral, Math.sin(a) * 3.548, Math.cos(a) * 3.548, 0, 0.103, 0.103, 0.088)
  }
  for (let s of [-1, 1]) {
    rod(clock, gold, [s * 3.391, 0, 0], [s * 4.006, 0, 0], 0.082)
    round(clock, azure, s * 3.702, 0, 0, 0.169, 0.193, 0.216)
  }
  batch(clock)
  const sun = egg(frame, new T.MeshBasicMaterial({ color: 0xffdf66 }), 0, 0, 0, 0.826, 0.826, 0.826)
  const rays = group(frame)
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18
    cone(rays, 0xffb41a, Math.cos(a) * 0.912, Math.sin(a) * 0.912, 0, 0.011, 0.149, 0.282, 7).rotation.z =
      a - Math.PI / 2
  }
  batch(rays, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  const tracks = [coral, jade, azure, rose].map((color, i) => {
    const g = group(frame)
    const radius = 1.411 + i * 0.431
    ring(g, cream, 0, 0, 0, radius, 0.022)
    const p = group(g)
    p.position.x = radius
    const r = i === 3 ? 0.467 : 0.19 + 0.062 * i
    round(p, color, 0, 0, 0, r, r, r)
    if (i === 3) ring(p, honey, 0, 0, 0, 0.671, 0.062).rotation.x = 1.127
    if (i === 2) round(p, cream, 0.384, 0.257, 0, 0.129, 0.129, 0.129)
    batch(g)
    const axis = group(frame)
    axis.rotation.set(0.548 + 0.138 * i, 0.218 * Math.sin(i), 0.964 * i)
    axis.add(g)
    return g
  })
  const stars = particles(
    root,
    89,
    [cream, gold, 0xbbffff],
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
  )
  return (t, act) => {
    const x = pass(t, 36) - 8.351 + 1.604 * Math.sin(0.412 * t)
    frame.position.set(x, 2.668 + 0.351 * Math.sin(0.769 * t), -9.368)
    frame.rotation.set(-0.108, 0.523 + 0.416 * Math.sin(t * 0.613), -0.069)
    clock.rotation.z = -t * 0.101
    rays.rotation.z = t * 0.381
    sun.scale.setScalar(0.745 + 0.043 * Math.cos(1.42 * t))
    tracks.forEach((m, i) => (m.rotation.z = (t * (0.611 + act * 0.114)) / (1 + 0.64 * i) + i * 2.4))
    for (let i = 0; i < 89; i++) {
      const a = i * 2.4 + t * 0.14,
        r = 4.091 + phase(i * 0.681) * 3.617
      const d = 0.074 * (0.56 + 0.457 * Math.cos(t * 3.511 + i))
      stars.put(
        i,
        x + Math.sin(a) * r,
        3.248 + Math.cos(a) * r,
        -9.41 + Math.sin(i) * 2.541,
        d,
        d * 2.261,
        d,
      )
    }
    stars.done()
  }
}
