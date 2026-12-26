import { T, V } from './space.js'

// Combine only fixed parts that share a surface. Bake object transforms in
// local coordinates so one draw call can still follow a spindle or bone.
// Mirrored hardware also needs its triangle order reversed.
export function fuse(objects, name = 'Joined geometry') {
  let count = 0,
    corners = 0,
    color = false,
    useUv = false,
    uv1 = false
  for (const { geometry: g, tint } of objects) {
    count += g.attributes.position.count
    corners += g.index?.count ?? g.attributes.position.count
    color ||= !!g.attributes.color || !!tint
    useUv ||= !!g.attributes.uv
    uv1 ||= !!g.attributes.uv1
  }
  const out = new T.BufferGeometry()
  out.name = name
  const p = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const n = new T.BufferAttribute(new Float32Array(count * 3), 3)
  out.setAttribute('position', p)
  out.setAttribute('normal', n)
  const attrs = []
  for (const [want, key, size] of [
    [color, 'color', 3],
    [useUv, 'uv', 2],
    [uv1, 'uv1', 2],
  ]) {
    if (!want) continue
    const attr = new T.BufferAttribute(new Float32Array(count * size), size)
    out.setAttribute(key, attr)
    attrs.push([key, attr])
  }
  const index = count > 65534 ? new Uint32Array(corners) : new Uint16Array(corners)
  const temp = V(),
    normal = new T.Matrix3(),
    identity = new T.Matrix4()
  let head = 0,
    k = 0
  for (const { geometry: g, matrix = identity, tint } of objects) {
    if (!g.attributes.normal) g.computeVertexNormals()
    normal.getNormalMatrix(matrix)
    const flip = matrix.determinant() < 0
    const { position, normal: orient } = g.attributes
    for (let i = 0; i < position.count; i++) {
      temp.fromBufferAttribute(position, i).applyMatrix4(matrix)
      p.setXYZ(head + i, temp.x, temp.y, temp.z)
      temp.fromBufferAttribute(orient, i).applyNormalMatrix(normal)
      n.setXYZ(head + i, temp.x, temp.y, temp.z)
    }
    for (const [key, attr] of attrs) {
      const src = g.attributes[key],
        step = attr.itemSize
      if (src && src.array instanceof Float32Array && step === src.itemSize && !src.normalized) {
        attr.array.set(src.array, head * step)
      } else if (src) {
        for (let i = 0; i < src.count; i++) {
          if (step === 2) attr.setXY(head + i, src.getX(i), src.getY(i))
          else attr.setXYZ(head + i, src.getX(i), src.getY(i), src.getZ(i))
        }
      } else if (key === 'color') {
        attr.array.fill(1, head * step, (head + position.count) * step)
      }
      if (key === 'color' && tint)
        for (let i = 0; i < position.count; i++) {
          const j = head + i
          attr.setXYZ(j, attr.getX(j) * tint.r, attr.getY(j) * tint.g, attr.getZ(j) * tint.b)
        }
    }
    const old = g.index?.array,
      total = old?.length ?? position.count
    for (let i = 0; i < total; i += 3) {
      index[k++] = head + (old ? old[i] : i)
      index[k++] = head + (old ? old[i + (flip ? 2 : 1)] : i + (flip ? 2 : 1))
      index[k++] = head + (old ? old[i + (flip ? 1 : 2)] : i + (flip ? 1 : 2))
    }
    head += position.count
  }
  out.setIndex(new T.BufferAttribute(index, 1))
  return out
}

export function batch(group, { prefix = group.name, accept = () => true } = {}) {
  const bins = new Map()
  const walk = (obj, frame) => {
    if (!obj.visible || obj.userData.keep) return
    if (obj.matrixAutoUpdate) obj.updateMatrix()
    const matrix = frame.clone().multiply(obj.matrix)
    if (
      obj.isMesh &&
      !obj.isInstancedMesh &&
      !obj.isSkinnedMesh &&
      !obj.morphTargetInfluences &&
      !Array.isArray(obj.material) &&
      accept(obj)
    ) {
      const key = [
        obj.material.id,
        +obj.castShadow,
        +obj.receiveShadow,
        obj.renderOrder,
        obj.layers.mask,
      ].join('-')
      if (!bins.has(key)) bins.set(key, [])
      bins.get(key).push({ obj, matrix, geometry: obj.geometry })
    }
    for (const child of obj.children) walk(child, matrix)
  }
  const base = new T.Matrix4()
  for (const obj of group.children) walk(obj, base)
  const packed = []
  for (const bin of bins.values()) {
    const { obj } = bin[0]
    if (bin.length <= 1) {
      packed.push(obj)
      continue
    }
    const name = prefix + ' · ' + (obj.material.name || obj.name)
    const g = fuse(bin, name)
    const shell = new T.Mesh(g, obj.material)
    shell.name = name
    shell.castShadow = obj.castShadow
    shell.receiveShadow = obj.receiveShadow
    shell.renderOrder = obj.renderOrder
    shell.layers.mask = obj.layers.mask
    for (const { obj: o } of bin) o.removeFromParent()
    group.add(shell)
    packed.push(shell)
  }
  // Empty fixed groups can no longer contribute to scene traversal.
  const prune = (obj) => {
    if (obj.userData.keep) return
    for (const child of obj.children.slice()) prune(child)
    if (obj !== group && obj.isGroup && obj.children.length === 0) obj.removeFromParent()
  }
  prune(group)
  return packed
}

export function geometryStats(root) {
  let meshCount = 0,
    corners = 0,
    vertices = 0,
    casts = 0
  root.traverseVisible((o) => {
    if (!o.isMesh) return
    const count = o.isInstancedMesh ? o.count : 1
    const v = o.geometry.attributes.position.count
    const k = (o.geometry.index?.count ?? v) * count
    meshCount++
    corners += k
    vertices += v * count
    if (o.castShadow) casts += k
  })
  return { meshCount, vertices, triangles: corners / 3, shadowTriangles: casts / 3 }
}
