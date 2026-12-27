import { T, V } from '../lib/space.js'

// Build small boxes out of contiguous *triangles*. This follows the crown,
// steep banks and bends even when several rows of the road are removed for a
// jump. Each 48 m tile is immutable until it leaves the streaming window.
const pieces = new WeakMap()
function roadBoxes(g) {
  let boxes = pieces.get(g)
  if (boxes) return boxes
  boxes = []
  const position = g.attributes.position,
    indices = g.index.array
  const point = V()
  const stride = 6 * 12 * 7
  for (let i = 0; i < indices.length; i += stride) {
    const limit = Math.min(i + stride, indices.length)
    const b = new T.Box3()
    for (let j = i; j < limit; j++) b.expandByPoint(point.fromBufferAttribute(position, indices[j]))
    boxes.push(b.expandByScalar(0.009))
  }
  pieces.set(g, boxes)
  return boxes
}

// Clip the rasterizer, never the reflected camera. This preserves UVs,
// derivatives and LOD. In the asphalt shader the largest possible offset,
// including rain rings and normal-map extremes, is bounded by
// (.835 - .804945*p + .049*1.763) * .111 * (.47 + .92*p), 0 <= p <= 1.
// Also include both taps of the coarsest mip, even for odd-sized targets.
const offset = 0.071
const mipGuard = 42
const box = new T.Box3(),
  shift = V(),
  extent = V(),
  center = V()
const sourceFrustum = new T.Frustum(),
  view = new T.Matrix4()
function extentAlong(e, i) {
  return extent.x * Math.abs(e[i]) + extent.y * Math.abs(e[i + 4]) + extent.z * Math.abs(e[i + 8])
}
function pointAlong(e, i) {
  return center.x * e[i] + center.y * e[i + 4] + center.z * e[i + 8] + e[i + 12]
}
export function clipReflection(target, source, matrix, surface) {
  if (!surface) return
  const e = matrix.elements
  sourceFrustum.setFromProjectionMatrix(
    view.multiplyMatrices(source.projectionMatrix, source.matrixWorldInverse),
  )
  let low = 1,
    high = -1
  for (const mesh of surface.pieces.values()) {
    // The paving ring carries only a translation to the floating origin.
    if (!mesh.visible) continue
    shift.addVectors(mesh.position, surface.root.position)
    for (const b of roadBoxes(mesh.geometry)) {
      box.copy(b).translate(shift)
      if (!sourceFrustum.intersectsBox(box)) continue
      box.getCenter(center)
      box.getSize(extent).multiplyScalar(0.5)
      const w = pointAlong(e, 3),
        dw = extentAlong(e, 3)
      if (w + dw < 0) continue
      const y = pointAlong(e, 1),
        dy = extentAlong(e, 1)
      const lo = y - dy,
        hi = y + dy
      const nearest = Math.max(0.0001, w - dw),
        farthest = Math.max(0.0001, w + dw)
      const a = lo / (lo < 0 ? nearest : farthest),
        beyond = hi / (hi > 0 ? nearest : farthest)
      if (a > 1 || beyond < -1) continue
      low = Math.min(low, a)
      high = Math.max(high, beyond)
      if (low <= -1 && high >= 1) return
    }
  }
  const h = target.viewport.w
  if (high < low) {
    // The mirror still drives the local shadow map, even when the road
    // is behind the lens. Leave one row so this pass needs no special case.
    target.scissor.w = 1
    target.scissorTest = true
    return
  }
  const pad = h * offset + mipGuard
  const y0 = Math.max(0, Math.floor((0.5 + 0.5 * low) * h - pad))
  const y1 = Math.min(h, Math.ceil((0.5 + 0.5 * high) * h + pad))
  target.scissor.y = y0
  target.scissor.w = y1 - y0
  target.scissorTest ||= y0 > 0 || y1 < h
}
