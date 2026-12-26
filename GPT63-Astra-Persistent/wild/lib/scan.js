import { MeshoptDecoder } from 'meshoptimizer'
import { T } from './space.js'
import { assetFile } from './stock.js'

export async function unpack(bytes) {
  await MeshoptDecoder.ready
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (data.getUint32(0, false) !== 0x50533031) throw Error('Unknown scan format')
  let k = 8 + data.getUint32(4, true)
  const entries = JSON.parse(new TextDecoder().decode(bytes.subarray(8, k)))
  const levels = []
  for (const { count, corners, bounds, verts, faces, error } of entries) {
    const v = new Uint8Array(count * 16),
      dv = new DataView(v.buffer)
    const index = count > 65534 ? new Uint32Array(corners) : new Uint16Array(corners)
    MeshoptDecoder.decodeVertexBuffer(v, count, 16, bytes.subarray(k, k + verts))
    k += verts
    MeshoptDecoder.decodeIndexBuffer(
      new Uint8Array(index.buffer),
      corners,
      index.BYTES_PER_ELEMENT,
      bytes.subarray(k, k + faces),
    )
    k += faces
    const p = new Float32Array(count * 3)
    const nor = new Int8Array(count * 3)
    const uv = new Uint16Array(count * 2)
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < 3; c++) {
        const t = dv.getUint16(i * 16 + 2 * c, true) / 65535
        p[3 * i + c] = bounds[c] + t * (bounds[c + 3] - bounds[c])
        nor[3 * i + c] = dv.getInt8(i * 16 + 10 + c)
      }
      uv[2 * i] = dv.getUint16(i * 16 + 6, true)
      uv[2 * i + 1] = dv.getUint16(i * 16 + 8, true)
    }
    const g = new T.BufferGeometry()
    g.setIndex(new T.BufferAttribute(index, 1))
    g.setAttribute('position', new T.BufferAttribute(p, 3))
    g.setAttribute('normal', new T.BufferAttribute(nor, 3, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    g.userData.error = error
    g.computeBoundingBox()
    g.computeBoundingSphere()
    levels.push(g)
  }
  if (k !== bytes.byteLength) throw Error('Truncated mesh data')
  return levels
}
const catalog = new Map(),
  pending = new Map()
export function scan(id) {
  if (!catalog.has(id)) throw Error('Missing mesh ' + id)
  return catalog.get(id)
}
export async function warmScan(key) {
  const id = key.split('/').at(-1).split('.')[0]
  if (catalog.has(id)) return scan(id)
  if (pending.has(id)) return pending.get(id)
  const request = (async () => {
    const url = assetFile(key)
    const src = atob(url.slice(url.indexOf(',') + 1))
    const bytes = new Uint8Array(src.length)
    for (let i = 0; i < src.length; i++) bytes[i] = src.charCodeAt(i)
    const levels = await unpack(bytes)
    catalog.set(id, levels)
    pending.delete(id)
    return levels
  })()
  pending.set(id, request)
  return request
}
