import { T, V, C, group } from '../lib/space.js'
import { enclose, outside, localMatrix, uploadPrefix } from './placements.js'
import { casterView, limitCasters, partitionCasters } from './shadow-volume.js'
import { wetLayer } from './reflection.js'

// Store placements in survey coordinates at double precision. Matrices
// never carry tens of kilometres through a floating-point vertex attribute.
export function grove(parent, name, palette) {
  const root = group(parent, name)
  const all = [],
    buckets = new Map(),
    tiles = new Map()
  const active = new Set()
  let target = all
  const frustum = new T.Frustum()
  const clip = new T.Matrix4()
  const viewBounds = new T.Sphere()
  const orientation = new T.Quaternion(),
    rotation = new T.Euler(),
    scale = V()
  const sizes = new WeakMap()
  const lookup = Object.create(null)
  const dynamic = []
  let cursor = 0
  function slot() {
    return {
      id: '',
      position: null,
      matrix: new T.Matrix4(),
      sphere: new T.Sphere(),
      axes: null,
      color: C(0xffffff),
      family: null,
      kind: 0,
      block: null,
    }
  }
  function add(id, position, angle, size, tint = 0xffffff, kind = 0) {
    const family = palette[id]
    if (!family) throw Error('Unknown object family ' + id)
    const q = angle.isQuaternion
      ? angle
      : orientation.setFromEuler(rotation.set(angle[0], angle[1], angle[2], angle[3] ?? 'XYZ'))
    if (typeof size === 'number') scale.setScalar(size)
    else if (size.isVector3) scale.copy(size)
    else scale.fromArray(size)
    const entry = target === all ? (dynamic[cursor++] ??= slot()) : slot()
    entry.matrix.compose(position, q, scale)
    const source = family.geometry[family.variants ? kind : 0]
    if (!source.boundingSphere) source.computeBoundingSphere()
    entry.sphere.copy(source.boundingSphere).applyMatrix4(entry.matrix)
    entry.color.set(tint)
    entry.id = id
    entry.position = position
    entry.family = family
    entry.kind = kind
    let axes = null
    if (entry.sphere.radius > 1.04) {
      axes = sizes.get(source)
      if (!axes) {
        if (!source.boundingBox) source.computeBoundingBox()
        axes = source.boundingBox.getSize(V()).multiplyScalar(0.5)
        sizes.set(source, axes)
      }
    }
    entry.axes = axes
    target.push(entry)
    return entry
  }
  const thresholds = [113, 21]
  function level(entry, pixelRadius) {
    const { family: f } = entry
    if (f.variants) return entry.kind
    if (f.geometry.length === 1) return 0
    const cut = f.thresholds || thresholds
    if (pixelRadius > cut[0]) return 0
    if (pixelRadius > cut[1]) return 1
    return f.geometry.length - 1
  }
  function put(item, lod) {
    const levels = (lookup[item.id] ??= [])
    let bin = levels[lod]
    if (!bin) {
      const key = item.id + '/' + lod
      bin = { family: item.family, lod, label: key, list: [], size: 0, node: null }
      levels[lod] = bin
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
    const shadow = casterView(camera)
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    const density = ((0.5 * height) / Math.tan((camera.fov * Math.PI) / 360)) * camera.zoom
    for (const bin of buckets.values()) bin.list.length = 0
    for (let i = 0; i < all.length; i++) {
      const item = all[i]
      if (item.block && outside(item.block, origin, frustum, camera)) {
        i += item.block.count - 1
        continue
      }
      const s = item.sphere
      const f = item.family
      viewBounds.center.copy(s.center).sub(origin)
      const dist2 = viewBounds.center.distanceToSquared(camera.position)
      if (dist2 > ((f.far ?? 405) + s.radius) ** 2) continue
      const pad = f.pad ?? 0.39
      viewBounds.radius = s.radius * 1.05 + pad
      const caster = f.cast && viewBounds.center.lengthSq() < (s.radius + 3.77) ** 2
      if (!caster && (!frustum.intersectsSphere(viewBounds) || (item.axes && !boxVisible(item, pad))))
        continue
      const pr = (s.radius * density) / Math.max(0.001, Math.sqrt(dist2) - 0.4 * s.radius)
      if (pr < (f.min ?? 1.04)) continue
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
        bin.casts = !!f.cast && (f.variants || bin.lod < 2)
        if (bin.casts) limitCasters(mesh, bin)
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
      if (bin.casts) {
        bin.casterCount = partitionCasters(bin.list, mesh.geometry, f, origin, shadow)
        bin.localCamera = shadow?.camera
        mesh.castShadow = bin.casterCount > 0
      }
      const matrix = mesh.instanceMatrix.array
      const colors = mesh.instanceColor.array
      let changed = false
      for (let j = 0; j < count; j++) {
        const item = bin.list[j],
          k = 3 * j
        localMatrix(item, origin, matrix, j)
        const c = item.color
        if (
          colors[k] !== Math.fround(c.r) ||
          colors[k + 1] !== Math.fround(c.g) ||
          colors[k + 2] !== Math.fround(c.b)
        ) {
          changed = true
          c.toArray(colors, k)
        }
      }
      uploadPrefix(mesh.instanceMatrix, count)
      if (changed) uploadPrefix(mesh.instanceColor, count)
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
      enclose(content)
      tiles.set(key, content)
    }
    all.push(...tiles.get(key))
  }
  function reset() {
    for (const key of tiles.keys()) if (!active.has(key)) tiles.delete(key)
    active.clear()
    cursor = 0
    all.length = 0
  }
  function dispose() {
    for (const { node } of buckets.values()) if (node) node.dispose()
    buckets.clear()
    for (const id in lookup) delete lookup[id]
    dynamic.length = 0
    reset()
    tiles.clear()
    root.removeFromParent()
  }
  return { root, add, show, reset, dispose, all, buckets, collect }
}
