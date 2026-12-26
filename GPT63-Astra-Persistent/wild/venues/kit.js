// Paint can vary by part without requiring a separate draw per pigment.
// Keep UVs in their original domain unless metre-based mapping is requested.
import { T, V, C, axisY } from '../lib/space.js'
import { fuse } from '../lib/batch.js'

const block = new T.BoxGeometry()
const pin = new T.CylinderGeometry(1, 1, 1, 8)
const globe = new T.SphereGeometry(1, 16, 10)
const vec = (a) => (a.isVector3 ? a : V(...a))
const rotation = (a) => (a.isQuaternion ? a : new T.Quaternion().setFromEuler(new T.Euler(...a)))
const plain = new T.Quaternion(),
  one = V(1, 1, 1),
  start = V()

export function kit(name) {
  const fixed = []
  function shape(g, color, pos = start, scale = one, angle = plain) {
    const matrix = new T.Matrix4().compose(vec(pos), rotation(angle), vec(scale))
    const tint = color == null ? null : color.isColor ? color : C(color)
    const entry = { geometry: g, matrix, tint }
    fixed.push(entry)
    return entry
  }
  function box(color, x, y, z, w, h, d, angle) {
    return shape(block, color, V(x, y, z), V(w, h, d), angle)
  }
  function ball(color, x, y, z, w, h = w, d = w, angle) {
    return shape(globe, color, V(x, y, z), V(w, h, d), angle)
  }
  function post(color, a, b, radius, end = radius, n = 8) {
    const p = vec(a),
      q = vec(b)
    const axis = q.clone().sub(p)
    const height = axis.length()
    if (height < 1e-6) return
    const turn = new T.Quaternion().setFromUnitVectors(axisY, axis.normalize())
    const shaft = end === radius && n === 8 ? pin : new T.CylinderGeometry(end / radius, 1, 1, n)
    return shape(shaft, color, p.clone().lerp(q, 0.5), V(radius, height, radius), turn)
  }
  function wire(color, points, radius, count = points.length * 3, radial = 5, closed = false) {
    const path = new T.CatmullRomCurve3(points.map(vec), closed, 'centripetal')
    return shape(new T.TubeGeometry(path, count, radius, radial, closed), color)
  }
  function build() {
    const g = fuse(fixed, name)
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
  return { box, ball, shape, post, wire, build }
}
export function surface(geometry, material, options = {}) {
  return {
    geometry: Array.isArray(geometry) ? geometry : [geometry],
    material,
    cast: false,
    receive: false,
    far: 512,
    ...options,
  }
}
// Tile a textured facade by real-world dimensions. Splitting boxes at
// the corners lets the horizontal faces have their own orthographic UVs.
export function projected(geometry, width, height = width) {
  const { uv, position, normal } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const ax = Math.abs(normal.getX(i)),
      ay = Math.abs(normal.getY(i)),
      az = Math.abs(normal.getZ(i))
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    if (ay > ax && ay > az) uv.setXY(i, x / width, z / height)
    else uv.setXY(i, (ax > az ? z : x) / width, -y / height)
  }
  return geometry
}
