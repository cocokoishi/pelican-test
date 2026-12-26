import { MeshoptSimplifier as simplify, MeshoptEncoder as encoder } from 'meshoptimizer'
import { unpack } from '../lib/scan.js'
import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'

await Promise.all([encoder.ready, simplify.ready])
export function pack({ indices, x, normal, uv, bounds }, budget, detail) {
  let out = indices.slice(),
    error = 0
  if (budget && budget * 3 < indices.length) {
    // Preserve texture seams. The UV weights allow the coast to retain its
    // distinctive strata even in distant representations.
    const goal = budget * 3
    const cutoff = detail === 0 ? 0.0029 : detail === 1 ? 0.0084 : 0.021
    ;[out, error] = simplify.simplifyWithAttributes(out, x, 3, uv, 2, [0.059, 0.059], null, goal, cutoff, [
      'Prune',
    ])
  }
  const [remap, count] = encoder.reorderMesh(out, true, false)
  const span = bounds.slice(3).map((b, k) => b - bounds[k] || 1)
  const vertexBytes = new Uint8Array(count * 16),
    dv = new DataView(vertexBytes.buffer)
  const unit = (v) => Math.max(0, Math.min(65535, Math.round(v * 65535)))
  for (let i = 0; i < remap.length; i++) {
    const j = remap[i]
    if (j === 0xffffffff) continue
    for (let k = 0; k < 3; k++) {
      dv.setUint16(j * 16 + k * 2, unit((x[i * 3 + k] - bounds[k]) / span[k]), true)
      dv.setInt8(j * 16 + 10 + k, Math.round(Math.max(-1, Math.min(1, normal[i * 3 + k])) * 127))
    }
    for (let k = 0; k < 2; k++) {
      const t = uv[i * 2 + k]
      if (t < -0.002 || t > 1.002) throw Error('UV outside scan atlas ' + t)
      dv.setUint16(j * 16 + 6 + k * 2, unit(t), true)
    }
  }
  const v = encoder.encodeVertexBuffer(vertexBytes, count, 16)
  const i = encoder.encodeIndexBuffer(
    new Uint8Array(out.buffer, out.byteOffset, out.byteLength),
    out.length,
    4,
  )
  const entry = { count, corners: out.length, bounds, verts: v.byteLength, faces: i.byteLength, error }
  return { entry, v, i }
}

export async function archiveMesh(key, items) {
  const entries = items.map((it) => it.entry)
  const parts = items.flatMap((it) => [it.v, it.i])
  const meta = Buffer.from(JSON.stringify(entries), 'utf8')
  const pre = Buffer.from('PS01    ')
  pre.writeUInt32LE(meta.byteLength, 4)
  const buffer = Buffer.concat([pre, meta, ...parts])
  const decoded = await unpack(buffer)
  for (const g of decoded) {
    const p = g.attributes.position
    assert.ok(g.index.array.every((a) => a < p.count))
    assert.ok(p.array.every(Number.isFinite))
  }
  writeFileSync(key, buffer)
  console.log(key, entries.map((e) => e.corners / 3).join('/'), (buffer.length / 1024).toFixed(1) + ' KiB')
}
