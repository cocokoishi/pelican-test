import { T, V } from '../lib/space.js'

// A tile is immutable until the rider leaves its streaming window. Leave
// instances in survey order so a tree always submits trunk before leaves.
// Each block encloses all spheres used by the lens AND the wide sun pass.
const stride = 48
export function enclose(entries) {
  const low = V(),
    high = V()
  for (let start = 0; start + 7 < entries.length; start += stride) {
    const end = Math.min(entries.length, start + stride)
    const box = new T.Box3()
    let cast = false,
      shade = false,
      range = 0
    for (let j = start; j < end; j++) {
      const { sphere, family } = entries[j]
      const r = Math.max(sphere.radius + 1, sphere.radius * 1.05 + (family.pad ?? 0.39))
      box.expandByPoint(low.copy(sphere.center).addScalar(-r))
      box.expandByPoint(high.copy(sphere.center).addScalar(r))
      if (family.cast) cast = true
      if (family.penumbra !== false && sphere.radius >= 0.347 && !family.material.transparent) shade = true
      range = Math.max(range, family.far ?? 405)
    }
    entries[start].block = { min: box.min, max: box.max, count: end - start, cast, shade, range }
  }
}

const region = new T.Box3(),
  near = new T.Sphere(V(), 3.77)
const range = new T.Sphere()
export function outside(block, origin, frustum, camera) {
  if (!camera && !block.shade) return true
  region.min.copy(block.min).sub(origin)
  region.max.copy(block.max).sub(origin)
  if (camera) {
    range.center.copy(camera.position)
    range.radius = block.range
    if (!region.intersectsSphere(range)) return true
    // The small rider shadow also receives trees just behind the chase lens.
    if (block.cast && region.intersectsSphere(near)) return false
  }
  return !frustum.intersectsBox(region)
}

export function uploadPrefix(attribute, count) {
  // Each update covers all active instances, even if the previous draw was
  // skipped by a reflection layer. Spare capacity never goes over the bus.
  const size = count * attribute.itemSize
  const pending = attribute.updateRanges[0]
  if (pending) pending.count = Math.max(pending.count, size)
  else attribute.addUpdateRange(0, size)
  attribute.needsUpdate = true
}

// Preserve the double precision subtraction before narrowing the result
// into the GPU buffer. Do not round a 460 km stage to floats first.
export function localMatrix(item, origin, data, i) {
  const k = 16 * i
  item.matrix.toArray(data, k)
  data[k + 12] = item.position.x - origin.x
  data[k + 13] = item.position.y - origin.y
  data[k + 14] = item.position.z - origin.z
}
