import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { V } from '../lib/space.js'
import { unpack } from '../lib/scan.js'
import { flowerSpurs, blossom } from '../venues/blossom.js'

test('Blossom spurs are attached to the centres of real terminal leaf clusters', async () => {
  const shrub = (await unpack(readFileSync('wild/assets/forest/shrub.bin')))[6]
  const p = shrub.attributes.position
  const spurs = flowerSpurs(shrub)
  console.log(spurs.length + ' flowering spurs')
  assert.ok(spurs.length >= 520)
  assert.equal(new Set(spurs.map((s) => s.index)).size, spurs.length)
  for (const { origin, index, up, right, normal } of spurs) {
    assert.deepEqual(origin, V().fromBufferAttribute(p, index))
    assert.ok(Math.abs(up.dot(normal)) + Math.abs(up.dot(right)) + Math.abs(normal.dot(right)) < 1e-8)
  }
  let before = Infinity
  for (let lod = 0; lod < 3; lod++) {
    const g = blossom(spurs, lod)
    assert.ok(g.index.count < before)
    before = g.index.count
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
    assert.ok(g.boundingSphere.center.distanceTo(shrub.boundingSphere.center) < 0.411)
    assert.ok(Math.abs(g.boundingSphere.radius - shrub.boundingSphere.radius) < 0.422)
  }
})
