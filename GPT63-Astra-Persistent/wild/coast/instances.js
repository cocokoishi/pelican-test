import { T, V, C, group } from '../lib/space.js'
import { wetLayer } from './reflection.js'

// Store placements in survey coordinates at double precision. Matrices
// never carry tens of kilometres through a floating-point vertex attribute.
export function grove(parent, name, palette) {
  const root = group(parent, name)
  const all = [],
    buckets = new Map(),
    tiles = new Map()
  let active = new Set(),
    target = all
  const frustum = new T.Frustum()
  const clip = new T.Matrix4()
  const viewBounds = new T.Sphere()
  const scratch = new T.Matrix4()
  const shape = V()
  function add(id, position, angle, size, tint = 0xffffff, kind = 0) {
    const family = palette[id]
    if (!family) throw Error('Unknown object family ' + id)
    const q = angle.isQuaternion ? angle : new T.Quaternion().setFromEuler(new T.Euler(...angle))
    const scale = typeof size === 'number' ? V(size, size, size) : size.isVector3 ? size : V(...size)
    const matrix = new T.Matrix4().compose(position, q, scale)
    const source = family.geometry[family.variants ? kind : 0]
    if (!source.boundingSphere) source.computeBoundingSphere()
    const sphere = source.boundingSphere.clone().applyMatrix4(matrix)
    const color = tint.isColor ? tint : C(tint)
    if (!source.boundingBox) source.computeBoundingBox()
    const axes = sphere.radius > 1.04 ? source.boundingBox.getSize(V()).multiplyScalar(0.5) : null
    const entry = { id, position, matrix, sphere, axes, color, family, kind }
    target.push(entry)
    return entry
  }
  function level(entry, pixelRadius) {
    const { family: f } = entry
    if (f.variants) return entry.kind
    if (f.geometry.length === 1) return 0
    const cut = f.thresholds || [113, 21]
    if (pixelRadius > cut[0]) return 0
    if (pixelRadius > cut[1]) return 1
    return f.geometry.length - 1
  }
  function put(item, lod) {
    const key = item.id + '/' + lod
    let bin = buckets.get(key)
    if (!bin) {
      bin = { family: item.family, lod, label: key, list: [], size: 0, node: null }
      buckets.set(key, bin)
    }
    bin.list.push(item)
  }
  // The bounding sphere of a long cliff reaches behind the viewer long
  // before the actual rock does. Test its oriented box against each plane.
  function boxVisible(item, pad) {
    const e = item.matrix.elements,
      half = item.axes
    for (const plane of frustum.planes) {
      const d = plane.distanceToPoint(viewBounds.center) + pad
      if (d >= 0) continue
      const { x, y, z } = plane.normal
      const extent =
        half.x * Math.abs(x * e[0] + y * e[1] + z * e[2]) +
        half.y * Math.abs(x * e[4] + y * e[5] + z * e[6]) +
        half.z * Math.abs(x * e[8] + y * e[9] + z * e[10])
      if (d + extent < 0) return false
    }
    return true
  }
  function show(camera, height, origin) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    const density = ((0.5 * height) / Math.tan((camera.fov * Math.PI) / 360)) * camera.zoom
    for (const bin of buckets.values()) bin.list.length = 0
    for (const item of all) {
      const s = item.sphere
      const f = item.family
      viewBounds.center.copy(s.center).sub(origin)
      const distance = viewBounds.center.distanceTo(camera.position)
      const near = distance - s.radius
      if (near > (f.far ?? 405)) continue
      const pr = (s.radius * density) / Math.max(0.001, distance - 0.4 * s.radius)
      if (pr < (f.min ?? 1.04)) continue
      const pad = f.pad ?? 0.39
      viewBounds.radius = s.radius * 1.05 + pad
      const caster = f.cast && viewBounds.center.lengthSq() < (s.radius + 3.77) ** 2
      if (!caster && (!frustum.intersectsSphere(viewBounds) || (item.axes && !boxVisible(item, pad))))
        continue
      put(item, level(item, pr))
    }
    for (const bin of buckets.values()) {
      const count = bin.list.length
      if (!count) {
        if (bin.node) bin.node.visible = false
        continue
      }
      const f = bin.family
      if (count > bin.size) {
        const cap = Math.max(12, 2 ** Math.ceil(Math.log2(count * 1.25)))
        if (bin.node) {
          bin.node.removeFromParent()
          bin.node.dispose()
        }
        const mesh = new T.InstancedMesh(f.geometry[bin.lod], f.material, cap)
        mesh.name = bin.label
        mesh.frustumCulled = false
        mesh.receiveShadow = f.receive !== false
        mesh.castShadow = !!f.cast && (f.variants || bin.lod < 2)
        if (f.mirror !== false) mesh.layers.enable(wetLayer)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.setColorAt(0, C(0xffffff))
        mesh.instanceColor.setUsage(T.DynamicDrawUsage)
        if (f.depth) mesh.customDepthMaterial = f.depth
        bin.node = mesh
        bin.size = cap
        root.add(mesh)
      }
      const mesh = bin.node
      mesh.count = count
      mesh.visible = true
      for (let j = 0; j < count; j++) {
        const entry = bin.list[j]
        scratch.copy(entry.matrix)
        scratch.setPosition(shape.copy(entry.position).sub(origin))
        mesh.setMatrixAt(j, scratch)
        mesh.setColorAt(j, entry.color)
      }
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
  }
  function collect(key, create) {
    active.add(key)
    if (!tiles.has(key)) {
      const content = []
      const prev = target
      target = content
      try {
        create(add)
      } finally {
        target = prev
      }
      tiles.set(key, content)
    }
    all.push(...tiles.get(key))
  }
  function reset() {
    for (const key of tiles.keys()) if (!active.has(key)) tiles.delete(key)
    active = new Set()
    all.length = 0
  }
  function dispose() {
    for (const { node } of buckets.values()) if (node) node.dispose()
    buckets.clear()
    reset()
    root.removeFromParent()
  }
  return { root, add, show, reset, dispose, all, buckets, collect }
}
