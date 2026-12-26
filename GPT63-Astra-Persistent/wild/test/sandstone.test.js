import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { T, V, axisY } from '../lib/space.js'
import { unpack } from '../lib/scan.js'
import { LEG } from '../race/course.js'
import { archAt, throat, monoliths, buttes, centrelineSafe } from '../venues/sandstone.js'
import { along, coveAt } from '../race/lines.js'
import { nearestCrossing } from '../venues/viaduct.js'
import { track } from '../coast/track.js'
const store = new Map()
function load(id) {
  if (!store.has(id))
    store.set(id, unpack(readFileSync(new URL('../assets/desert/' + id + '.bin', import.meta.url))))
  return store.get(id)
}
test('The sculpted sandstone keeps outward windings, unit normals and baked cavity light at each level', async () => {
  const a = V(),
    b = V(),
    c = V(),
    n = V(),
    na = V()
  for (const key of monoliths) {
    const levels = await load(key)
    assert.equal(levels.length, 3)
    assert.ok(levels[2].index.count < levels[0].index.count * 0.21)
    for (const g of levels) {
      const { position: p, uv, normal } = g.attributes
      const idx = g.index
      let correct = 0,
        lowest = 1,
        high = 0
      for (let j = 0; j < p.count; j++) {
        lowest = Math.min(lowest, uv.getX(j))
        high = Math.max(high, uv.getX(j))
        const l = n.fromBufferAttribute(normal, j).lengthSq()
        assert.ok(l > 0.974 && l < 1.029, key + ' ' + j)
      }
      assert.ok(high > 0.79 && lowest < 0.66)
      for (let i = 0; i < idx.count; i += 3) {
        const u = idx.getX(i),
          v = idx.getX(i + 1),
          w = idx.getX(i + 2)
        a.fromBufferAttribute(p, u)
        b.fromBufferAttribute(p, v).sub(a)
        c.fromBufferAttribute(p, w).sub(a)
        n.fromBufferAttribute(normal, u)
          .add(na.fromBufferAttribute(normal, v))
          .add(na.fromBufferAttribute(normal, w))
        if (b.cross(c).dot(n) > 0) correct++
      }
      const ratio = (correct * 3) / idx.count
      assert.ok(ratio > 0.967, key + ' ' + idx.count + ' ' + ratio)
    }
  }
})
test('Real lanes at every sandstone throat clear the bicycle, the wings and an ordinary hop', async () => {
  const portals = []
  for (let k = 9 * 24; k < 12 * 24; k++) {
    const gate = archAt(k)
    if (!gate) continue
    const { at, position, yaw, key, scale } = gate
    portals.push(gate)
    assert.ok(!coveAt(at))
    assert.equal(throat(at), 1)
    assert.equal(throat(at + 24), 0)
    assert.ok(Math.abs(at - (nearestCrossing(at)?.at ?? 0)) > 178.9)
    assert.ok(!along(at - 213, at + 38).some((m) => m.type === 'ramp'))
    const line = track(at)
    assert.ok(line.origin.distanceTo(position) < 1e-5)
    // Test the full cross-section of the road, including both
    // shoulders and a span of 1.6 metres outside each grip.
    const levels = await load(key)
    const beams = []
    for (let d = -16; d < 16; d += 2) {
      const offset = track(at + d)
      for (const side of [-6.6, 0, 6.6]) {
        const a = offset.locate(side, -0.93).sub(position).applyAxisAngle(axisY, -yaw).divide(scale)
        const b = offset.locate(side, 8.5).sub(position).applyAxisAngle(axisY, -yaw).divide(scale)
        beams.push([a, b])
      }
    }
    for (const g of levels) {
      const { position: p } = g.attributes
      let zMin = Infinity
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) > 10.54) continue
        zMin = Math.min(zMin, Math.abs(p.getZ(i)))
      }
      for (const [a, b] of beams) assert.ok(Math.max(Math.abs(a.z), Math.abs(b.z)) < zMin, key + ' at ' + at)
    }
  }
  console.log(portals.length, 'ride-through arches')
  assert.ok(portals.length >= 30)
})
test('Talus fans stay out of the racing line around bends throughout the red desert', async () => {
  const radii = {}
  for (const key of ['chimney', 'hoodoo']) {
    const levels = await load(key)
    const p = levels[0].attributes.position
    let radius = 0
    for (let k = 0; k < p.count; k++) radius = Math.max(radius, Math.hypot(p.getX(k), p.getZ(k)))
    radii[key] = radius
  }
  let total = 0
  for (let k = (9 * LEG) / 80; k < (12 * LEG) / 80; k++)
    for (const q of buttes(k)) {
      assert.ok(q.radius >= radii[q.key] * q.scale.z, q.key + ' ' + radii[q.key])
      assert.ok(centrelineSafe(q.position, q.at, q.radius))
      assert.ok(q.tint.isColor && q.position instanceof T.Vector3)
      total++
    }
  console.log(total, 'side formations', radii)
  assert.ok(total > 800)
})
