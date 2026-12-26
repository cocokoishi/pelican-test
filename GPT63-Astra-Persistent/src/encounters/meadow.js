import { T, group, egg, rod, ring, tube } from '../shape.js'
import { round, batch, cone } from '../scenery.js'
import { cream, navy, coral, honey, pass, phase, tau, particles, cloth } from './props.js'
const leaf = 0x6e9722,
  pink = 0xea4375,
  mint = 0x10ac8d,
  amber = 0xe75d20
function sunflower() {
  const g = new T.Group()
  rod(g, leaf, [0, -3.513, 0], [0, 0.07, 0], 0.074)
  for (let side of [-1, 1]) {
    round(g, leaf, side * 0.481, -1.326 - side * 0.351, 0, 0.69, 0.223, 0.196, side * 0.49)
  }
  for (let j = 0; j < 19; j++) {
    const a = j * 2.4
    round(
      g,
      j % 2 ? honey : 0xffdb19,
      0.698 * Math.cos(a),
      0.698 * Math.sin(a),
      (j % 2) * 0.091,
      0.431,
      0.151,
      0.119,
      a,
    )
  }
  round(g, 0x773713, 0, 0, 0.066, 0.588, 0.588, 0.26)
  for (let j = 0; j < 42; j++) {
    const a = j * 2.4,
      r = 0.075 * Math.sqrt(j)
    round(g, 0xb7620c, r * Math.cos(a), r * Math.sin(a), 0.328 - 0.41 * r * r, 0.039, 0.039, 0.036)
  }
  batch(g)
  return g
}
export function butterflies(root) {
  const seed = sunflower()
  const field = Array.from({ length: 58 }, () => {
    const m = seed.clone()
    root.add(m)
    return m
  })
  const colors = [honey, 0x42cfff, coral, 0xfa64b4, 0xffede1]
  const flock = particles(root, 312, [...colors], new T.SphereGeometry(1, 9, 5))
  const body = particles(root, 52, [navy])
  const dots = particles(root, 208, [cream, cream, navy, navy])
  const col = new T.Color()
  for (let j = 0; j < 52; j++)
    for (let i = 0; i < 6; i++)
      flock.draw.setColorAt(j * 6 + i, col.set(i % 3 === 2 ? 0x40234b : colors[j % 5]))
  return (t, act) => {
    field.forEach((g, i) => {
      const x = 22 + Math.floor(i / 2) * 3.78 - t * 4.665 + (i % 2) * 1.575
      const k = 0.641 + 0.622 * phase(i * 0.718)
      g.position.set(
        x,
        -1.13 + (i % 2 ? 3.471 : 3.036) * k,
        -7.205 - 4.886 * (i % 2) - 2.016 * phase(i * 0.39),
      )
      g.rotation.set(-0.144, 0.358 * Math.cos(i + 1.256 * t) + 0.392, 0.203 * Math.cos(1.34 * t + 0.34 * i))
      g.scale.setScalar(k)
    })
    const x = pass(t, 44) - 7.546 + 2.32 * Math.sin(0.47 * t)
    for (let j = 0; j < 52; j++) {
      const a = t * (0.678 + phase(j * 0.91) * 0.691) + 2.4 * j
      const r = 0.45 + phase(j * 0.735) * 4.791
      const dx = x + Math.sin(a) * r * 1.306
      const y = 3.581 + 1.063 * Math.cos(0.692 * t + act) + 0.421 * r * Math.cos(a * 1.66 + act)
      const z = -8.55 + r * Math.cos(a)
      const w = 0.141 + 0.229 * phase(j * 0.431)
      const theta = 0.31 + Math.sin(t * (10.384 + phase(0.61 * j) * 5) + j) * 0.952
      const cs = Math.cos(theta),
        sn = Math.sin(theta)
      body.put(j, dx, y, z, w * 0.127, w * 0.763, w * 0.125, -0.29)
      for (const side of [-1, 1]) {
        const i = j * 6 + (side > 0 ? 3 : 0)
        const xw = dx + cs * w * 0.566 * side
        flock.put(
          i,
          xw,
          y + w * 0.3,
          z + sn * w * 0.56,
          w * 0.689,
          w * 0.523,
          w * 0.071,
          side * 0.471,
          -theta * side,
        )
        flock.put(
          i + 1,
          dx + 0.37 * w * cs * side,
          y - 0.386 * w,
          z + 0.39 * w * sn,
          w * 0.468,
          w * 0.38,
          w * 0.065,
          -side * 0.375,
          -theta * side,
        )
        flock.put(
          i + 2,
          xw,
          y + w * 0.3,
          z + sn * w * 0.56 - 0.033,
          w * 0.816,
          w * 0.601,
          w * 0.033,
          side * 0.471,
          -theta * side,
        )
        const n = j * 4 + (side === 1 ? 1 : 0)
        dots.put(n, xw, y + 0.419 * w, z + sn * w * 0.56 + 0.071 * w, 0.161 * w)
        dots.put(n + 2, dx + 0.42 * w * cs * side, y - 0.348 * w, z + 0.39 * w * sn + 0.062 * w, 0.141 * w)
      }
    }
    flock.done()
    body.done()
    dots.done()
  }
}
function pinwheel(parent, c) {
  const tower = group(parent),
    rotor = group(tower)
  const a = group(tower)
  rod(a, navy, [0, -6.92, -0.256], [0, 0, -0.256], 0.106)
  for (let j = 0; j < 8; j++) {
    const blade = group(rotor)
    blade.rotation.z = (tau * j) / 8
    const color = [coral, 0xff8d25, honey, 0x84cd4a, mint, 0x158dd5, 0x845cbf, pink][(j + c) % 8]
    cloth(
      blade,
      color,
      (u, v) => [
        u * (0.116 + 0.657 * v),
        v * (1.813 + u * 0.637),
        0.16 * Math.sin(v * Math.PI) - 0.423 * u * v,
      ],
      8,
      8,
    )
    cloth(
      blade,
      cream,
      (u, v) => [
        -0.23 * u * v + v * 0.178,
        0.382 + v * (1.431 - u * 0.693),
        0.044 + Math.sin(v * Math.PI) * u * 0.31,
      ],
      5,
      9,
    )
  }
  round(rotor, honey, 0, 0, 0.141, 0.322, 0.322, 0.243)
  round(rotor, coral, 0, 0, 0.342, 0.191, 0.191, 0.097)
  batch(rotor)
  batch(a)
  return { tower, rotor }
}
export function pinwheels(root) {
  const toys = Array.from({ length: 27 }, (_, i) => pinwheel(root, i))
  return (t, act) => {
    toys.forEach(({ tower, rotor }, i) => {
      const a = i % 3,
        n = Math.floor(i / 3)
      const x = 18.5 + 11.467 * n + a * 3.791 - 4.662 * t
      const scale = a === 1 ? 1.239 : 0.616 + 0.314 * Math.sin(i * 1.745)
      tower.position.set(x, 0.319 + scale * 2.81, -6.851 - a * 4.1 + 0.766 * Math.sin(i * 1.1))
      tower.scale.setScalar(scale)
      tower.rotation.y = 0.369 + 0.486 * Math.sin(t * 0.815 + i)
      tower.rotation.z = 0.096 * Math.sin(1.521 * t + i)
      rotor.rotation.z = i + ((1.65 + 0.194 * act) / (scale + 0.124)) * (t + 0.42 * Math.cos(t * 1.66))
    })
  }
}
// Sewn dragon kite. The same travelling wave drives the paper scales, the
// attachment points for the silk banners and both swept-back whiskers.
function dragonHead(g) {
  const head = group(g)
  egg(head, coral, 0, 0, 0, 0.87, 0.791, 0.794)
  egg(head, coral, 0.716, -0.186, 0, 0.729, 0.482, 0.71)
  egg(head, amber, 1.212, -0.196, 0, 0.335, 0.317, 0.696)
  egg(head, cream, 0.781, -0.553, 0, 0.701, 0.213, 0.707)
  for (const side of [-1, 1]) {
    round(head, navy, 1.414, -0.076, side * 0.321, 0.136, 0.079, 0.128)
    const z = side * 0.64
    egg(head, cream, 0.385, 0.226, z, 0.361, 0.369, 0.212)
    egg(head, navy, 0.48, 0.242, z * 1.27, 0.198, 0.247, 0.103)
    round(head, cream, 0.524, 0.347, z * 1.4, 0.081, 0.088, 0.046)
    round(head, honey, -0.053, 0.617, z, 0.743, 0.163, 0.173, -0.274)
    tube(
      head,
      honey,
      [
        [-0.17, 0.487, z * 0.675],
        [-0.44, 0.96, z],
        [-0.976, 1.13, z * 1.19],
        [-1.579, 1.506, z * 1.269],
      ],
      0.099,
    )
    rod(head, honey, [-0.734, 1.055, z * 1.093], [-0.822, 1.521, z * 1.141], 0.073)
    for (let j = 0; j < 5; j++) {
      const y = 0.634 - j * 0.286
      round(head, j % 2 ? coral : honey, -0.678, y, z * 0.788, 0.816, 0.182, 0.198, -0.3 * y + 0.073)
    }
    tube(
      head,
      cream,
      [
        [1.293, -0.21, z],
        [0.71, -0.532, z * 1.626],
        [0.096, -0.386, z * 1.969],
        [-0.443, -0.684, z * 2.022],
        [-0.21, -1.049, z * 2.092],
      ],
      0.043,
    )
    for (let j = 0; j < 4; j++)
      cone(head, cream, 0.641 + j * 0.177, -0.48, side * 0.649, 0.082, 0.002, 0.28, 9)
  }
  round(head, mint, 0.554, 0.614, 0, 0.166, 0.186, 0.166)
  batch(head)
  return head
}
export function dragon(root) {
  const head = dragonHead(root)
  const parts = Array.from({ length: 41 }, (_, i) => {
    const g = group(root)
    const r = 0.594 * (1 - (0.648 * i) / 41)
    egg(g, i % 4 === 0 ? mint : i % 2 ? coral : amber, 0, 0, 0, 0.365, r, r)
    egg(g, cream, 0, -0.618 * r, 0, 0.29, 0.467 * r, 0.791 * r)
    ring(g, honey, 0.05, 0, 0, r * 0.945, 0.037).rotation.y = Math.PI / 2
    cone(g, honey, 0, r * 1.229, 0, 0.014, r * 0.334, r * 0.803, 10).rotation.z = 0.435
    for (let s of [-1, 1]) round(g, honey, 0.084, 0.101, r * s, 0.079, 0.084, 0.05)
    batch(g)
    return g
  })
  const silks = particles(root, 90, [coral, honey, cream], new T.BoxGeometry(1, 1, 1))
  return (t, act) => {
    const x = pass(t, 42) - 8.785 + 1.615 * Math.sin(t * 0.474 + act)
    const path = (l) => {
      const a = t * 1.149 - l * 0.783
      return [
        x - l + 0.891 * Math.sin(0.526 * l + t * 0.403),
        3.396 + 1.164 * Math.sin(a) + 0.422 * Math.cos(0.456 * l + t),
        -10.536 + 2.46 * Math.cos(a * 0.79),
      ]
    }
    const point = (g, l) => {
      const [x, y, z] = path(l),
        [bx, by, bz] = path(l + 0.05)
      g.position.set(x, y, z)
      g.rotation.set(
        0.195 * Math.sin(t + l),
        -Math.atan2(z - bz, x - bx),
        Math.atan2(y - by, Math.hypot(x - bx, z - bz)),
        'YZX',
      )
    }
    point(head, 0)
    head.rotation.y = head.rotation.y * 0.464 - 0.411
    head.rotation.z *= 0.448
    parts.forEach((m, i) => point(m, 0.369 + i * 0.369))
    let index = 0
    for (let j = 0; j < 3; j++) {
      const [x, y, z] = path(4.28 + j * 5.42)
      for (let i = 0; i < 30; i++) {
        const u = i / 30,
          a = 5.351 * u - t * 3.82
        const dy = 0.56 * Math.sin(a) * u
        silks.put(
          index++,
          x - u * 3.167,
          y - 1.771 * u + dy,
          z + Math.sin(u * 3.11 + t) * u,
          0.193,
          0.122 * (1 - 0.48 * u),
          0.057,
          0.483 - 0.571 * Math.cos(a) * u,
        )
      }
    }
    silks.done()
  }
}
