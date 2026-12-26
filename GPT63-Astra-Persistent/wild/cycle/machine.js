import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, V, C, PI, TAU, axisZ, sin, cos, group, part, bar, grid, torus } from '../lib/space.js'

// All turned parts share a lathe axis along local Z. Sections are pairs
// of axial position and radius, ordered from the far end towards the lens.
export function turn(
  name,
  sections,
  n = 48,
  { shade, uv, closed = false, flip = false, offset = 0, sweep = TAU } = {},
) {
  const sample = (u, v) => {
    const i = Math.round(v * (sections.length - 1))
    const [z, r] = sections[i]
    const theta = offset + sweep * u
    return V(r * cos(theta), r * sin(theta), z)
  }
  const options = { wrapU: sweep === TAU, wrapV: closed, flip }
  if (shade) options.shade = (u, v, p) => shade(u, Math.round(v * (sections.length - 1)), p)
  const g = grid(sample, n, sections.length - 1, options)
  if (uv) {
    const tex = g.attributes.uv
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < sections.length; j++) {
        const [x, y] = uv(i / n, j, sections[j])
        tex.setXY(i * sections.length + j, x, y)
      }
  }
  g.name = name
  return g
}
export function lathe(parent, name, m, sections, n, options) {
  return part(parent, name, turn(name, sections, n, options), m)
}
export function face(obj, axis) {
  const v = Array.isArray(axis) ? V(...axis) : axis.clone()
  obj.quaternion.setFromUnitVectors(axisZ, v.normalize())
  return obj
}
export function aligned(parent, name, start, axis) {
  return face(group(parent, name, ...start), axis)
}
export function ferrule(parent, name, m, base, length, R, r = R, fillet = 0.0009, n = 40) {
  const f = Math.min(fillet, length * 0.36, R * 0.4, r * 0.4)
  return lathe(
    parent,
    name,
    m,
    [
      [base, 0.000001],
      [base, R - f],
      [base + 0.21 * f, R - 0.33 * f],
      [base + f, R],
      [base + length - f, r],
      [base + length - 0.21 * f, r - 0.33 * f],
      [base + length, r - f],
      [base + length, 0.000001],
    ],
    n,
  )
}
export function spindleCap(p, name, m, x, y, z, r, w, n = 32, f = 0.00062) {
  const shell = ferrule(p, name, m, -w * 0.5, w, r, r, f, n)
  shell.position.set(x, y, z)
  return shell
}
export function tube(p, name, m, from, to, r, s = r, wall = 0, n = 32) {
  const a = V(...from),
    b = V(...to)
  const dir = b.clone().sub(a)
  const len = dir.length(),
    edge = Math.min(0.00051, 0.19 * r, 0.19 * s, len * 0.205)
  const shape =
    wall > 0
      ? [
          [0, r - wall],
          [0, r - edge],
          [edge, r],
          [len - edge, s],
          [len, s - edge],
          [len, s - wall],
          [len - edge, s - wall],
          [edge, r - wall],
          [0, r - wall],
        ]
      : [
          [0, 0.00001],
          [0, r - edge],
          [edge, r],
          [len - edge, s],
          [len, s - edge],
          [len, 0.00001],
        ]
  const mesh = lathe(p, name, m, shape, n, { closed: wall > 0 })
  mesh.position.copy(a)
  return face(mesh, dir)
}
export function collar(p, name, m, from, to, r, s = r, t = 0.002) {
  return tube(p, name, m, from, to, r, s, Math.min(r * 0.8, s * 0.8, t), 48)
}
export function box(parent, name, m, x, y, z, w, h, d, bevel = 0.002, n = 2) {
  const r = Math.min(w * 0.49, h * 0.49, d * 0.49, bevel)
  return part(parent, name, new RoundedBoxGeometry(w, h, d, n, r), m, x, y, z)
}
export function plate(parent, name, m, shape, depth, z, edge = 0.00064, n = 2, curves = 16) {
  const height = Math.max(depth - 2 * edge, 0.00001)
  const g = new T.ExtrudeGeometry(shape, {
    steps: 1,
    depth: height,
    bevelEnabled: edge > 0,
    bevelSegments: n,
    curveSegments: curves,
    bevelSize: edge,
    bevelThickness: edge,
  })
  g.translate(0, 0, -height * 0.5)
  const pos = g.attributes.position,
    uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 2.5, pos.getY(i) * 2.5)
  return part(parent, name, g, m, 0, 0, z)
}
export function hole(shape, x, y, r) {
  const cut = new T.Path()
  cut.absarc(x, y, r, 0, TAU, true)
  shape.holes.push(cut)
  return cut
}
export function disk(r) {
  const shape = new T.Shape()
  shape.absarc(0, 0, r, 0, TAU, false)
  return shape
}
export function polygon(points) {
  const shape = new T.Shape()
  shape.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) shape.lineTo(...points[i])
  shape.closePath()
  return shape
}
export function slot(parent, name, m, at, length, width, depth, slope = 0) {
  const mesh = box(parent, name, m, ...at, length, width, depth, width * 0.3, 1)
  mesh.rotation.z = slope
  return mesh
}
export function machineScrew(
  parent,
  finish,
  position,
  normal,
  R = 0.0043,
  style = 'allen',
  material = finish.nickel,
) {
  const root = aligned(parent, 'Fastener', position, normal)
  const head = R * (style === 'nut' ? 0.96 : 0.537)
  if (style === 'nut') {
    const h = new T.CylinderGeometry(R, R, head, 6)
    h.rotateX(PI / 2)
    part(root, 'Hex nut', h, material, 0, 0, head * 0.48)
    torus(root, 'Lock washer', finish.aged, 0, 0, 0, R * 0.863, 0.128 * R, 18, 6)
    spindleCap(root, 'Exposed thread', finish.black, 0, 0, head, R * 0.55, 0.168 * R, 12, 0.00016)
    spindleCap(root, 'Stud', finish.alloy, 0, 0, head + 0.154 * R, R * 0.468, 0.41 * R, 16, 0.00028)
  } else {
    ferrule(root, 'Cap', material, -0.116 * R, head + 0.116 * R, R, 0.89 * R, 0.208 * R, 20)
    if (style === 'allen') {
      spindleCap(root, 'Socket', finish.seal, 0, 0, head, R * 0.481, R * 0.041, 6, 0.000021)
    } else if (style === 'slot') {
      slot(
        root,
        'Drive',
        finish.black,
        [0, 0, head],
        1.42 * R,
        0.187 * R,
        0.091 * R,
        root.position.x * 73 - 0.891,
      )
    }
  }
  return root
}
export function rivet(p, m, place, normal, r = 0.004) {
  const cap = lathe(
    p,
    'Peened head',
    m,
    [
      [-r * 0.19, r * 0.81],
      [0, r],
      [r * 0.31, r * 0.841],
      [r * 0.462, r * 0.51],
      [r * 0.51, 0.00001],
    ],
    18,
  )
  cap.position.set(...place)
  return face(cap, normal)
}
export function metalWire(parent, name, m, a, b, r = 0.001) {
  if (!a.distanceTo || a.distanceTo(b) > 0.00002) return bar(parent, name, m, [...a], [...b], r)
}
export function tintGeometry(g, color = 0xffffff) {
  const c = C(color),
    n = g.attributes.position.count
  const shade = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(shade, i * 3)
  g.setAttribute('color', new T.BufferAttribute(shade, 3))
  return g
}
