import { MeshoptSimplifier as simplifier } from 'meshoptimizer'
import { mkdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { plant, islands } from './tree-source.mjs'
import { pack, archiveMesh } from './mesh-archive.mjs'
import { V, TAU, clamp, seed } from '../lib/space.js'

const trees = {
  island: ['island_tree_01', 0, 0, 2, 1, 12761],
  shrub: ['tree_small_02', 0, 2, 0, 1, 7932],
  jacaranda: ['jacaranda_tree', 0, 1, 0, 2, 19781],
  fir: ['fir_tree_01', 1, 4, 0, 2, 8034],
}
function limits(x) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < x.length; i += 3)
    for (let c = 0; c < 3; c++) {
      b[c] = Math.min(b[c], x[i + c])
      b[3 + c] = Math.max(b[3 + c], x[i + c])
    }
  return b
}

// Preserve the positions and branching directions of the survey, fitting
// a curved patch in texture space to each disconnected leaf. In particular
// an individual fir needle is never enlarged into a branch.
function leafPlanes(info, isPine, rng) {
  const { x, uv } = info
  const { count, first, next } = islands(info)
  const planes = []
  const o = V(),
    u = V(),
    v = V(),
    du = V(),
    dv = V(),
    p = V(),
    q = V(),
    left = V(),
    right = V(),
    n = V()
  const farthest = (index, from, out) => {
    let length = -1
    for (let k = first[index]; k >= 0; k = next[k]) {
      p.fromArray(x, 3 * k)
      const d = p.distanceToSquared(from)
      if (d > length) {
        out.copy(p)
        length = d
      }
    }
  }
  for (let i = 0; i < first.length; i++) {
    if (count[i] < (isPine ? 11 : 4)) continue
    let meanX = 0,
      meanY = 0,
      a = 0,
      b = 0,
      c = 0
    let ux = 2,
      uy = 2,
      vx = -1,
      vy = -1
    o.setScalar(0)
    for (let k = first[i]; k >= 0; k = next[k]) {
      o.add(p.fromArray(x, k * 3))
      const U = uv[k * 2],
        W = uv[k * 2 + 1]
      ux = Math.min(ux, U)
      uy = Math.min(uy, W)
      vx = Math.max(vx, U)
      vy = Math.max(vy, W)
      meanX += U
      meanY += W
    }
    o.multiplyScalar(1 / count[i])
    if (isPine) {
      farthest(i, o, left)
      farthest(i, left, right)
      if (Math.hypot(right.x, right.z) < Math.hypot(left.x, left.z)) {
        p.copy(right)
        right.copy(left)
        left.copy(p)
      }
      v.subVectors(left, right)
      const distance = clamp(v.length() * 1.328, 0.229, 0.72)
      v.normalize().multiplyScalar(distance)
      o.copy(left).lerp(right, 0.683)
      const up = V(0, 1, 0)
      u.crossVectors(up, v).normalize()
      u.applyAxisAngle(q.copy(v).normalize(), (rng() - 0.5) * 2.134)
      u.multiplyScalar(distance * 0.878)
      const chosen = Math.floor(rng() * 3)
      ;[ux, uy, vx, vy] = [
        [0.311, 0.419, 0.651, 0.784],
        [0.69, 0.426, 0.979, 0.847],
        [0.667, 0.021, 0.99, 0.365],
      ][chosen]
    } else {
      ux = clamp(ux)
      uy = clamp(uy)
      vx = clamp(vx)
      vy = clamp(vy)
      meanX /= count[i]
      meanY /= count[i]
      du.setScalar(0)
      dv.setScalar(0)
      for (let k = first[i]; k >= 0; k = next[k]) {
        const X = uv[2 * k] - meanX,
          Y = uv[2 * k + 1] - meanY
        a += X * X
        b += X * Y
        c += Y * Y
        p.fromArray(x, 3 * k).sub(o)
        du.addScaledVector(p, X)
        dv.addScaledVector(p, Y)
      }
      const det = a * c - b * b
      if (det < 1e-16) continue
      u.copy(du).multiplyScalar(c).addScaledVector(dv, -b).divideScalar(det)
      v.copy(dv).multiplyScalar(a).addScaledVector(du, -b).divideScalar(det)
      o.addScaledVector(u, (ux + vx) * 0.5 - meanX).addScaledVector(v, (uy + vy) * 0.5 - meanY)
      u.multiplyScalar(vx - ux)
      v.multiplyScalar(vy - uy)
    }
    const area = n.crossVectors(u, v).length()
    if (area < 0.000019 || u.lengthSq() > 6 || v.lengthSq() > 6 || !Number.isFinite(area)) continue
    const turn = n.y > 0 ? 0.764 : -0.764
    n.normalize().multiplyScalar(turn)
    n.add(
      q
        .set(o.x * 0.21, 0.43, o.z * 0.21)
        .normalize()
        .multiplyScalar(0.712),
    ).normalize()
    planes.push({
      o: o.clone(),
      u: u.clone(),
      v: v.clone(),
      n: n.clone(),
      rect: [ux, uy, vx, vy],
      area,
      priority: rng(),
    })
    if (isPine) {
      const axis = q.copy(v).normalize()
      const u2 = u.clone().applyAxisAngle(axis, TAU * 0.259)
      const n2 = V().crossVectors(u2, v).normalize()
      if (n2.y < 0) n2.negate()
      planes.push({ o: o.clone(), u: u2, v: v.clone(), n: n2, rect: [ux, uy, vx, vy], area, priority: rng() })
    }
  }
  return planes.sort((a, b) => a.priority - b.priority)
}
function foliage(planes, budget, lod) {
  const cap = Math.min(planes.length, budget)
  const factor = Math.min(9.78, Math.pow(planes.length / cap, 0.445))
  const bend = lod === 0
  const vertexCount = cap * (bend ? 5 : 4)
  const indices = new Uint32Array(cap * (bend ? 12 : 6))
  const x = new Float32Array(vertexCount * 3)
  const normal = new Float32Array(vertexCount * 3)
  const uv = new Float32Array(vertexCount * 2)
  const temp = V(),
    axis = V()
  const rng = seed(7342)
  let index = 0,
    corner = 0
  for (let j = 0; j < cap; j++) {
    const { o, u, v, n, rect, area } = planes[j]
    const base = index
    const scale = factor * (0.988 + 0.157 * rng())
    const curve = Math.sqrt(area) * 0.133 * scale
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
      [0.5, 0.5],
    ]) {
      if (!bend && a === 0.5) break
      temp
        .copy(o)
        .addScaledVector(u, (a - 0.5) * scale)
        .addScaledVector(v, (b - 0.5) * scale)
      if (a === 0.5) temp.addScaledVector(n, curve)
      temp.toArray(x, index * 3)
      temp.copy(n).addScaledVector(axis.copy(u).normalize(), 0.479 * (a - 0.5))
      temp
        .addScaledVector(axis.copy(v).normalize(), 0.573 * (b - 0.5))
        .normalize()
        .toArray(normal, index * 3)
      uv[index * 2] = rect[0] * (1 - a) + rect[2] * a
      uv[index * 2 + 1] = rect[1] * (1 - b) + rect[3] * b
      index++
    }
    const winding = temp.crossVectors(u, v).dot(n) > 0
    const order = bend ? [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4] : [0, 1, 2, 0, 2, 3]
    for (let k = 0; k < order.length; k += 3) {
      indices[corner++] = base + order[k]
      indices[corner++] = base + order[k + (winding ? 1 : 2)]
      indices[corner++] = base + order[k + (winding ? 2 : 1)]
    }
  }
  return pack({ indices, x, uv, normal, bounds: limits(x) }, 0, lod)
}

