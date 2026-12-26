// Coordinates are in metres. +X is down the road, +Y is up and +Z is
// the drive side of the bike. Every length in the rider and drivetrain
// uses this frame, including the tracked lens and both pedal anchors.
import * as T from 'three'
export { T }
export const { PI, sin, cos, atan2, sqrt, abs, exp, pow, min, max } = Math
export const TAU = 2 * PI
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const C = (hex) => new T.Color(hex)
export const lerp = (a, b, t) => a + (b - a) * t
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
export const smooth = (a, b, v) => {
  const q = clamp((v - a) / (b - a))
  return q * q * (3 - 2 * q)
}
export const wrap = (x, n = 1) => x - n * Math.floor(x / n)
export const easeIn = (from, to, rate, dt) => lerp(from, to, 1 - exp(-dt * rate))
export const bell = (x, center, r) => exp(-(((x - center) / r) ** 2))
export const rad = PI / 180
export const add = (parent, object, name, x = 0, y = 0, z = 0) => {
  if (name) object.name = name
  object.position.set(x, y, z)
  parent.add(object)
  return object
}
export const group = (parent, name, x, y, z) => add(parent, new T.Group(), name, x, y, z)
export function part(parent, name, geometry, material, x, y, z, shadow = true) {
  const m = add(parent, new T.Mesh(geometry, material), name, x, y, z)
  m.castShadow = shadow
  m.receiveShadow = true
  return m
}
export function seed(n) {
  let v = n | 0
  return () => {
    v = (v + 0x6d2b79f5) | 0
    let t = Math.imul(v ^ (v >>> 15), 1 | v)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
export const signed = (rng) => rng() * 2 - 1
export function cubic(a, b, c, d, u) {
  const t = u * u
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d) + t * (3 * (b - c) + d - a))
}
export function spline(rows) {
  const n = rows.length - 1
  return (t) => {
    const x = clamp(t) * n
    const k = Math.min(n - 1, Math.floor(x))
    const f = x - k
    const b = rows[k],
      c = rows[k + 1],
      a = rows[Math.max(k - 1, 0)],
      d = rows[Math.min(k + 2, n)]
    const out = []
    for (let j = 0; j < b.length; j++) out.push(cubic(a[j], b[j], c[j], d[j], f))
    return out
  }
}
export function ramp(keys) {
  const stops = keys.map(([t, c]) => [t, C(c)])
  return (v) => {
    let i = 1
    while (i < stops.length - 1 && stops[i][0] < v) i++
    const [a, c] = stops[i - 1],
      [b, d] = stops[i]
    return c.clone().lerp(d, clamp((v - a) / (b - a)))
  }
}
export function setAxes(obj, x, y, z) {
  obj.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
  return obj
}
export const axisY = V(0, 1, 0)
export const axisX = V(1, 0, 0)
export const axisZ = V(0, 0, 1)
export function between(node, start, end, radius = 1) {
  const axis = V().subVectors(end, start)
  node.position.copy(start).lerp(end, 0.5)
  node.scale.set(radius, axis.length(), radius)
  node.quaternion.setFromUnitVectors(axisY, axis.normalize())
  return node
}
export const metal = (color, roughness = 0.28, metalness = 0.92, params = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...params })
export const solid = (color, roughness = 0.67, params = {}) =>
  new T.MeshStandardMaterial({ color, roughness, ...params })
