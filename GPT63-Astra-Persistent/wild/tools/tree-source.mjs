// Read the needed arrays directly. The four tree scans together contain
// over fourteen million triangles, mostly individual leaves and needles.
import { openSync, readSync, closeSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
const constructors = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }
export function plant(folder, id, mesh = 0) {
  const dir = join(folder, id)
  const doc = JSON.parse(readFileSync(join(dir, id + '.gltf')))
  const primitive = doc.meshes[mesh].primitives
  function accessor(index) {
    const a = doc.accessors[index],
      b = doc.bufferViews[a.bufferView]
    if (b.byteStride) throw Error('Unexpected stride')
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]
    const out = new constructors[a.componentType](a.count * width)
    const f = openSync(join(dir, doc.buffers[b.buffer].uri), 'r')
    const n = readSync(
      f,
      new Uint8Array(out.buffer),
      0,
      out.byteLength,
      (b.byteOffset || 0) + (a.byteOffset || 0),
    )
    closeSync(f)
    if (n !== out.byteLength) throw Error('Incomplete tree')
    return out
  }
  function component(mat, withNormal = true) {
    const obj = primitive.find((p) => p.material === mat)
    return {
      x: accessor(obj.attributes.POSITION),
      uv: accessor(obj.attributes.TEXCOORD_0),
      normals: withNormal ? accessor(obj.attributes.NORMAL) : null,
      indices: accessor(obj.indices),
    }
  }
  return { component, materials: primitive.map((p) => p.material) }
}
export function islands(data) {
  const n = data.x.length / 3,
    idx = data.indices
  const parent = Int32Array.from({ length: n }, (_, i) => i)
  function node(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let k = 0; k < idx.length; k += 3) {
    const a = node(idx[k]),
      b = node(idx[k + 1]),
      c = node(idx[k + 2])
    if (a !== b) parent[b] = a
    if (a !== c) parent[c] = a
  }
  const first = new Int32Array(n).fill(-1),
    count = new Uint32Array(n),
    next = new Int32Array(n)
  for (let i = 0; i < n; i++) {
    const r = node(i)
    next[i] = first[r]
    first[r] = i
    count[r]++
  }
  return { first, next, count }
}