// Photogrammetry seams and the junctions of very small twigs can
// leave disconnected triangles after an edge collapse. Cluster those
// islands in a spatial grid; never decimate the crown through a UV seam.
function cluster(indices, x, bounds, target) {
  const span = Math.max(bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2])
  const map = new Int32Array(x.length / 3)
  function reduce(cells) {
    const mul = cells / span
    const memo = new Map()
    const out = new Uint32Array(indices.length)
    map.fill(-1)
    const get = (a) => {
      if (map[a] >= 0) return map[a]
      const i = Math.round((x[a * 3] - bounds[0]) * mul)
      const j = Math.round((x[a * 3 + 1] - bounds[1]) * mul)
      const k = Math.round((x[a * 3 + 2] - bounds[2]) * mul)
      const key = (i * 4096 + j) * 4096 + k
      if (!memo.has(key)) memo.set(key, a)
      return (map[a] = memo.get(key))
    }
    let head = 0
    for (let i = 0; i < indices.length; i += 3) {
      const a = get(indices[i]),
        b = get(indices[i + 1]),
        c = get(indices[i + 2])
      if (a === b || a === c || b === c) continue
      out[head++] = a
      out[head++] = b
      out[head++] = c
    }
    return out.slice(0, head)
  }
  let low = 8,
    high = 2056
  let best = indices,
    score = Infinity
  const budget = target * 3
  for (let i = 0; i < 8; i++) {
    const detail = Math.sqrt(low * high)
    const mesh = reduce(detail)
    const diff = Math.abs(mesh.length - budget)
    if (diff < score) {
      best = mesh
      score = diff
    }
    if (diff < 0.03 * budget) break
    if (mesh.length < budget) low = detail
    else high = detail
  }
  return best
}
function structure(data, name, trunk) {
  const { x, uv, normals: normal } = data
  const bounds = limits(x)
  const raw = Uint32Array.from(data.indices)
  const local = !trunk && name !== 'island'
  if (local) {
    const w = Math.max(bounds[3] - bounds[0], bounds[5] - bounds[2])
    for (let k = 0; k < x.length; k += 3) {
      uv[(k / 3) * 2] = (0.633 * (x[k] - bounds[0])) / w + (0.367 * (x[k + 2] - bounds[2])) / w
      uv[(k / 3) * 2 + 1] = (x[k + 1] - bounds[1]) / (bounds[4] - bounds[1])
    }
  } else if (trunk && name === 'fir') {
    for (let k = 0; k < uv.length; k++) uv[k] = clamp(uv[k] / 5)
  }
  const budgets = trunk ? [17346, 5174, 942] : [24152, 4828, 897]
  if (name === 'fir' && !trunk) budgets[0] = 9515
  const out = []
  let prev = raw
  for (const [lod, target] of budgets.entries()) {
    let reduced = prev,
      error = 0
    if (prev.length > 3 * target) {
      const tolerance = [0.0021, 0.0081, 0.0221][lod]
      ;[reduced, error] = simplifier.simplify(prev, x, 3, target * 3, tolerance, ['Prune'])
      if (reduced.length > target * 6) {
        ;[reduced, error] = simplifier.simplify(reduced, x, 3, target * 3, tolerance * 6, ['Prune'])
      }
    }
    if (reduced.length > target * 5.4) reduced = cluster(reduced, x, bounds, target)
    const entry = pack({ indices: reduced, x, uv, normal, bounds }, 0, lod)
    entry.entry.error = error
    out.push(entry)
    prev = reduced
  }
  return out
}
const [, , dir, ...names] = process.argv
if (!dir) throw Error('Expected uncompressed glTF asset directory')
const dest = 'wild/assets/forest'
mkdirSync(dest, { recursive: true })
for (const name of names.length ? names : Object.keys(trees)) {
  const key = join(dest, name + '.bin')
  if (existsSync(key) && process.env.FORCE !== '1') continue
  const [id, node, trunk, branches, leaves, quota] = trees[name]
  const model = plant(dir, id, node)
  const a = structure(model.component(trunk), name, true)
  const b = structure(model.component(branches), name, false)
  console.log(
    name,
    'trunk and branches',
    a.concat(b).map((m) => m.entry.corners / 3),
  )
  const data = leafPlanes(model.component(leaves, false), name === 'fir', seed(124))
  const fan = [quota, Math.round(quota * 0.2243), Math.round(quota * 0.0517)].map((count, k) =>
    foliage(data, count, k),
  )
  console.log(name, 'foliage clusters', data.length)
  await archiveMesh(key, [...a, ...b, ...fan])
}
