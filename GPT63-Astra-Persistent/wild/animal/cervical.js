import { T, V, abs, cos, sin, sqrt, clamp, lerp, spline, smooth, bell } from '../lib/space.js'
import { crestRows, skullJoint } from './head.js'

export const headBase = V(0.006, 1.646, 0)
export const restingTilt = -0.301
const C = cos(restingTilt),
  S = sin(restingTilt)
const [jx, jy] = skullJoint
// Invert the centreline once. The radii in the X lookup are the exact
// cross sections used in the separate moving skull.
const cuts = (() => {
  const first = crestRows[0][0],
    last = crestRows[crestRows.length - 1][0]
  const dim = 720
  const data = new Float32Array(3 * (dim + 1))
  const sample = spline(crestRows)
  for (let i = 0; i <= dim; i++) {
    const x = lerp(first, last, i / dim)
    let low = 0,
      high = 1
    for (let j = 0; j < 19; j++) {
      const t = (low + high) * 0.5
      if (sample(t)[0] < x) low = t
      else high = t
    }
    const [, y, h, w] = sample((low + high) * 0.5)
    data[i * 3] = y
    data[i * 3 + 1] = h
    data[i * 3 + 2] = w
  }
  return { first, last, dim, data }
})()

function skullDistance(xWorld, yWorld, zWorld) {
  const dy = yWorld - headBase.y,
    dx = xWorld - headBase.x
  const x = dx * C + dy * S + jx,
    y = dy * C - dx * S + jy
  const { first, last, dim, data } = cuts
  const k = clamp((x - first) / (last - first)) * dim
  const n = Math.min(dim - 1, Math.floor(k))
  const q = 3 * n
  const cy = lerp(data[q], data[q + 3], k - n)
  const a = lerp(data[q + 1], data[q + 4], k - n)
  const b = lerp(data[q + 2], data[q + 5], k - n)
  const cheek = 0.0065 * bell(x, -0.064, 0.05) * bell(y, -0.021, 0.039)
  const u = (y - cy) / a
  const v = (abs(zWorld) - cheek) / b
  const distance = (sqrt(u * u + v * v) - 1) * Math.min(a, b)
  return distance + Math.max(first - x, x - last, 0)
}
// The neck grows into the skull using the smooth union of both distance
// fields. Solve radially so surface normals AND feather roots follow it.
// Near the beak the silhouette remains with the gular membrane.
export function blendNape(p, middle) {
  const strength = smooth(1.574, 1.623, p.y) * smooth(1.705, 1.673, p.y) * smooth(0.113, 0.057, p.x)
  if (!strength) return p
  const length = Math.hypot(p.x - middle, p.z)
  let x = (p.x - middle) / length,
    z = p.z / length
  const f = (d) => skullDistance(p.x + x * d, p.y, p.z + d * z)
  const k = 0.0321
  const a = f(0)
  if (a >= k) return p
  let left = 0,
    right = 0.075
  for (let j = 0; j < 16; j++) {
    const d = (left + right) * 0.5
    const b = f(d)
    const w = clamp(0.5 + (0.5 * (d - b)) / k)
    if (lerp(d, b, w) - k * w * (1 - w) < 0) left = d
    else right = d
  }
  const move = (left + right) * 0.5 * strength
  p.x += x * move
  p.z += z * move
  return p
}

export function cervicalRig(root) {
  const fixed = new T.Bone(),
    neck = new T.Bone(),
    upper = new T.Bone()
  fixed.name = 'Thorax'
  neck.name = 'Cervical arc'
  upper.name = 'Atlas and nape'
  root.add(fixed, neck, upper)
  upper.position.copy(headBase)
  upper.rotation.z = restingTilt
  upper.updateMatrix()
  const bones = new T.Skeleton(
    [fixed, neck, upper],
    [new T.Matrix4(), new T.Matrix4(), upper.matrix.clone().invert()],
  )
  for (const src of root.children.slice()) {
    if (!src.isMesh) continue
    const g = src.geometry,
      pos = g.attributes.position
    g.computeBoundingBox()
    if (g.boundingBox.max.y < 1.11) continue
    const weight = new Float32Array(pos.count * 4)
    const joint = new Uint8Array(pos.count * 4)
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i)
      const sway = smooth(1.11, 1.605, y)
      const head = smooth(1.488, 1.649, y)
      joint[i * 4 + 1] = 1
      joint[i * 4 + 2] = 2
      weight[i * 4] = 1 - sway
      weight[i * 4 + 1] = sway * (1 - head)
      weight[i * 4 + 2] = sway * head
    }
    g.setAttribute('skinIndex', new T.BufferAttribute(joint, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
    const dst = new T.SkinnedMesh(g, src.material)
    dst.name = src.name
    dst.castShadow = src.castShadow
    dst.receiveShadow = src.receiveShadow
    g.computeBoundingSphere()
    dst.boundingSphere = g.boundingSphere.clone()
    dst.boundingSphere.radius += 0.135
    dst.bind(bones, new T.Matrix4())
    root.remove(src)
    root.add(dst)
  }
  return (hinge) => {
    neck.position.copy(hinge.position).sub(headBase)
    upper.position.copy(hinge.position)
    upper.quaternion.copy(hinge.quaternion)
  }
}