const ball = new T.SphereGeometry(1, 40, 24)
const pinGeo = new T.CylinderGeometry(1, 1, 1, 20)
const blockGeo = new T.BoxGeometry()
export function ellipsoid(p, name, m, x, y, z, a, b, c) {
  const q = part(p, name, ball, m, x, y, z)
  q.scale.set(a, b, c)
  return q
}
export function bar(p, name, m, a, b, r) {
  return between(part(p, name, pinGeo, m), V(...a), V(...b), r)
}
export function block(p, name, m, x, y, z, a, b, c) {
  const q = part(p, name, blockGeo, m, x, y, z)
  q.scale.set(a, b, c)
  return q
}
export function wire(p, name, m, points, r, radial = 10, steps = points.length * 5, closed = false) {
  const path = new T.CatmullRomCurve3(
    points.map((a) => (Array.isArray(a) ? V(...a) : a)),
    closed,
    'centripetal',
  )
  return part(p, name, new T.TubeGeometry(path, steps, r, radial, closed), m)
}
export function torus(p, name, m, x, y, z, r, tube, n = 96, ring = 12) {
  return part(p, name, new T.TorusGeometry(r, tube, ring, n), m, x, y, z)
}
export function attr(array, width = 3) {
  return new T.Float32BufferAttribute(array, width)
}
export function geometry(positions, indices, uv, colors, normals) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', attr(positions))
  geo.setIndex(indices)
  if (uv) geo.setAttribute('uv', attr(uv, 2))
  if (colors) geo.setAttribute('color', attr(colors))
  if (normals) geo.setAttribute('normal', attr(normals))
  else geo.computeVertexNormals()
  return geo
}
export function grid(sample, nu, nv, { shade, flip = false, wrapU = false, wrapV = false } = {}) {
  const positions = [],
    uv = [],
    colors = shade ? [] : null,
    index = []
  for (let i = 0; i <= nu; i++) {
    const u = i / nu
    for (let j = 0; j <= nv; j++) {
      const v = j / nv
      const point = sample(u, v)
      positions.push(point.x, point.y, point.z)
      uv.push(u, v)
      if (shade) {
        const col = shade(u, v, point)
        colors.push(col.r, col.g, col.b)
      }
      if (i === nu || j === nv) continue
      const a = i * (nv + 1) + j,
        b = a + nv + 1
      if (flip) index.push(a, a + 1, b, b, a + 1, b + 1)
      else index.push(a, b, a + 1, a + 1, b, b + 1)
    }
  }
  const geo = geometry(positions, index, uv, colors)
  const normals = geo.attributes.normal
  function weld(i, j) {
    const d = V().fromBufferAttribute(normals, i).add(V().fromBufferAttribute(normals, j)).normalize()
    normals.setXYZ(i, d.x, d.y, d.z)
    normals.setXYZ(j, d.x, d.y, d.z)
  }
  if (wrapV) for (let i = 0; i <= nu; i++) weld(i * (nv + 1), i * (nv + 1) + nv)
  if (wrapU) for (let i = 0; i <= nv; i++) weld(i, i + nu * (nv + 1))
  return geo
}
// A section is [x, y, height radius, breadth radius, z?, section power?].
// The fifth and sixth columns are optional, but consistent across the loft.
function superellipse(x, p) {
  return Math.sign(x) * Math.pow(Math.abs(x), p)
}
export function lengthwise(rows, adjust) {
  const f = spline(rows)
  return (t, v) => {
    const [x, y, a, b, z = 0, n = 1] = f(t)
    const theta = TAU * v
    const p = V(
      x,
      y + max(0.00003, a) * superellipse(cos(theta), n),
      z + max(0.00003, b) * superellipse(sin(theta), n),
    )
    return adjust ? adjust(p, t, v) : p
  }
}
// Horizontal sections stacked along Y. The radii are fore-aft and lateral.
export function upright(rows, adjust) {
  const f = spline(rows)
  return (t, v) => {
    const [y, x, a, b, z = 0] = f(t)
    const p = V(x + max(0.00003, a) * cos(v * TAU), y, z + max(0.00003, b) * sin(v * TAU))
    return adjust ? adjust(p, t, v) : p
  }
}
export function shell(p, name, surface, material, shade, along = 56, ring = 56, flip = true) {
  const g = grid(surface, along, ring, { shade, flip, wrapV: true })
  return part(p, name, g, material)
}
export function tangentFrame(fn, t, v, reverse = false) {
  const eps = 0.00019
  const p = fn(t, v)
  const ax = fn(min(t + eps, 1), v)
    .sub(fn(max(t - eps, 0), v))
    .normalize()
  const az = fn(t, v + eps)
    .sub(fn(t, v - eps))
    .normalize()
  const n = V().crossVectors(az, ax).normalize()
  if (reverse) n.negate()
  return { p, n, ax, az }
}
