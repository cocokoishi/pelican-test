// Flowers grow on the actual terminal leaf clusters of the roadside
// crowns. Each near bloom is built from five cupped and notched petals.
import { V, C, seed, signed, TAU, cos, sin, smooth, geometry } from '../lib/space.js'

const leafCenter = 1
const stride = 5
export function flowerSpurs(scan) {
  const p = scan.attributes.position
  const r = seed(322941)
  const keys = Math.floor(p.count / stride)
  const spurs = []
  const mid = V(0.136, 2.54, 0.694)
  for (let j = 0; j < keys; j++) {
    const index = leafCenter + j * stride
    const origin = V().fromBufferAttribute(p, index)
    const delta = origin.clone().sub(mid)
    const outer = smooth(0.641, 1.626, delta.length())
    const chance = (0.044 + 0.211 * outer) * smooth(1.483, 1.993, origin.y)
    if (r() > chance) continue
    const normal = delta
      .normalize()
      .add(V(signed(r) * 0.491, signed(r) * 0.626, signed(r) * 0.492))
      .normalize()
    const right = normal
      .clone()
      .cross(Math.abs(normal.y) < 0.91 ? V(0, 1, 0) : V(1, 0, 0))
      .normalize()
    const up = normal.clone().cross(right)
    spurs.push({
      index,
      origin,
      normal,
      right,
      up,
      petal: 0.0168 + 0.013 * r(),
      twist: TAU * r(),
      faint: r(),
      key: r(),
    })
  }
  return spurs
}
export function blossom(spurs, lod) {
  const p = [],
    idx = [],
    colors = []
  const base = C(0xd15875),
    pollen = C(0xd79943)
  function vert(v, c) {
    p.push(v.x, v.y, v.z)
    colors.push(c.r, c.g, c.b)
    return p.length / 3 - 1
  }
  for (const spur of spurs) {
    if ((lod === 1 && spur.key > 0.644) || (lod === 2 && spur.key > 0.339)) continue
    const { origin, normal, right, up, twist, faint } = spur
    const tone = C(0xf6acba).lerp(C(0xf9eee8), 0.41 + 0.571 * faint)
    const core = base.clone().lerp(tone, 0.397)
    const row = lod === 2 ? 1 : lod === 1 ? 2 : 3
    for (let h = 0; h < row; h++) {
      const spread = twist + h * 2.203
      const radius = spur.petal * (h === 1 ? 0.818 : 1) * (lod === 0 ? 1 : lod === 1 ? 1.133 : 1.564)
      const dir = right.clone().multiplyScalar(cos(spread)).addScaledVector(up, sin(spread))
      const axis = normal.clone().addScaledVector(dir, 0.391).normalize()
      const point = origin
        .clone()
        .addScaledVector(dir, h === 0 ? 0 : radius * 1.741)
        .addScaledVector(normal, 0.037 + h * 0.007)
      const x = axis.clone().cross(up).normalize(),
        y = axis.clone().cross(x)
      const petal = (a, b, c, d) =>
        point
          .clone()
          .addScaledVector(axis, d * radius)
          .addScaledVector(x, (cos(a) * b - sin(a) * c) * radius)
          .addScaledVector(y, (sin(a) * b + cos(a) * c) * radius)
      const center = vert(point, core)
      if (lod === 2) {
        for (let k = 0; k < 6; k++) vert(petal((k * TAU) / 6, 1, 0, 0.344), tone)
        for (let k = 0; k < 6; k++) idx.push(center, center + k + 1, center + 1 + ((k + 1) % 6))
        continue
      }
      for (let k = 0; k < 5; k++) {
        const a = twist + (TAU * k) / 5 + h * 0.713
        const w = 0.416 + 0.049 * cos(k * 3 + twist)
        const left = vert(petal(a, 0.628, -w, 0.177), tone)
        if (lod === 1) {
          const apex = vert(petal(a, 1.061, 0.021, 0.361), tone)
          const right = vert(petal(a, 0.618, w, 0.18), tone)
          idx.push(center, left, apex, center, apex, right)
          continue
        }
        const nose = vert(petal(a, 1, -0.234, 0.361), tone)
        const cleft = vert(petal(a, 0.921, 0, 0.249), tone)
        const end = vert(petal(a, 1, 0.211, 0.326), tone)
        const right = vert(petal(a, 0.681, w, 0.19), tone)
        const cup = vert(petal(a, 0.52, 0, 0.014), tone.clone().lerp(core, 0.177))
        idx.push(
          center,
          left,
          cup,
          left,
          nose,
          cup,
          nose,
          cleft,
          cup,
          cleft,
          end,
          cup,
          end,
          right,
          cup,
          right,
          center,
          cup,
        )
      }
      if (lod === 0) {
        const stalk = vert(petal(twist, 0, 0, 0.246), C(0xf6d980))
        for (let k = 0; k < 5; k++) vert(petal((TAU * k) / 5, 0.153, 0, 0.137), pollen)
        for (let k = 0; k < 5; k++) idx.push(stalk, stalk + k + 1, stalk + ((k + 1) % 5) + 1)
        const a = vert(origin, C(0x775139)),
          b = vert(origin.clone().addScaledVector(y, 0.00334), C(0x96785b))
        idx.push(a, b, center)
      }
    }
  }
  const g = geometry(p, idx, null, colors)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  g.name = 'Cherry blossom clusters'
  return g
}
