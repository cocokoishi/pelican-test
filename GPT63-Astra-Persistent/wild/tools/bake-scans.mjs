// Node 22, meshoptimizer 0.24. The files in the distribution are ready
// to use. Only regenerate them when a source glTF changes.
import { MeshoptSimplifier as simplify, MeshoptEncoder as encoder } from 'meshoptimizer'
import { readFileSync, mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { Vector3, Quaternion } from 'three'
import { pack, archiveMesh } from './mesh-archive.mjs'
import assert from 'node:assert/strict'

const regions = {
  coastal_cliff_01: [72174, 16800, 4248],
  coast_land_rocks_02: [69000, 12352, 3476],
  coast_rocks_02: [52600, 11056, 3286],
  rock_09: [7350, 1460, 326],
  boulder_01: [21800, 5200, 1198],
  namaqualand_boulder_03: [19990, 4156, 802],
  namaqualand_cliff_02: [37880, 9010, 2799],
}
const garden = ['shrub_03', 'flower_gazania', 'crystalline_iceplant']
const known = [...Object.keys(regions), ...garden]
const [, , source, ...ids] = process.argv
if (!source) throw Error('Expected folder containing a directory per asset ID')
await Promise.all([encoder.ready, simplify.ready])
const constructors = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }
function parse(id) {
  const dir = join(source, id)
  const d = JSON.parse(readFileSync(join(dir, id + '.gltf')))
  const data = d.buffers.map(({ uri }) => readFileSync(join(dir, uri)))
  const read = (index) => {
    const a = d.accessors[index]
    const b = d.bufferViews[a.bufferView]
    const bytes = data[b.buffer]
    if (b.byteStride) throw Error('Deinterleave this scan before packing')
    const count = a.count * { VEC3: 3, VEC2: 2, SCALAR: 1 }[a.type]
    return new constructors[a.componentType](
      bytes.buffer,
      bytes.byteOffset + (a.byteOffset || 0) + (b.byteOffset || 0),
      count,
    )
  }
  return d.nodes
    .filter((n) => Number.isInteger(n.mesh))
    .map((n) => {
      const { primitives } = d.meshes[n.mesh]
      assert.equal(primitives.length, 1)
      const m = primitives[0]
      const x = read(m.attributes.POSITION).slice()
      const normal = read(m.attributes.NORMAL).slice()
      const uv = read(m.attributes.TEXCOORD_0).slice()
      const q = n.rotation ? new Quaternion(...n.rotation) : new Quaternion()
      const scale = n.scale ? new Vector3(...n.scale) : new Vector3(1, 1, 1)
      const point = new Vector3()
      const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      for (let j = 0; j < x.length; j += 3) {
        point.fromArray(x, j).multiply(scale).applyQuaternion(q).toArray(x, j)
        point.fromArray(normal, j).applyQuaternion(q).normalize().toArray(normal, j)
        for (let k = 0; k < 3; k++) {
          bounds[k] = Math.min(bounds[k], x[j + k])
          bounds[k + 3] = Math.max(bounds[k + 3], x[j + k])
        }
      }
      const indices = Uint32Array.from(read(m.indices))
      if (id === 'boulder_01') {
        // Some source vertices are split at hard normal edges while sharing
        // both position and UV. Weld those, leaving the actual atlas seams.
        const seen = new Map(),
          representative = new Uint32Array(x.length / 3)
        for (let i = 0; i < representative.length; i++) {
          const key = [...x.subarray(i * 3, i * 3 + 3), ...uv.subarray(i * 2, i * 2 + 2)].join(',')
          if (!seen.has(key)) seen.set(key, i)
          const a = seen.get(key)
          representative[i] = a
          if (i !== a) {
            for (let c = 0; c < 3; c++) normal[3 * a + c] += normal[3 * i + c]
          }
        }
        for (const i of seen.values())
          point
            .fromArray(normal, i * 3)
            .normalize()
            .toArray(normal, i * 3)
        for (let k = 0; k < indices.length; k++) indices[k] = representative[indices[k]]
        const [ids, count] = simplify.compactMesh(indices)
        const shorten = (a, n) => {
          const out = new Float32Array(count * n)
          for (const i of seen.values())
            if (ids[i] !== 0xffffffff) out.set(a.subarray(i * n, i * n + n), ids[i] * n)
          return out
        }
        return { indices, x: shorten(x, 3), normal: shorten(normal, 3), uv: shorten(uv, 2), bounds }
      }
      return { indices, x, normal, uv, bounds }
    })
}
for (const id of ids.length ? ids : known) {
  const dir = join('wild/assets', garden.includes(id) ? 'botany' : 'geology')
  mkdirSync(dir, { recursive: true })
  if (process.env.FORCE !== '1' && existsSync(join(dir, id + '.bin'))) continue
  const sourceMeshes = parse(id)
  const sizes = regions[id] || [0]
  const parts = []
  for (const mesh of sourceMeshes) {
    for (const [lod, size] of sizes.entries()) {
      parts.push(pack(mesh, size, lod))
    }
  }
  await archiveMesh(join(dir, id + '.bin'), parts)
}
