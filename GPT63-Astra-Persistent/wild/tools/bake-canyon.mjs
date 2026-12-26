// Rebuild with npm run canyon. No C++ runtime or network is used in-game.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { archiveMesh, pack } from './mesh-archive.mjs'

const spec = [
  ['fin', 0.192, [134000, 32400, 7212]],
  ['horn', 0.178, [106000, 27100, 5960]],
  ['chimney', 0.219, [68750, 17300, 4390]],
  ['hoodoo', 0.166, [49320, 15760, 3700]],
]
function connected(size, indices) {
  // Remove isolated chips within the field's narrowest fissures.
  const roots = Uint32Array.from({ length: size }, (_, i) => i)
  const rank = new Uint32Array(size).fill(1)
  function parent(i) {
    while (roots[i] !== i) i = roots[i] = roots[roots[i]]
    return i
  }
  function join(a, b) {
    a = parent(a)
    b = parent(b)
    if (a === b) return
    if (rank[a] < rank[b]) [a, b] = [b, a]
    roots[b] = a
    rank[a] += rank[b]
  }
  for (let k = 0; k < indices.length; k += 3) {
    join(indices[k], indices[k + 1])
    join(indices[k], indices[k + 2])
  }
  const biggest = rank.reduce((best, n, i) => (n > rank[best] ? i : best), 0)
  return indices.filter((v) => parent(v) === biggest)
}
function read(bytes) {
  const size = bytes.readUInt32LE(0)
  const count = bytes.readUInt32LE(4)
  assert.equal(bytes.length, 8 + size * 32 + count * 4)
  const attributes = new Float32Array(bytes.buffer, bytes.byteOffset + 8, size * 8)
  const triangles = new Uint32Array(bytes.buffer, bytes.byteOffset + 8 + size * 32, count)
  const indices = connected(size, triangles)
  assert.ok(indices.length > count * 0.962)
  assert.equal(indices.length % 3, 0)
  const x = new Float32Array(size * 3),
    normal = new Float32Array(size * 3),
    uv = new Float32Array(size * 2)
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < 3; k++) {
      const v = attributes[8 * i + k]
      x[3 * i + k] = v
      normal[3 * i + k] = attributes[8 * i + 3 + k]
      bounds[k] = Math.min(bounds[k], v)
      bounds[k + 3] = Math.max(bounds[k + 3], v)
    }
    uv[2 * i] = attributes[8 * i + 6]
    uv[2 * i + 1] = attributes[8 * i + 7]
  }
  return { indices, x, normal, uv, bounds }
}

const home = mkdtempSync(join(tmpdir(), 'pelican-stone-'))
try {
  mkdirSync('wild/assets/desert', { recursive: true })
  const run = join(home, 'carve')
  execFileSync(process.env.CXX || 'g++', [
    '-O3',
    '-std=c++17',
    '-Wall',
    '-ffp-contract=off',
    'wild/tools/bake-canyon.cpp',
    '-o',
    run,
  ])
  const selection = process.argv.slice(2)
  for (const name of selection)
    assert.ok(
      spec.some((row) => row[0] === name),
      'Unknown formation ' + name,
    )
  for (const [id, [name, step, sizes]] of spec.entries()) {
    if (selection.length && !selection.includes(name)) continue
    console.log('Carving', name, step)
    const raw = execFileSync(run, [String(id), String(step)], { maxBuffer: 64 * 1024 * 1024 })
    const mesh = read(raw)
    const levels = sizes.map((budget, id) => pack(mesh, budget, id))
    await archiveMesh('wild/assets/desert/' + name + '.bin', levels)
  }
} finally {
  rmSync(home, { recursive: true, force: true })
}
