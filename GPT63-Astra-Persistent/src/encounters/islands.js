import { group, egg, rod, box, ring, tube } from '../shape.js'
import { round, batch, cone } from '../scenery.js'
import { model } from '../pilots.js'
import { cream, navy, coral, honey, tau, phase, pass, particles } from './props.js'
const blue = 0x1667aa,
  sky = 0x28b1cf,
  orange = 0xff8721,
  green = 0x6baf2c
function lime(p, r = 1) {
  const g = group(p)
  egg(g, orange, 0, 0, 0, 1.052, 0.96, 1.052)
  for (let i = 0; i < 80; i++) {
    const ang = i * 2.4,
      y = i / 40 - 0.977,
      r = Math.sqrt(1 - y * y)
    round(
      g,
      i % 2 ? 0xffbb25 : 0xf16a0b,
      Math.sin(ang) * r * 1.05,
      y * 0.958,
      Math.cos(ang) * r * 1.05,
      0.019,
      0.019,
      0.019,
    )
  }
  rod(g, 0x754122, [0, 0.902, 0], [-0.079, 1.157, 0], 0.068)
  for (let s of [-1, 1]) {
    const leaf = group(g, -0.04, 1.006, 0)
    leaf.rotation.y = s * 0.17
    egg(leaf, s > 0 ? green : 0x35853b, 0.336 * s, 0.116, 0, 0.521, 0.067, 0.222, s * 0.312)
    rod(leaf, 0x96c249, [0, 0.067, 0.07], [s * 0.603, 0.203, 0.169], 0.013)
  }
  batch(g)
  g.scale.setScalar(r)
  return g
}
export function citrus(root) {
  const balloon = group(root),
    basket = group(balloon)
  lime(balloon, 1.712)
  const shade = 0x8d481f
  cone(basket, 0xbc6827, 0, -2.519, 0, 0.856, 0.657, 0.698)
  for (let j = 0; j < 5; j++)
    ring(basket, j === 4 ? navy : honey, 0, -2.836 + j * 0.157, 0, 0.657 + j * 0.052, 0.047).rotation.x =
      Math.PI / 2
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    rod(
      basket,
      shade,
      [0.677 * Math.cos(a), -2.854, 0.677 * Math.sin(a)],
      [0.86 * Math.cos(a), -2.227, 0.86 * Math.sin(a)],
      0.045,
    )
    if (j % 3 === 0)
      rod(
        basket,
        navy,
        [0.86 * Math.cos(a), -2.205, 0.86 * Math.sin(a)],
        [1.423 * Math.cos(a), 0.208, 1.423 * Math.sin(a)],
        0.026,
      )
  }
  box(basket, cream, 0, -2.446, 0.853, 0.796, 0.361, 0.047)
  for (let side of [-1, 1]) rod(basket, coral, [0.375 * side, -2.306, 0.889], [0, -2.508, 0.889], 0.023)
  batch(basket)
  basket.position.y = -0.963
  const pilot = model(balloon, 1, false)
  pilot.position.set(0.098, -3.328, 0.267)
  pilot.rotation.y = -0.86
  pilot.scale.setScalar(1.38)
  const blades = group(balloon, -2.124, 0.142, 0)
  rod(blades, navy, [0, 0, 0], [0.675, 0, 0], 0.104)
  round(blades, coral, -0.115, 0, 0, 0.156, 0.204, 0.204)
  for (let i = 0; i < 3; i++) {
    const arm = group(blades)
    arm.rotation.x = (tau * i) / 3
    egg(arm, cream, 0, 0.636, 0, 0.088, 0.64, 0.156)
    egg(arm, coral, 0, 1.102, 0, 0.089, 0.201, 0.136)
  }
  batch(blades)
  const citrus = Array.from({ length: 12 }, (_, i) => lime(root, 0.164 + 0.213 * (i % 3)))
  return (t, act) => {
    const x = pass(t) - 8.594 + 1.156 * Math.cos(0.521 * t + act)
    balloon.position.set(x, 3.493 + 0.49 * Math.sin(t * 0.973), -8.434 + Math.cos(0.537 * t))
    balloon.rotation.set(
      0.087 * Math.sin(0.447 * t),
      -0.329 + 0.11 * Math.cos(0.642 * t),
      0.093 * Math.sin(t * 1.34),
    )
    blades.rotation.x = 15.18 * t
    pilot.rotation.y = -0.83 + 0.39 * Math.sin(t * 1.78)
    citrus.forEach((m, i) => {
      const a = phase(0.178 * t + i * 0.624 + act * 0.188)
      m.position.set(
        x - 2.4 - a * 14.86,
        2.05 + Math.sin(a * 4.6 + i * 4) * 1.652 - a * 4.1,
        -8.41 + 1.726 * Math.sin(i * 1.2 + a * 3),
      )
      m.rotation.z = 1.17 * t + i * 2
      m.rotation.x = t * 0.883
      m.scale.setScalar(Math.sin(a * Math.PI) * (0.293 + 0.177 * (i % 3)))
    })
  }
}
function cat(g) {
  const core = group(g)
  const russet = 0xcb5615
  egg(core, orange, -0.114, 0.626, 0, 0.725, 0.382, 0.37)
  round(core, cream, 0.088, 0.458, 0, 0.396, 0.234, 0.347)
  const h = group(core, 0.534, 0.964)
  h.rotation.y = -0.696
  egg(h, orange, 0, 0, 0, 0.468, 0.48, 0.508)
  for (const side of [-1, 1]) {
    cone(h, orange, -0.039, 0.407, 0.336 * side, 0.021, 0.191, 0.482, 9).rotation.x = side * 0.338
    cone(h, 0xff8583, 0.057, 0.409, 0.355 * side, 0.014, 0.153, 0.351, 9).rotation.x = side * 0.32
    round(h, cream, 0.359, -0.104, 0.13 * side, 0.162, 0.142, 0.158)
    round(h, navy, 0.425, 0.042, 0.219 * side, 0.056, 0.088, 0.06)
    round(h, cream, 0.47, 0.077, 0.222 * side, 0.016, 0.022, 0.018)
    for (let j = 0; j < 3; j++)
      rod(h, navy, [0.415, -0.101, 0.23 * side], [0.46, -0.14 + (j - 1) * 0.085, 0.579 * side], 0.008)
    for (let j = 0; j < 3; j++)
      round(core, russet, -0.54 + j * 0.215, 0.878, 0.223 * side, 0.051, 0.134, 0.061, -0.333)
  }
  round(h, 0xff7c81, 0.512, -0.054, 0, 0.05, 0.047, 0.064)
  ring(core, sky, 0.36, 0.709, 0, 0.362, 0.071).rotation.y = Math.PI / 2
  round(core, honey, 0.482, 0.433, 0.254, 0.106, 0.106, 0.106)
  batch(core)
  const tail = group(g, -0.618, 0.688)
  tube(
    tail,
    orange,
    [
      [0, 0, 0],
      [-0.323, 0.022, 0],
      [-0.717, 0.598, 0],
      [-0.929, 0.741, 0],
      [-1.201, 0.621, 0],
    ],
    0.118,
  )
  egg(tail, cream, -1.169, 0.636, 0, 0.194, 0.133, 0.131, 0.49)
  batch(tail)
  const paws = []
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const leg = group(g, -0.073 + 0.413 * a, 0.537, b * 0.206)
      egg(leg, orange, 0, -0.217, 0, 0.138, 0.302, 0.116)
      round(leg, cream, 0.067, -0.467, 0, 0.179, 0.099, 0.117)
      batch(leg)
      paws.push(leg)
    }
  return (t, hop) => {
    tail.rotation.z = 0.37 * Math.cos(4.353 * t) + 0.548 * hop
    core.rotation.z = 0.064 * Math.sin(8.94 * t)
    paws.forEach(
      (g, i) =>
        (g.rotation.z =
          0.736 * Math.sin(12.46 * t + (i === 1 || i === 2 ? Math.PI : 0)) * (1 - hop) +
          (i < 2 ? -1 : 1) * hop),
    )
  }
}
function roof(root, style) {
  const g = group(root)
  const c = [blue, sky, 0x2454a3][style]
  box(g, cream, 0, 1.482, 0, 5.246, 4.484, 2.953)
  box(g, 0xb28f71, 0, 0.599, 0, 5.641, 0.641, 3.356)
  box(g, c, 0, 0.977, 0, 5.481, 0.142, 3.257)
  for (let i = 0; i < 9; i++)
    round(g, i % 2 ? 0x697338 : 0x619c54, i * 0.686 - 2.785, 0.644, 1.651, 0.502, 0.182, 0.379)
  box(g, c, 0, 3.763, 0, 5.413, 0.313, 3.177)
  for (let i = 0; i < 16; i++) round(g, c, i * 0.346 - 2.601, 3.943, 0, 0.169, 0.091, 1.578)
  for (const x of [-1.68, 0, 1.68]) {
    box(g, c, x, 2.526, 1.482, 0.854, 1.36, 0.078)
    round(g, c, x, 3.15, 1.482, 0.424, 0.362, 0.058)
    box(g, cream, x, 2.542, 1.538, 0.045, 1.227, 0.032)
    box(g, cream, x, 2.64, 1.538, 0.764, 0.051, 0.032)
    box(g, coral, x, 1.921, 1.614, 1.026, 0.224, 0.296)
    for (let k = 0; k < 5; k++)
      round(
        g,
        k % 2 ? green : 0xff3f6c,
        x - 0.407 + k * 0.199,
        2.095 + (k % 2) * 0.087,
        1.65,
        0.171,
        0.138,
        0.106,
      )
  }
  box(g, cream, -1.643, 4.528, -1.263, 0.57, 1.134, 0.742)
  box(g, c, -1.643, 5.052, -1.263, 0.73, 0.196, 0.859)
  batch(g)
  return g
}
export function rooftop(root) {
  const houses = Array.from({ length: 3 }, (_, i) => roof(root, i))
  for (let i = 3; i < 15; i++) {
    const g = houses[i % 3].clone()
    root.add(g)
    houses.push(g)
  }
  const kitty = group(root),
    run = cat(kitty)
  kitty.scale.setScalar(1.547)
  const spacing = 7.42
  return (t, act) => {
    const u = t * (4.16 + act * 0.206)
    const x = -8.635 + pass(t, 34) + Math.sin(t * 0.375) * 0.736
    const jump = phase((x + u - 19) / spacing)
    const height = Math.max(0, 1 - ((jump - 0.5) / 0.299) ** 2)
    houses.forEach((g, i) => g.position.set(19 + i * spacing - u, -1.58, -9.814))
    kitty.position.set(x, 2.466 + height * 1.91, -8.951)
    kitty.rotation.z = height * (0.5 - jump) * 1.711
    run(t, height)
  }
}
function wheel(root) {
  const g = group(root)
  for (const side of [-1, 1]) {
    for (const r of [1.788, 2.211]) ring(g, 0x9a501f, 0, 0, side * 0.423, r, 0.106)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10
      rod(
        g,
        0xb97233,
        [0, 0, 0.447 * side],
        [2.265 * Math.cos(a), 2.265 * Math.sin(a), 0.447 * side],
        0.104,
      )
      round(g, honey, 1.788 * Math.cos(a), 1.788 * Math.sin(a), 0.529 * side, 0.113, 0.113, 0.067)
    }
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20
    box(
      g,
      i % 2 ? 0xaf5a26 : 0xcf8039,
      2.157 * Math.cos(a),
      2.157 * Math.sin(a),
      0,
      0.476,
      0.119,
      1.176,
    ).rotation.z = a
  }
  rod(g, navy, [0, 0, -1.394], [0, 0, 0.793], 0.351)
  round(g, honey, 0, 0, 0.806, 0.254, 0.254, 0.101)
  batch(g)
  return g
}
export function aqueduct(root) {
  const bridge = group(root)
  for (let j = 0; j < 3; j++) {
    const x = j * 5.37 - 5.37
    for (let i = 0; i < 18; i++) {
      const a = ((i + 0.5) * Math.PI) / 18
      box(
        bridge,
        i % 2 ? 0xffda9d : cream,
        x + 2.59 * Math.cos(a),
        1.54 + 2.59 * Math.sin(a),
        -2.43,
        0.775,
        0.482,
        1.975,
      ).rotation.z = a
    }
    for (const side of [-1, 1]) box(bridge, cream, x + side * 2.681, 0.376, -2.43, 0.798, 3.421, 1.975)
  }
  box(bridge, cream, 0, 4.525, -2.43, 16.789, 0.736, 2.153)
  box(bridge, blue, 0, 4.717, -1.349, 16.851, 0.155, 0.188)
  for (let j = 0; j < 16; j++) {
    const x = j - 7.5
    round(bridge, green, x, 4.988, -2.686, 0.834, 0.291, 0.694)
    round(bridge, j % 2 ? 0xf7687b : honey, x, 5.22, -2.187, 0.234, 0.278, 0.248)
  }
  for (let i = 0; i < 2; i++) {
    const x = i * 6.65 - 2.743
    for (const side of [-1, 1]) {
      box(bridge, 0x915428, x + 0.786 * side, 0.037, 0.707, 0.207, 2.821, 0.257).rotation.z = 0.625 * side
      box(bridge, 0xb27438, x + 0.786 * side, 0.037, -1.121, 0.207, 2.821, 0.257).rotation.z = 0.625 * side
    }
    box(bridge, 0x613b28, x, -0.615, 0.711, 3.19, 0.209, 0.224)
    box(bridge, 0x8a6344, x, -0.99, 0, 3.641, 0.415, 2.168)
  }
  batch(bridge)
  const wheels = Array.from({ length: 2 }, () => wheel(root))
  const foam = particles(root, 304, [0x44def5, 0x96efff, 0xe6ffff])
  return (t, act) => {
    const x = 15.923 - 1.432 * t
    bridge.position.set(x, 0, -9.918)
    wheels.forEach((m, i) => {
      const dx = x + i * 6.65 - 2.743
      m.position.set(dx, 1.036, -9.951)
      m.rotation.z = -t * (1.13 + act * 0.27) + i
      for (let j = 0; j < 152; j++) {
        const u = phase(t * 0.859 + j * 0.718)
        const r = 0.057 + phase(j * 0.577) * 0.082
        const h = 4.897 - 6.247 * u * u
        foam.put(
          i * 152 + j,
          dx + 0.783 + u * 1.61 + Math.sin(j * 3) * 0.16,
          h,
          -11.49 + u * (1.398 + Math.cos(j * 0.556) * 0.503),
          r,
          r * (1 + 2.455 * u),
          r,
          0.31,
        )
      }
    })
    foam.done()
  }
}
