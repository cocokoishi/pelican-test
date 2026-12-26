import { T, group, rod, box, egg, ring, tube, mesh, link } from '../shape.js'
import { round, batch, cone } from '../scenery.js'
import { model } from '../pilots.js'
import { ease } from '../flight/course.js'
import { cream, coral, navy, honey, tau, pass, phase, particles, contact, gaze } from './props.js'
const rust = 0xb76839,
  gold = 0xffcc61,
  wood = 0x784328,
  turquoise = 0x159d96
function camel(g, c, fur) {
  const back = group(g)
  const blanket = group(back)
  egg(blanket, fur, 0, 1.89, 0, 1.134, 0.683, 0.564)
  egg(blanket, fur, -0.177, 2.329, 0, 0.54, 0.579, 0.432)
  tube(
    blanket,
    fur,
    [
      [0.528, 1.783, 0],
      [0.967, 1.8, 0],
      [1.36, 2.153, 0],
      [1.433, 3.124, 0],
    ],
    0.256,
  )
  egg(blanket, fur, 1.383, 2.796, 0, 0.303, 0.706, 0.321, -0.124)
  for (const s of [-1, 1]) {
    egg(blanket, fur, s * 0.736, 1.651, 0, 0.401, 0.482, 0.477)
    tube(
      blanket,
      c,
      [
        [-0.997, 1.813, s * 0.426],
        [-0.809, 2.265, s * 0.465],
        [-0.497, 2.678, s * 0.436],
        [-0.061, 2.729, s * 0.368],
        [0.512, 2.21, s * 0.424],
      ],
      0.112,
    )
    box(blanket, c, -0.125, 2.028, s * 0.533, 1.479, 0.867, 0.098)
    for (let j = 0; j < 6; j++) {
      box(
        blanket,
        j % 2 ? honey : cream,
        -0.723 + 0.246 * j,
        1.842,
        s * 0.591,
        0.157,
        0.157,
        0.062,
      ).rotation.z = 0.786
      round(blanket, coral, -0.723 + 0.246 * j, 1.513, s * 0.576, 0.064, 0.12, 0.064)
    }
    box(blanket, wood, -0.089, 2.348, s * 0.592, 1.24, 0.532, 0.396)
    for (const side of [-1, 1])
      box(blanket, rust, -0.09 + 0.421 * side, 2.36, s * 0.594, 0.127, 0.55, 0.441)
    box(blanket, gold, -0.091, 2.31, s * 0.804, 0.177, 0.179, 0.041)
  }
  ring(blanket, c, 1.391, 2.89, 0, 0.346, 0.066).rotation.x = Math.PI / 2
  round(blanket, gold, 1.726, 2.774, 0.116, 0.1, 0.121, 0.121)
  batch(blanket)
  const head = group(back, 1.443, 3.316)
  egg(head, fur, 0.06, 0, 0, 0.375, 0.376, 0.333)
  egg(head, 0xf6cb8d, 0.391, -0.136, 0, 0.446, 0.221, 0.296)
  for (const side of [-1, 1]) {
    round(head, wood, 0.69, -0.056, side * 0.173, 0.064, 0.046, 0.073)
    round(head, fur, -0.178, 0.268, side * 0.192, 0.089, 0.242, 0.138, 0.43)
    tube(
      head,
      wood,
      [
        [0.458, -0.189, 0.287 * side],
        [0.692, -0.211, 0.229 * side],
        [0.815, -0.174, 0.044 * side],
      ],
      0.016,
    )
  }
  gaze(head, 0.159, 0.047, 0.308, 0.648)
  batch(head)
  const tail = group(back, -0.835, 1.874)
  tube(
    tail,
    fur,
    [
      [0, 0, 0],
      [-0.372, -0.147, 0],
      [-0.538, -0.552, 0],
    ],
    0.051,
  )
  round(tail, wood, -0.562, -0.578, 0, 0.084, 0.22, 0.071, -0.301)
  batch(tail)
  const legs = []
  for (const end of [-1, 1])
    for (const side of [-1, 1]) {
      const upper = cone(g, fur, 0, 0, 0, 1, 0.716, 1),
        lower = cone(g, fur, 0, 0, 0, 1, 0.826, 1)
      const knee = round(g, fur, 0, 0, 0, 0.139, 0.127, 0.133)
      const hoof = egg(g, wood, 0, 0, 0, 0.222, 0.088, 0.129)
      legs.push({ end, side, upper, lower, knee, hoof })
    }
  return (t) => {
    const step = t * 6.55
    const bounce = 0.071 * Math.sin(2 * step + 0.622)
    head.rotation.z = 0.146 * Math.cos(step - 0.372)
    tail.rotation.z = 0.349 * Math.sin(step + 0.731)
    back.position.y = bounce
    back.rotation.z = 0.038 * Math.sin(step + 0.3)
    for (const { end, side, upper, lower, knee, hoof } of legs) {
      const a = step + (side === 1 ? Math.PI : 0) + (end === 1 ? 1.638 : 0)
      const x = 0.729 * end,
        z = 0.264 * side
      const foot = [x + 0.584 * Math.sin(a), 0.087 + 0.29 * Math.max(0, Math.cos(a)), z]
      const hip = [x, 1.535 + bounce + x * back.rotation.z, z]
      const u = foot[0] - hip[0],
        v = foot[1] - hip[1],
        len = Math.hypot(u, v)
      const off = (end * Math.sqrt(Math.max(0.006, 0.846 ** 2 - len * len * 0.25))) / len
      const joint = [x + u * 0.5 - v * off, hip[1] + v * 0.5 + u * off, z]
      link(upper, hip, joint, 0.149)
      link(lower, joint, foot, 0.1)
      knee.position.set(...joint)
      hoof.position.set(...foot)
      hoof.position.x += 0.066
    }
  }
}
export function caravan(root) {
  const pair = Array.from({ length: 4 }, (_, j) => {
    const g = group(root)
    contact(g, 0, 0.009, 0, 5.336, 2.312)
    const run = camel(g, [turquoise, coral, 0x833376, 0x157a9f][j], [0xda8740, 0xe7b668][j % 2])
    const rider = model(g, 3, false)
    rider.position.set(-0.16, 2.827, 0)
    rider.visible = j === 0 || j === 2
    rider.rotation.y = -0.691
    return { g, run, rider }
  })
  const dust = particles(root, 96, [0xffb464, 0xf48736, 0xdd824d])
  return (t, act) => {
    pair.forEach(({ g, run, rider }, i) => {
      const u = t * (1 + act * 0.122) + i * 1.56
      const x = pass(t, 49) - 7.572 - i * 5.752 + 1.08 * Math.sin(0.636 * t + i) + 0.37 * (t - 16)
      const z = -7.497 - i * 0.695 + Math.sin(t * 0.318 + i) * 1.165
      g.position.set(x, -1.129, z)
      g.scale.setScalar(1.237 + (i === 0 ? 0.142 : 0))
      g.rotation.y = -0.16 + 0.124 * Math.cos(i + t * 0.391)
      run(u)
      rider.position.y = 2.758 + 0.073 * Math.sin(u * 13.1 + 0.622)
      for (let j = 0; j < 24; j++) {
        const a = phase(j * 0.718 + t * 1.4)
        const w = 0.093 * Math.sin(Math.PI * a)
        dust.put(
          i * 24 + j,
          x - 1.088 - 2.34 * a,
          -1.068 + 0.226 * a + 0.353 * a * Math.sin(j * 2.55),
          z + 0.54 * Math.cos(j),
          w * 1.41,
          w,
          w,
        )
      }
    })
    dust.done()
  }
}
export function arches(root) {
  const tunnel = group(root)
  for (let n = 0; n < 5; n++) {
    const g = group(tunnel, 14.74 * n, 0, n % 2 ? -12.89 : -10.24)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const c = [0xae512a, 0xc66b30, 0xee8d48, 0xd8682c, 0xe5843c, 0xb44624][j]
        cone(
          g,
          c,
          s * (5.75 + 0.138 * Math.sin(j * 3.62)),
          j * 0.692 - 1.027,
          0,
          2.177 + 0.196 * Math.sin(j * 1.74),
          2.497,
          0.898,
          8,
        )
      }
      cone(g, rust, s * 6.06, 2.7, 0.025, 1.774, 2.058, 1.503, 9)
    }
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) * Math.PI) / 18
      const b = mesh(
        g,
        new T.DodecahedronGeometry(1),
        [0xcb622a, 0xbb4e23, 0xe7823b][i % 3],
        5.46 * Math.cos(a),
        2.339 + 3.097 * Math.sin(a),
        0.013,
      )
      b.scale.set(1.027 + 0.246 * phase(i * 0.478), 1.097, 1.95)
      b.rotation.z = a + 0.574 * i
    }
  }
  batch(tunnel)
  const bird = group(root),
    body = group(bird)
  egg(body, 0x392c32, 0, 0, 0, 0.921, 0.386, 0.34)
  round(body, cream, 0.699, 0.142, 0, 0.478, 0.426, 0.439)
  round(body, honey, 1.068, 0.073, 0, 0.286, 0.159, 0.249)
  round(body, honey, 1.229, -0.046, 0, 0.109, 0.151, 0.169)
  gaze(body, 0.937, 0.216, 0.363, 0.693)
  for (let i = -2; i <= 2; i++) round(body, cream, -0.934, 0.046, 0.171 * i, 0.587, 0.081, 0.122, -0.041)
  batch(body)
  const wings = [-1, 1].map((side) => {
    const w = group(bird, 0.068, 0.134, 0.156 * side)
    egg(w, 0x4e3026, -0.132, 0.14, 1.084 * side, 0.649, 0.171, 1.246)
    for (let j = 0; j < 9; j++) {
      const f = round(
        w,
        j < 3 ? 0x342435 : 0x56392e,
        -0.3 - j * 0.064,
        0.166,
        (2.181 - j * 0.19) * side,
        0.283,
        0.086,
        1.108 - 0.076 * j,
      )
      f.rotation.y = -side * (0.182 + j * 0.147)
      f.rotation.x = side * 0.164
    }
    batch(w)
    return w
  })
  return (t, act) => {
    tunnel.position.x = 22 - 3.237 * t
    bird.position.set(
      -8.216 + pass(t) + 2.361 * Math.sin(t * 0.726 + act),
      2.836 + 0.774 * Math.cos(0.798 * t),
      -6.919 + 1.528 * Math.sin(0.58 * t),
    )
    bird.rotation.set(
      0.199 * Math.cos(t * 1.72),
      -0.628 + 0.23 * Math.sin(0.618 * t),
      0.173 * Math.sin(0.847 * t),
    )
    wings.forEach(
      (g, j) => (g.rotation.x = (j ? 1 : -1) * (0.421 * Math.sin(3.26 * t) + 0.136 * Math.cos(t * 0.589))),
    )
  }
}
function railWheel(parent, x, y, r) {
  const wheel = group(parent, x, y)
  const rim = group(wheel)
  for (let side of [-1, 1]) {
    const s = side * 0.813
    ring(rim, navy, 0, 0, s, r * 0.882, 0.116 * r)
    ring(rim, 0xdf5036, 0, 0, s + 0.041 * side, r * 0.764, 0.077 * r)
    for (let j = 0; j < 10; j++) {
      const a = (j * tau) / 10
      rod(rim, 0xd13421, [0, 0, s], [r * 0.737 * Math.cos(a), r * 0.737 * Math.sin(a), s], 0.087 * r)
    }
    round(rim, gold, 0, 0, s, r * 0.312, r * 0.312, r * 0.146)
    round(rim, navy, 0, 0, s + 0.084 * side, r * 0.186, r * 0.186, r * 0.063)
    round(rim, gold, 0, r * 0.56, s + 0.125 * side, 0.092, 0.092, 0.086)
  }
  batch(rim)
  return { wheel, r }
}
function engine(parent) {
  const cab = group(parent),
    crimson = 0xc53119,
    body = 0x113d4a
  box(cab, navy, 0, 0.694, 0, 6.82, 0.388, 1.846)
  box(cab, crimson, 0, 0.945, 0, 6.95, 0.187, 2.197)
  rod(cab, body, [-1.468, 2.036, 0], [2.667, 2.036, 0], 1.051)
  for (let i = 0; i < 5; i++)
    ring(cab, gold, -1.197 + 0.881 * i, 2.036, 0, 1.056, 0.038).rotation.y = Math.PI / 2
  rod(cab, navy, [2.372, 2.036, 0], [2.783, 2.036, 0], 1.081)
  ring(cab, gold, 2.816, 2.036, 0, 0.946, 0.069).rotation.y = Math.PI / 2
  rod(cab, coral, [2.785, 2.036, 0], [2.928, 2.036, 0], 0.587)
  rod(cab, gold, [2.917, 2.036, 0], [3.041, 2.036, 0], 0.223)
  cone(cab, navy, 1.811, 3.462, 0, 0.462, 0.269, 1.176)
  cone(cab, coral, 1.811, 4.006, 0, 0.535, 0.448, 0.254)
  cone(cab, honey, 1.811, 4.157, 0, 0.546, 0.554, 0.089)
  cone(cab, gold, -0.412, 3.222, 0, 0.323, 0.344, 0.51)
  round(cab, gold, -0.412, 3.491, 0, 0.325, 0.164, 0.329)
  rod(cab, navy, [2.37, 3.166, 0], [2.997, 3.166, 0], 0.27)
  round(cab, 0xfff6ad, 3.009, 3.166, 0, 0.137, 0.249, 0.249)
  box(cab, turquoise, -2.311, 1.568, 0, 1.926, 1.273, 2.127)
  box(cab, gold, -2.311, 2.182, 0, 2.023, 0.137, 2.27)
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) box(cab, turquoise, -2.305 + q * 0.838, 2.988, s * 0.98, 0.237, 1.578, 0.191)
    box(cab, gold, -2.314, 1.629, s * 1.08, 1.183, 0.678, 0.078)
    box(cab, cream, -2.314, 1.629, s * 1.129, 1.073, 0.577, 0.054)
    for (const q of [-1, 1])
      rod(cab, crimson, [-2.313 + q * 0.457, 1.843, 1.166 * s], [-2.317, 1.589, 1.166 * s], 0.028)
    rod(cab, gold, [-1.376, 1.356, s * 0.937], [2.382, 1.356, s * 0.937], 0.058)
    rod(cab, gold, [-1.346, 2.561, s * 0.98], [1.692, 2.561, s * 0.98], 0.047)
    for (let j = 0; j < 10; j++) round(cab, gold, -1.241 + j * 0.365, 0.792, s * 0.933, 0.042, 0.042, 0.031)
    for (let j = 0; j < 6; j++)
      rod(cab, crimson, [3.129, 0.837, s * j * 0.167], [3.932 - j * 0.104, -0.192, s * 0.197 * j], 0.047)
  }
  box(cab, crimson, -2.311, 3.845, 0, 2.493, 0.193, 2.608)
  box(cab, navy, -2.311, 4.037, 0, 2.341, 0.238, 2.455)
  batch(cab)
  const driver = model(parent, 3, false)
  driver.position.set(-2.284, 2.023, 0.768)
  driver.rotation.y = -0.977
  driver.scale.setScalar(1.181)
}
export function train(root) {
  const track = group(root, 0, -0.734, -8.017)
  for (let side of [-1, 1]) box(track, navy, 82, 0, 0.813 * side, 164, 0.156, 0.13)
  for (let j = 0; j < 216; j++) box(track, wood, j * 0.761, -0.132, 0, 0.284, 0.163, 2.476)
  box(track, 0x765041, 82, -0.306, 0, 164, 0.228, 2.543)
  batch(track)
  const loco = group(root)
  engine(loco)
  const wheels = [-2.436, -0.943, 0.552].map((x) => railWheel(loco, x, 0.035, 0.695))
  wheels.push(railWheel(loco, 1.862, -0.232, 0.424), railWheel(loco, 2.828, -0.232, 0.424))
  const coupling = group(loco)
  box(coupling, cream, -0.943, 0, 0.977, 3.213, 0.103, 0.095)
  for (let i = -1; i <= 1; i++) round(coupling, gold, -0.943 + i * 1.49, 0, 1.016, 0.109, 0.109, 0.062)
  batch(coupling)
  for (let j = 0; j < 4; j++) {
    const x = -6.936 - j * 6.312
    const car = group(loco, x, 0, 0)
    const c = [0xe95829, 0x145c79, 0xe5a226, turquoise][j]
    box(car, navy, 0.066, 0.617, 0, 6.635, 0.216, 0.746)
    box(car, c, 0, 1.141, 0, 5.867, 0.913, 2.027)
    box(car, cream, 0, 1.582, 0, 5.871, 0.139, 2.061)
    box(car, c, 0, 3.17, 0, 5.859, 0.284, 2.163)
    for (let i = 0; i < 6; i++) box(car, cream, i * 1.125 - 2.814, 2.348, 0, 0.176, 1.58, 2.016)
    box(car, navy, 0, 3.391, 0, 6.122, 0.172, 2.277)
    box(car, gold, 0, 1.183, 1.026, 5.844, 0.143, 0.048)
    batch(car)
    for (let i = 0; i < 3; i++) {
      const friend = model(loco, (j * 3 + i + 1) % 8, false)
      friend.position.set(x + i * 2.251 - 2.216, 1.57, 0.735)
      friend.rotation.y = -1.163
      friend.scale.setScalar(1.184)
    }
    for (let i of [-1, 1]) wheels.push(railWheel(loco, x + 1.969 * i, -0.09, 0.56))
  }
  const puffs = particles(root, 104, [0xfffafa, 0xfce8cf, 0xfffbde], new T.SphereGeometry(1, 9, 6))
  const engineX = (t) => -9.126 + pass(t, 38) + 1.23 * Math.sin(0.453 * t) + ease(17, 31, t) * 38
  return (t, act) => {
    track.position.x = 13 - 6 * t
    const x = engineX(t),
      d = x + 6 * t
    loco.position.set(x, 0.017 * Math.cos(17 * t), -8.017)
    wheels.forEach(({ wheel, r }) => (wheel.rotation.z = -d / r))
    const a = -d / 0.695
    coupling.position.set(-0.389 * Math.sin(a), 0.035 + 0.389 * Math.cos(a), 0)
    for (let i = 0; i < 104; i++) {
      const u = phase(0.41 * t + i * 0.75489)
      const age = 3.425 * u
      const w = (0.146 + 1.171 * u) * (0.65 + phase(0.328 * i) * 0.516) * ease(1, 0.781, u)
      puffs.put(
        i,
        engineX(t - age) + 1.81 - 7.829 * age,
        4.248 + 2.965 * Math.sqrt(u) + u * (Math.sin(3.22 * i) + act * 0.347),
        -8.031 + 0.77 * Math.sin(i * 2.41) * u,
        w * 1.39,
        w,
        w,
      )
    }
    puffs.done()
  }
}
